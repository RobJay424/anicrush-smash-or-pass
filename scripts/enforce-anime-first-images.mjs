import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, '../src/data/top50.json');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Map each Top 50 franchise to its main aired TV/Movie MAL IDs + exact first anime air year
const FRANCHISE_MAL_CONFIG = {
  frieren: { malIds: [52991], firstAnimeYear: 2023 },
  'fullmetal-alchemist': { malIds: [5114], firstAnimeYear: 2009 },
  'chainsaw-man': { malIds: [44511, 57555], firstAnimeYear: 2022 },
  're-zero': { malIds: [31240, 39587, 54857], firstAnimeYear: 2016 },
  'attack-on-titan': { malIds: [16498, 38524, 40028], firstAnimeYear: 2013 },
  monogatari: { malIds: [5081, 17074, 35247], firstAnimeYear: 2009 },
  'steins-gate': { malIds: [9253], firstAnimeYear: 2011 },
  'fruits-basket': { malIds: [38680, 40417, 42938], firstAnimeYear: 2019 },
  'hunter-x-hunter': { malIds: [11061], firstAnimeYear: 2011 },
  'march-comes-in': { malIds: [31646, 35180], firstAnimeYear: 2016 },
  'kaguya-sama': { malIds: [37999, 40591, 43608], firstAnimeYear: 2019 },
  bleach: { malIds: [269, 41467], firstAnimeYear: 2004 },
  'apothecary-diaries': { malIds: [54492, 58514], firstAnimeYear: 2023 },
  'black-clover': { malIds: [34572], firstAnimeYear: 2017 },
  'vinland-saga': { malIds: [37521, 49387], firstAnimeYear: 2019 },
  monster: { malIds: [19], firstAnimeYear: 2004 },
  clannad: { malIds: [2167, 4181], firstAnimeYear: 2007 },
  'silent-voice': { malIds: [28851], firstAnimeYear: 2016 },
  'mob-psycho': { malIds: [32182, 37510], firstAnimeYear: 2016 },
  'my-hero-academia': { malIds: [31964, 33486, 36456, 49918], firstAnimeYear: 2016 },
  'code-geass': { malIds: [1575, 2904], firstAnimeYear: 2006 },
  haikyuu: { malIds: [20583, 28891, 32935, 38883], firstAnimeYear: 2014 },
  'violet-evergarden': { malIds: [33352, 37987], firstAnimeYear: 2018 },
  'eighty-six': { malIds: [41457, 48569], firstAnimeYear: 2021 },
  'hajime-no-ippo': { malIds: [263, 5258], firstAnimeYear: 2000 },
  'bocchi-the-rock': { malIds: [47917], firstAnimeYear: 2022 },
  'demon-slayer': { malIds: [38000, 40456, 47778, 51019], firstAnimeYear: 2019 },
  takopi: { malIds: [60489], firstAnimeYear: 2025 },
  'one-piece': { malIds: [21], firstAnimeYear: 1999 },
  'jujutsu-kaisen': { malIds: [40748, 51009], firstAnimeYear: 2020 },
  'orb-on-the-movements-of-the-earth': { malIds: [52215], firstAnimeYear: 2024 },
  'ping-pong': { malIds: [22135], firstAnimeYear: 2014 },
  'link-click': { malIds: [44074, 49413], firstAnimeYear: 2021 },
  'look-back': { malIds: [58125], firstAnimeYear: 2024 },
  'cowboy-bebop': { malIds: [1], firstAnimeYear: 1998 },
  'spirited-away': { malIds: [199], firstAnimeYear: 2001 },
  'the-disappearance-of-haruhi-suzumiya': { malIds: [849, 7311], firstAnimeYear: 2006 },
  'mushoku-tensei': { malIds: [39535, 45576, 51179], firstAnimeYear: 2021 },
  evangelion: { malIds: [30, 32], firstAnimeYear: 1995 },
  'your-name': { malIds: [32281], firstAnimeYear: 2016 },
  edgerunners: { malIds: [42310], firstAnimeYear: 2022 },
  nana: { malIds: [877], firstAnimeYear: 2006 },
  'made-in-abyss': { malIds: [34599, 36862, 41084], firstAnimeYear: 2017 },
  'howls-moving-castle': { malIds: [431], firstAnimeYear: 2004 },
  'perfect-blue': { malIds: [437], firstAnimeYear: 1997 },
  'gurren-lagann': { malIds: [2001], firstAnimeYear: 2007 },
  'odd-taxi': { malIds: [46102], firstAnimeYear: 2021 },
  'tongari-boushi-no-atelier': { malIds: [51553], firstAnimeYear: 2026 },
  'tu-bian-yingxiong-x': { malIds: [53447], firstAnimeYear: 2025 },
  mononoke: { malIds: [164], firstAnimeYear: 1997 },
};

// Calibrated MyAnimeList character image numeric ID threshold by anime air year.
// Any MAL image with ID below this threshold was uploaded BEFORE the anime aired (so manga/LN).
const MIN_MAL_IMG_ID_BY_YEAR = {
  2015: 265000,
  2016: 295000,
  2017: 325000,
  2018: 355000,
  2019: 382000,
  2020: 412000,
  2021: 445000,
  2022: 480000,
  2023: 512000,
  2024: 545000,
  2025: 575000,
  2026: 600000,
};

