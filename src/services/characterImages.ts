export interface CharacterGalleryResult {
  images: string[];
  source: string | null;
  tag: string | null;
}

const galleryCache = new Map<number, CharacterGalleryResult>();
const inflight = new Map<number, Promise<CharacterGalleryResult>>();

interface ApiResponse {
  source?: string | null;
  tag?: string | null;
  images?: string[];
  error?: string;
}

interface JikanPicturesResponse {
  data?: Array<{ jpg?: { image_url?: string } }>;
}

/**
 * Fetches additional official anime character images:
 * 1. Local Vite server middleware (/api/character-images) when running locally
 * 2. Direct Jikan v4 CORS API fallback when deployed statically (e.g. GitHub Pages / PWA)
 */
export async function fetchExtraCharacterImages(params: {
  characterId: number;
  malCharId?: number | null;
  name: string;
  animeTitle: string;
  romajiTitle: string;
  primaryImage: string;
}): Promise<CharacterGalleryResult> {
  const { characterId, malCharId, name, animeTitle, romajiTitle, primaryImage } =
    params;

  const cached = galleryCache.get(characterId);
  if (cached) return cached;

  const existing = inflight.get(characterId);
  if (existing) return existing;

  const promise = (async (): Promise<CharacterGalleryResult> => {
    const urls: string[] = primaryImage ? [primaryImage] : [];
    let resolvedSource: string | null = null;
    let resolvedTag: string | null = null;

    // 1. Try local API middleware first (fast, supports MAL + Safebooru)
    try {
      const qs = new URLSearchParams({
        name,
        anime: animeTitle,
        romaji: romajiTitle,
      });
      if (malCharId) {
        qs.set('malCharId', String(malCharId));
      }

      const res = await fetch(`/api/character-images?${qs.toString()}`);
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = (await res.json()) as ApiResponse;
        resolvedSource = data.source ?? null;
        resolvedTag = data.tag ?? null;
        for (const img of data.images || []) {
          if (img && !urls.includes(img)) {
            urls.push(img);
          }
        }
      }
    } catch {
      // ignore and try public Jikan CORS API below
    }

    // 2. Fallback for static hosting / GitHub Pages / installed PWA: Jikan v4 public API
    if (urls.length <= 1 && malCharId) {
      try {
        const jikanRes = await fetch(
          `https://api.jikan.moe/v4/characters/${malCharId}/pictures`
        );
        if (jikanRes.ok) {
          const jikanJson = (await jikanRes.json()) as JikanPicturesResponse;
          resolvedSource = 'jikan-mal';
          for (const item of jikanJson.data || []) {
            const img = item.jpg?.image_url;
            if (img && !urls.includes(img)) {
              urls.push(img);
            }
          }
        }
      } catch {
        // Keep primary image cleanly if offline
      }
    }

    const result: CharacterGalleryResult = {
      images: urls.slice(0, 9),
      source: resolvedSource,
      tag: resolvedTag,
    };
    galleryCache.set(characterId, result);
    inflight.delete(characterId);
    return result;
  })();

  inflight.set(characterId, promise);
  return promise;
}

export function getCachedCharacterImages(
  characterId: number
): CharacterGalleryResult | undefined {
  return galleryCache.get(characterId);
}
