import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

interface AutocompleteItem {
  label: string;
  value: string;
}

interface SafebooruPost {
  file_url?: string;
  sample_url?: string;
  width?: number;
  height?: number;
  tags?: string;
}

const serverImageCache = new Map<
  string,
  { source: string; tag: string | null; images: string[] }
>();

const UNWANTED_TAGS_REGEX =
  /\b(ai-generated|ai_generated|stable_diffusion|novelai|midjourney|nai_diffusion|comic|4koma|manga|manga_cover|speech_bubble|translated|monochrome|greyscale|grayscale|sketch|lineart|wip|chibi|multiple_views|split_screen|meme|parody|pixel_art|sprite|text_focus|english_text|japanese_text|twitter_username|character_sheet|cosplay)\b/i;

function buildTagCandidates(name: string): string[] {
  const cleaned = name
    .toLowerCase()
    .replace(/['’"`]/g, '')
    .replace(/[^a-z0-9.\s-]+/g, ' ')
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  const candidates = new Set<string>();

  const addVariants = (str: string) => {
    candidates.add(str);
    if (/(?<!o)o(?![aeiou])/.test(str)) {
      candidates.add(str.replace(/o(?=_|$)/g, 'ou'));
    }
    if (/ou/.test(str)) {
      candidates.add(str.replace(/ou/g, 'o'));
    }
    if (/u(?=_|$)/.test(str)) {
      candidates.add(str.replace(/u(?=_|$)/g, 'uu'));
    }
  };

  if (words.length >= 2) {
    const firstLast = words.join('_');
    const lastFirst = [...words.slice(1), words[0]].join('_');
    addVariants(firstLast);
    addVariants(lastFirst);
    if (words.length >= 3) {
      addVariants(`${words[0]}_${words[words.length - 1]}`);
      addVariants(`${words[words.length - 1]}_${words[0]}`);
    }
  } else if (words.length === 1) {
    addVariants(words[0]);
  }

  return Array.from(candidates).slice(0, 6);
}

function parsePostCount(label: string): number {
  const match = label.match(/\((\d+)\)\s*$/);
  return match ? Number(match[1]) : 0;
}

async function fetchMalCharacterPictures(malCharId: string): Promise<string[]> {
  if (!malCharId || !/^\d+$/.test(malCharId)) return [];
  try {
    const res = await fetch(
      `https://myanimelist.net/character/${malCharId}/_/pics`,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(7000),
      }
    );
    if (!res.ok) return [];
    const html = await res.text();
    const matches = [
      ...html.matchAll(
        /https:\/\/cdn\.myanimelist\.net\/images\/characters\/\d+\/\d+\.jpg/g
      ),
    ].map((m) => m[0]);
    return Array.from(new Set(matches)).slice(0, 10);
  } catch {
    return [];
  }
}

async function fetchSafebooruOfficialAnimeImages(
  name: string,
  animeTitle: string,
  romajiTitle: string
): Promise<{ tag: string | null; images: string[] }> {
  const candidates = buildTagCandidates(name);
  const animeTokens = `${animeTitle} ${romajiTitle}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const acResults = await Promise.all(
    candidates.map(async (q) => {
      try {
        const res = await fetch(
          `https://safebooru.org/autocomplete.php?q=${encodeURIComponent(q)}`,
          { signal: AbortSignal.timeout(5000) }
        );
        if (!res.ok) return [] as AutocompleteItem[];
        const json = await res.json();
        return Array.isArray(json) ? (json as AutocompleteItem[]) : [];
      } catch {
        return [] as AutocompleteItem[];
      }
    })
  );

  const scored = new Map<string, number>();
  const blacklist =
    /(cosplay|racehorse|meme|parody|chibi|plush|figurine|nendoroid)/i;
  const candidateSet = new Set(candidates);

  for (const list of acResults) {
    for (const item of list.slice(0, 8)) {
      const val = (item.value || '').toLowerCase();
      if (!val || blacklist.test(val)) continue;
      const count = parsePostCount(item.label || '');
      if (count < 2) continue;

      let score = count;
      const baseVal = val.replace(/_\([^)]+\)$/, '');
      if (candidateSet.has(val)) score *= 6;
      else if (candidateSet.has(baseVal)) score *= 4;

      const parenMatch = val.match(/_\(([^)]+)\)$/);
      if (parenMatch) {
        const paren = parenMatch[1];
        if (animeTokens.some((tok) => paren.includes(tok))) {
          score *= 10;
        }
      }

      const prev = scored.get(val) ?? 0;
      if (score > prev) scored.set(val, score);
    }
  }

  const rankedTags = Array.from(scored.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([tag]) => tag);

  const filterPosts = (posts: SafebooruPost[]) =>
    posts
      .filter((p) => {
        const url = p.sample_url || p.file_url || '';
        if (!url || /\.(gif|mp4|webm)(\?|$)/i.test(url)) return false;
        if (p.tags && UNWANTED_TAGS_REGEX.test(p.tags)) return false;
        if (p.width && p.height) {
          const ratio = p.width / p.height;
          if (ratio < 0.52 || ratio > 1.85) return false;
        }
        return true;
      })
      .map((p) => p.sample_url || p.file_url || '')
      .filter(Boolean);

  for (const tag of rankedTags.slice(0, 2)) {
    const excludeClause =
      '-ai-generated -ai_generated -stable_diffusion -novelai -manga -manga_cover -comic -4koma -speech_bubble -monochrome -greyscale -sketch -lineart -chibi';

    // Try official_art / anime_coloring first!
    for (const queryTags of [
      `${tag} official_art solo ${excludeClause}`,
      `${tag} anime_coloring solo ${excludeClause}`,
      `${tag} solo ${excludeClause}`,
    ]) {
      try {
        const res = await fetch(
          `https://safebooru.org/index.php?page=dapi&s=post&q=index&json=1&limit=20&tags=${encodeURIComponent(queryTags)}`,
          { signal: AbortSignal.timeout(6000) }
        );
        if (!res.ok) continue;
        const text = await res.text();
        if (!text.trim().startsWith('[')) continue;
        const posts = JSON.parse(text) as SafebooruPost[];
        const filtered = filterPosts(posts);
        if (filtered.length >= 2) {
          return {
            tag,
            images: Array.from(new Set(filtered)).slice(0, 6),
          };
        }
      } catch {
        // continue
      }
    }
  }

  return { tag: null, images: [] };
}