const NAME_ALIASES = new Map([
  ['luka urushibara', 'ruka urushibara'],
  ['leorio paradinight', 'leorio paladiknight'],
  ['heinrich runge', 'heinrich lunge'],
  ['toshinori yagi', 'all might'],
  ['tenshi no akuma', 'angel devil'],
  ['bouryoku no majin', 'violence fiend'],
  ['kitsune no akuma', 'fox devil'],
  ['taifuu no akuma', 'typhoon devil'],
  ['rouran', 'loulan'],
  ['rifa', 'lihua'],
  ['aaduo', 'ah-duo'],
  ['riishu', 'lishu'],
  ['kuro nero', 'secre swallowtail'],
  ['thorfinn karlsefni', 'thorfinn'],
  ['canute svenson', 'canute'],
  ['thors snorresson', 'thors'],
  ['hebi', 'snake'],
  ['sverkell', 'sverkel'],
  ['rin', 'lin'],
  ['arechi no majo', 'witch of the waste'],
  ['kakashi no kabu', 'turnip head'],
  ['kohzou fuyutsuki', 'kozou fuyutsuki'],
  ['daimon otouto', 'kojirou daimon'],
  ['shishigami', 'forest spirit'],
  ['moro no kimi', 'moro'],
  ['vueroeruko', 'vueko'],
  ['tongpu', 'mad pierrot'],
]);

const JUNK_NAME_REGEX =
  /^(narrator|sensei|otoko|tannin|henshuusha|obaa-chan|kokuou|jimihen|botan|nyaako|chappy|fido|yakkul|fudemushi|madge|4-koma|hitori no fan|.* no (haha|chichi|ane|imouto)|.*-sensei)$/i;

function normalizeName(str) {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/gi, 'l')
    .toLowerCase()
    .replace(/['’"`.,()-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function romanizeVariants(norm) {
  const baseList = [norm];
  if (NAME_ALIASES.has(norm)) baseList.push(NAME_ALIASES.get(norm));

  const set = new Set();
  for (const item of baseList) {
    set.add(item);
    const parts = item.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      set.add(`${parts[parts.length - 1]} ${parts.slice(0, -1).join(' ')}`);
      set.add(`${parts[0]} ${parts[parts.length - 1]}`);
      set.add(`${parts[parts.length - 1]} ${parts[0]}`);
    }
  }
  const expanded = new Set();
  for (const s of set) {
    expanded.add(s);
    expanded.add(s.replace(/ou/g, 'o').replace(/uu/g, 'u').replace(/oo/g, 'o'));
    expanded.add(s.replace(/o\b/g, 'ou'));
    expanded.add(s.replace(/l/g, 'r'));
  }
  return expanded;
}

function extractMalImageId(url) {
  const m = (url || '').match(/cdn\.myanimelist\.net\/images\/characters\/\d+\/(\d+)\.jpg/);
  return m ? Number(m[1]) : 0;
}

async function fetchMalAnimeCharacters(malId) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`https://myanimelist.net/anime/${malId}/_/characters`, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(10000),
      });
      if (res.status === 429) {
        await sleep(1600 * attempt);
        continue;
      }
      if (!res.ok) return [];
      const html = await res.text();
      const results = [];
      const blockRegex =
        /<table[^>]*class="[^"]*js-anime-character-table[^"]*"[^>]*>([\s\S]*?)<\/table>/g;
      let match;
      while ((match = blockRegex.exec(html)) !== null) {
        const block = match[1];
        const charLink = block.match(/\/character\/(\d+)\//);
        const nameMatch = block.match(/h3_character_name[^>]*>([^<]+)</);
        const imgMatch = block.match(/images\/characters\/(\d+)\/(\d+)\.(jpg|webp)/);
        if (!charLink || !nameMatch) continue;

        const malCharId = Number(charLink[1]);
        const rawMalName = nameMatch[1].trim();
        const formattedName = rawMalName.includes(',')
          ? rawMalName
              .split(',')
              .map((s) => s.trim())
              .reverse()
              .join(' ')
          : rawMalName;
        const image = imgMatch
          ? `https://cdn.myanimelist.net/images/characters/${imgMatch[1]}/${imgMatch[2]}.jpg`
          : null;

        results.push({
          malCharId,
          formattedName,
          image,
          variants: romanizeVariants(normalizeName(formattedName)),
        });
      }
      return results;
    } catch {
      await sleep(800 * attempt);
    }
  }
  return [];
}

