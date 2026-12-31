import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '../src/data/top50.json');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ANILIST_QUERY = `
query ($page: Int, $perPage: Int) {
  Page(page: $page, perPage: $perPage) {
    pageInfo {
      hasNextPage
    }
    media(
      type: ANIME
      sort: SCORE_DESC
      isAdult: false
      popularity_greater: 125000
      format_in: [TV, MOVIE, OVA, ONA]
    ) {
      id
      idMal
      title {
        english
        romaji
      }
      averageScore
      popularity
      seasonYear
      format
      genres
      coverImage {
        extraLarge
        large
        color
      }
      characters(sort: [ROLE, FAVOURITES_DESC], perPage: 18) {
        edges {
          role
          node {
            id
            name {
              full
              native
            }
            image {
              large
            }
            favourites
            gender
            age
          }
        }
      }
    }
  }
}
`;

async function queryAniList(page, perPage = 25) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query: ANILIST_QUERY,
        variables: { page, perPage },
      }),
    });

    if (res.status === 429) {
      const wait = 2000 * attempt;
      console.log(`Rate limited on page ${page}, waiting ${wait}ms...`);
      await sleep(wait);
      continue;
    }

    if (!res.ok) {
      throw new Error(`AniList HTTP ${res.status}: ${await res.text()}`);
    }

    const json = await res.json();
    if (json.errors) {
      throw new Error(`AniList GraphQL error: ${JSON.stringify(json.errors)}`);
    }
    return json.data.Page;
  }
  throw new Error('Failed after retries');
}