async function resolveCharacterImages(
  malCharId: string,
  name: string,
  animeTitle: string,
  romajiTitle: string
) {
  const cacheKey = `${malCharId}|${name.toLowerCase()}|${animeTitle.toLowerCase()}`;
  const cached = serverImageCache.get(cacheKey);
  if (cached) return cached;

  // 1. Official MyAnimeList character gallery first (real anime stills, zero AI)
  const malImages = await fetchMalCharacterPictures(malCharId);

  if (malImages.length >= 3) {
    const result = {
      source: 'mal',
      tag: null,
      images: malImages.slice(0, 8),
    };
    serverImageCache.set(cacheKey, result);
    return result;
  }

  // 2. Supplement with Safebooru official/non-AI anime art if MAL has < 3 images
  const sb = await fetchSafebooruOfficialAnimeImages(
    name,
    animeTitle,
    romajiTitle
  );
  const combined = Array.from(new Set([...malImages, ...sb.images])).slice(0, 8);
  const result = {
    source: malImages.length > 0 ? 'mal+safebooru' : 'safebooru',
    tag: sb.tag,
    images: combined,
  };
  serverImageCache.set(cacheKey, result);
  return result;
}

function characterImagesApiPlugin(): Plugin {
  const handler = async (
    req: { url?: string },
    res: {
      statusCode: number;
      setHeader: (k: string, v: string) => void;
      end: (b: string) => void;
    },
    next: () => void
  ) => {
    if (!req.url || !req.url.startsWith('/api/character-images')) {
      return next();
    }

    try {
      const urlObj = new URL(req.url, 'http://localhost');
      const malCharId = urlObj.searchParams.get('malCharId') || '';
      const name = urlObj.searchParams.get('name') || '';
      const anime = urlObj.searchParams.get('anime') || '';
      const romaji = urlObj.searchParams.get('romaji') || '';

      if (!name.trim() && !malCharId.trim()) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Missing character info', images: [] }));
        return;
      }

      const data = await resolveCharacterImages(malCharId, name, anime, romaji);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(data));
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : 'Lookup failed',
          images: [],
        })
      );
    }
  };

  return {
    name: 'character-images-api',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), characterImagesApiPlugin()],
  server: {
    port: 5173,
  },
});