async function fetchMalNewestAnimePic(malCharId, minImgId) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`https://myanimelist.net/character/${malCharId}/_/pics`, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(9000),
      });
      if (res.status === 429) {
        await sleep(1600 * attempt);
        continue;
      }
      if (!res.ok) return null;
      const html = await res.text();
      const matches = [
        ...html.matchAll(/https:\/\/cdn\.myanimelist\.net\/images\/characters\/\d+\/(\d+)\.jpg/g),
      ].map((m) => ({ url: m[0], num: Number(m[1]) }));

      const unique = [...new Map(matches.map((x) => [x.url, x])).values()].sort(
        (a, b) => b.num - a.num
      );
      // Prefer newest image that is >= minImgId (uploaded AFTER anime aired!)
      const postAnime = unique.find((x) => x.num >= minImgId);
      return postAnime ? postAnime.url : null;
    } catch {
      await sleep(800 * attempt);
    }
  }
  return null;
}

function matchMalCharacter(charName, malChars) {
  const charNorm = normalizeName(charName);
  const charVariants = romanizeVariants(charNorm);

  for (const mc of malChars) {
    for (const v of charVariants) {
      if (mc.variants.has(v)) return mc;
    }
  }

  // Substring token match for multi-word names (e.g. "Thorfinn Karlsefni" -> "Thorfinn")
  const aliasNorm = NAME_ALIASES.get(charNorm) || charNorm;
  const charTokens = aliasNorm.split(' ').filter((t) => t.length >= 3);
  if (charTokens.length > 0) {
    for (const mc of malChars) {
      const mcNorm = normalizeName(mc.formattedName)
        .replace(/ou/g, 'o')
        .replace(/uu/g, 'u')
        .replace(/l/g, 'r');
      const simTokens = charTokens.map((t) =>
        t.replace(/ou/g, 'o').replace(/uu/g, 'u').replace(/l/g, 'r')
      );
      if (simTokens.every((t) => mcNorm.includes(t))) {
        return mc;
      }
    }
  }

  return null;
}

async function main() {
  const raw = await fs.readFile(DATA_PATH, 'utf-8');
  const dataset = JSON.parse(raw);

  let totalKept = 0;
  let upgradedFromManga = 0;
  let droppedJunk = 0;
  let droppedNoAnimePic = 0;
  let reMatched = 0;

  for (let i = 0; i < dataset.anime.length; i++) {
    const anime = dataset.anime[i];
    const cfg = FRANCHISE_MAL_CONFIG[anime.franchiseKey] || {
      malIds: anime.malId ? [anime.malId] : [],
      firstAnimeYear: anime.year || 2010,
    };
    const minImgId = MIN_MAL_IMG_ID_BY_YEAR[cfg.firstAnimeYear] || 0;

    // Fetch MAL character pool across all configured seasons of this anime
    const malCharMap = new Map();
    for (const mid of cfg.malIds) {
      const list = await fetchMalAnimeCharacters(mid);
      for (const mc of list) {
        if (!malCharMap.has(mc.malCharId)) {
          malCharMap.set(mc.malCharId, mc);
        }
      }
      await sleep(250);
    }
    const malChars = Array.from(malCharMap.values());

    const keptChars = [];
    for (const char of anime.characters) {
      if (JUNK_NAME_REGEX.test(char.name.trim())) {
        droppedJunk++;
        continue;
      }

      // Ensure matched to MAL
      if (char.imageSource !== 'mal-anime' || !char.malCharId) {
        const matched = matchMalCharacter(char.name, malChars);
        if (matched && matched.image) {
          char.malCharId = matched.malCharId;
          char.image = matched.image;
          char.imageSource = 'mal-anime';
          reMatched++;
        } else {
          droppedNoAnimePic++;
          continue;
        }
      }

      // Check if MAL default image was uploaded BEFORE the anime aired (i.e. manga/LN art!)
      const currentImgId = extractMalImageId(char.image);
      if (minImgId > 0 && currentImgId > 0 && currentImgId < minImgId) {
        const animePic = await fetchMalNewestAnimePic(char.malCharId, minImgId);
        await sleep(280);
        if (animePic) {
          console.log(
            `  [UPGRADED manga->anime] ${anime.title} / ${char.name}: ${currentImgId} -> ${extractMalImageId(animePic)}`
          );
          char.image = animePic;
          char.imageSource = 'mal-anime-verified';
          upgradedFromManga++;
        } else {
          console.log(
            `  [DROPPED manga-only]    ${anime.title} / ${char.name} (id ${currentImgId} < ${minImgId}, no post-anime pic)`
          );
          droppedNoAnimePic++;
          continue;
        }
      } else if (currentImgId > 0) {
        char.imageSource = 'mal-anime-verified';
      } else {
        droppedNoAnimePic++;
        continue;
      }

      keptChars.push(char);
    }

    anime.characters = keptChars;
    totalKept += keptChars.length;
    console.log(
      `[${i + 1}/${dataset.anime.length}] ${anime.title} (aired ${cfg.firstAnimeYear}, minId=${minImgId}): kept ${keptChars.length} verified anime chars`
    );
  }

  dataset.animeVerifiedAt = new Date().toISOString();
  await fs.writeFile(DATA_PATH, JSON.stringify(dataset, null, 2), 'utf-8');

  console.log('\n=== SUMMARY ===');
  console.log({
    totalKept,
    reMatched,
    upgradedFromManga,
    droppedJunk,
    droppedNoAnimePic,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