function franchiseKey(media) {
  const eng = (media.title.english || '').toLowerCase();
  const rom = (media.title.romaji || '').toLowerCase();
  const combined = `${eng} | ${rom}`;

  const rules = [
    [/gintama/, 'gintama'],
    [/shingeki no kyojin|attack on titan/, 'attack-on-titan'],
    [/bleach/, 'bleach'],
    [/kaguya-sama/, 'kaguya-sama'],
    [/monogatari/, 'monogatari'],
    [/ginga eiyuu densetsu|legend of the galactic heroes/, 'lotgh'],
    [/fruits basket/, 'fruits-basket'],
    [/3-gatsu no lion|march comes in like a lion/, 'march-comes-in'],
    [/clannad/, 'clannad'],
    [/code geass/, 'code-geass'],
    [/kimetsu no yaiba|demon slayer/, 'demon-slayer'],
    [/jujutsu kaisen/, 'jujutsu-kaisen'],
    [/haikyuu|haikyu!!/, 'haikyuu'],
    [/kingdom/, 'kingdom'],
    [/vinland saga/, 'vinland-saga'],
    [/mob psycho/, 'mob-psycho'],
    [/hajime no ippo/, 'hajime-no-ippo'],
    [/kusuriya no hitorigoto|apothecary diaries/, 'apothecary-diaries'],
    [/violet evergarden/, 'violet-evergarden'],
    [/steins;gate/, 'steins-gate'],
    [/fullmetal alchemist/, 'fullmetal-alchemist'],
    [/hunter x hunter/, 'hunter-x-hunter'],
    [/one piece/, 'one-piece'],
    [/frieren|sousou no frieren/, 'frieren'],
    [/mushishi/, 'mushishi'],
    [/natsume yuujinchou|natsume's book of friends/, 'natsume'],
    [/made in abyss/, 'made-in-abyss'],
    [/jojo/, 'jojo'],
    [/fate\/stay|fate\/zero/, 'fate'],
    [/bungo stray dogs|bungou stray dogs/, 'bungo-stray-dogs'],
    [/chainsaw man/, 'chainsaw-man'],
    [/dandadan|dan da dan/, 'dandadan'],
    [/solo leveling|ore dake level up/, 'solo-leveling'],
    [/spy x family|spy×family/, 'spy-x-family'],
    [/bocchi the rock/, 'bocchi-the-rock'],
    [/oshi no ko/, 'oshi-no-ko'],
    [/evangelion/, 'evangelion'],
    [/naruto/, 'naruto'],
    [/dragon ball/, 'dragon-ball'],
    [/my hero academia|boku no hero/, 'my-hero-academia'],
    [/re:zero/, 're-zero'],
    [/konosuba|kono subarashii/, 'konosuba'],
    [/mushoku tensei/, 'mushoku-tensei'],
    [/shiguang dailiren|link click/, 'link-click'],
    [/gurren lagann|tengen toppa/, 'gurren-lagann'],
    [/rurouni kenshin/, 'rurouni-kenshin'],
    [/slam dunk/, 'slam-dunk'],
    [/chihayafuru/, 'chihayafuru'],
    [/ping pong/, 'ping-pong'],
    [/odd taxi|oddtaxi/, 'odd-taxi'],
    [/edgerunners/, 'edgerunners'],
    [/pluto/, 'pluto'],
    [/86|eighty-six/, 'eighty-six'],
    [/k-on/, 'k-on'],
    [/hibike! euphonium|sound! euphonium/, 'euphonium'],
    [/baccano/, 'baccano'],
    [/cowboy bebop/, 'cowboy-bebop'],
    [/monster/, 'monster'],
    [/death note/, 'death-note'],
    [/berserk/, 'berserk'],
    [/trigun/, 'trigun'],
    [/samurai champloo/, 'samurai-champloo'],
    [/yu yu hakusho|yuu☆yuu☆hakusho/, 'yu-yu-hakusho'],
    [/your lie in april|shigatsu wa kimi no uso/, 'your-lie-in-april'],
    [/a silent voice|koe no katachi/, 'silent-voice'],
    [/your name|kimi no na wa/, 'your-name'],
    [/spirited away|sen to chihiro/, 'spirited-away'],
    [/howl's moving castle|howl no ugoku/, 'howls-moving-castle'],
    [/princess mononoke|mononoke hime/, 'mononoke'],
    [/code geass/, 'code-geass'],
    [/cyberpunk/, 'edgerunners'],
    [/girls band cry/, 'girls-band-cry'],
    [/blue box|ao no hako/, 'blue-box'],
    [/frieren/, 'frieren'],
    [/rascal does not dream|seishun buta/, 'bunny-girl-senpai'],
    [/horimiya/, 'horimiya'],
    [/dr\. stone/, 'dr-stone'],
    [/black clover/, 'black-clover'],
    [/overlord/, 'overlord'],
    [/assassination classroom|ansatsu kyoushitsu/, 'assassination-classroom'],
    [/saiki k/, 'saiki-k'],
    [/grand blue/, 'grand-blue'],
    [/great teacher onizuka/, 'gto'],
    [/psycho-pass/, 'psycho-pass'],
    [/parasyte|kiseijuu/, 'parasyte'],
    [/promised neverland|yakusoku no neverland/, 'promised-neverland'],
    [/erased|boku dake ga inai/, 'erased'],
    [/dororo/, 'dororo'],
    [/banana fish/, 'banana-fish'],
    [/yuri!!! on ice/, 'yuri-on-ice'],
    [/given/, 'given'],
    [/takopi/, 'takopi'],
    [/uma musume/, 'uma-musume'],
    [/hibike/, 'euphonium'],
    [/dangers in my heart|boku no kokoro/, 'dangers-in-my-heart'],
    [/tensura|reincarnated as a slime/, 'tensura'],
    [/frieren/, 'frieren'],
  ];

  for (const [regex, key] of rules) {
    if (regex.test(combined)) return key;
  }

  return (rom || eng)
    .replace(/:\s.*$/, '')
    .replace(/\b(season|part|cour|movie|the final|final|2nd|3rd|4th|5th|ii|iii|iv)\b.*$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const DISPLAY_TITLE_OVERRIDES = {
  'attack-on-titan': 'Attack on Titan',
  gintama: 'Gintama',
  bleach: 'Bleach',
  'kaguya-sama': 'Kaguya-sama: Love is War',
  'fruits-basket': 'Fruits Basket',
  clannad: 'Clannad',
  'code-geass': 'Code Geass',
  haikyuu: 'Haikyuu!!',
  'march-comes-in': 'March Comes In Like a Lion',
  monogatari: 'Monogatari Series',
  kingdom: 'Kingdom',
  'vinland-saga': 'Vinland Saga',
  'mob-psycho': 'Mob Psycho 100',
  'apothecary-diaries': 'The Apothecary Diaries',
  'demon-slayer': 'Demon Slayer',
  'jujutsu-kaisen': 'Jujutsu Kaisen',
  mushishi: 'Mushishi',
  'made-in-abyss': 'Made in Abyss',
  'hajime-no-ippo': 'Hajime no Ippo',
  'violet-evergarden': 'Violet Evergarden',
  lotgh: 'Legend of the Galactic Heroes',
  frieren: "Frieren: Beyond Journey's End",
  'fullmetal-alchemist': 'Fullmetal Alchemist: Brotherhood',
  'hunter-x-hunter': 'Hunter x Hunter',
  'steins-gate': 'Steins;Gate',
  'one-piece': 'One Piece',
  'solo-leveling': 'Solo Leveling',
  'chainsaw-man': 'Chainsaw Man',
  'bocchi-the-rock': 'Bocchi the Rock!',
  'eighty-six': '86: Eighty-Six',
  natsume: "Natsume's Book of Friends",
  jojo: "JoJo's Bizarre Adventure",
  'link-click': 'Link Click',
  'bungo-stray-dogs': 'Bungo Stray Dogs',
  dandadan: 'Dan Da Dan',
  'spy-x-family': 'Spy x Family',
  'oshi-no-ko': 'Oshi no Ko',
  naruto: 'Naruto Shippuden',
  evangelion: 'Neon Genesis Evangelion',
  're-zero': 'Re:ZERO',
  konosuba: 'KONOSUBA',
  'mushoku-tensei': 'Mushoku Tensei',
  'my-hero-academia': 'My Hero Academia',
  'dragon-ball': 'Dragon Ball Z',
  'gurren-lagann': 'Gurren Lagann',
  'bunny-girl-senpai': 'Rascal Does Not Dream',
  'dangers-in-my-heart': 'The Dangers in My Heart',
  'saiki-k': 'The Disastrous Life of Saiki K.',
  'silent-voice': 'A Silent Voice',
  'your-name': 'Your Name.',
  'spirited-away': 'Spirited Away',
  'howls-moving-castle': "Howl's Moving Castle",
  mononoke: 'Princess Mononoke',
  edgerunners: 'Cyberpunk: Edgerunners',
  fate: 'Fate Series',
  'cowboy-bebop': 'Cowboy Bebop',
  'death-note': 'Death Note',
  monster: 'Monster',
  berserk: 'Berserk',
  'samurai-champloo': 'Samurai Champloo',
  'black-clover': 'Black Clover',
  euphonium: 'Sound! Euphonium',
  'your-lie-in-april': 'Your Lie in April',
  'yu-yu-hakusho': 'Yu Yu Hakusho',
  'odd-taxi': 'ODDTAXI',
  'grand-blue': 'Grand Blue Dreaming',
  'assassination-classroom': 'Assassination Classroom',
  'promised-neverland': 'The Promised Neverland',
  'banana-fish': 'Banana Fish',
  'psycho-pass': 'PSYCHO-PASS',
  parasyte: 'Parasyte -the maxim-',
  'dr-stone': 'Dr. STONE',
  horimiya: 'Horimiya',
  erased: 'ERASED',
  dororo: 'Dororo',
  tensura: 'That Time I Got Reincarnated as a Slime',
};

function isDefaultImage(url) {
  return !url || url.includes('default.jpg') || url.includes('questionmark');
}

function normalizeGender(g) {
  if (!g) return 'Unknown';
  const low = g.toLowerCase();
  if (low === 'female') return 'Female';
  if (low === 'male') return 'Male';
  return 'Other';
}

async function main() {
  console.log('Fetching Top 50 Anime of All Time from AniList GraphQL API...');
  const seenFranchises = new Map();
  const top50 = [];

  for (let page = 1; page <= 10 && top50.length < 50; page++) {
    console.log(`Fetching page ${page}...`);
    const data = await queryAniList(page, 25);
    for (const m of data.media || []) {
      const key = franchiseKey(m);

      // Extract valid characters
      const chars = (m.characters?.edges || [])
        .map((edge) => ({
          id: edge.node.id,
          name: edge.node.name?.full || 'Unknown',
          nativeName: edge.node.name?.native || null,
          role: edge.role === 'MAIN' ? 'Main' : 'Supporting',
          favorites: edge.node.favourites ?? 0,
          gender: normalizeGender(edge.node.gender),
          age: edge.node.age || null,
          image: edge.node.image?.large || '',
        }))
        .filter((c) => !isDefaultImage(c.image));

      if (chars.length < 3) continue;

      if (seenFranchises.has(key)) {
        // Merge any iconic characters from another season of the same franchise!
        const existing = seenFranchises.get(key);
        const existingCharIds = new Set(existing.characters.map((c) => c.id));
        for (const c of chars) {
          if (!existingCharIds.has(c.id)) {
            existing.characters.push(c);
            existingCharIds.add(c.id);
          }
        }
        continue;
      }

      if (top50.length >= 50) continue;

      const entry = {
        id: m.id,
        malId: m.idMal || null,
        rank: top50.length + 1,
        score: m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : null,
        popularity: m.popularity ?? 0,
        franchiseKey: key,
        title: DISPLAY_TITLE_OVERRIDES[key] || m.title.english || m.title.romaji,
        romajiTitle: m.title.romaji,
        year: m.seasonYear || null,
        type: m.format || null,
        genres: (m.genres || []).slice(0, 3),
        accentColor: m.coverImage?.color || '#ff2e63',
        poster: m.coverImage?.extraLarge || m.coverImage?.large || '',
        characters: chars,
      };

      seenFranchises.set(key, entry);
      top50.push(entry);
    }

    if (!data.pageInfo?.hasNextPage) break;
    await sleep(600);
  }

  // Finalize character lists per anime: Main first then Supporting, sorted by favorites, capped at 16
  for (const anime of top50) {
    anime.characters.sort((a, b) => {
      if (a.role !== b.role) return a.role === 'Main' ? -1 : 1;
      return b.favorites - a.favorites;
    });
    anime.characters = anime.characters.slice(0, 16);
  }

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(
    OUT_PATH,
    JSON.stringify({ generatedAt: new Date().toISOString(), anime: top50 }, null, 2),
    'utf-8'
  );

  const totalChars = top50.reduce((sum, a) => sum + a.characters.length, 0);
  console.log(`\nSaved ${top50.length} anime & ${totalChars} characters to ${OUT_PATH}`);
  console.log(
    'Top 50 list:\n' +
      top50.map((a) => `  #${String(a.rank).padStart(2, ' ')} ${a.title} (${a.score}) — ${a.characters.length} chars`).join('\n')
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
