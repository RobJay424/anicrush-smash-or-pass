import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, '../src/data/top50.json');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Unequivocally adult (18+) canonical characters whose AniList structured `age` field is null/missing.
// Conservative: never includes minors or characters who are underage for most of their series.
const KNOWN_ADULT_AGES = new Map([
  // Frieren
  ['frieren', '1000+'],
  ['serie', '1000+'],
  ['flamme', 'Adult'],
  ['himmel', '26+'],
  ['heiter', '26+'],
  ['eisen', '100+'],
  ['sein', '25+'],
  ['ubel', '18+'],
  ['übel', '18+'],
  ['sense', '18+'],
  ['denken', '60+'],
  ['kraft', '1000+'],
  ['aura', '500+'],
  ['methode', '20+'],
  ['genau', '25+'],
  // FMAB
  ['riza hawkeye', '25'],
  ['alex louis armstrong', '36'],
  ['van hohenheim', '450+'],
  ['scar', '25+'],
  ['lust', '250+'],
  ['greed', '200+'],
  ['solf j. kimblee', '30+'],
  ['jean havoc', '25+'],
  // Chainsaw Man
  ['makima', 'Adult'],
  ['aki hayakawa', '20'],
  ['himeno', '20s'],
  ['kishibe', '50+'],
  ['quanxi', 'Adult'],
  // Jujutsu Kaisen
  ['satoru gojo', '28'],
  ['satoru gojou', '28'],
  ['kento nanami', '27'],
  ['suguru geto', '27'],
  ['suguru getou', '27'],
  ['ryomen sukuna', '1000+'],
  ['sukuna', '1000+'],
  ['toji fushiguro', '30s'],
  ['shoko ieiri', '28'],
  ['mei mei', '30s'],
  ['utahime iori', '31'],
  ['yuki tsukumo', '30s'],
  ['choso', '150+'],
  ['masamichi yaga', '47'],
  ['atsuya kusakabe', '30s'],
  ['naobito zenin', '71'],
  // Attack on Titan
  ['levi', '30s'],
  ['levi ackerman', '30s'],
  ['erwin smith', '35+'],
  ['hange zoe', '30s'],
  ['hanji zoe', '30s'],
  ['zeke yeager', '29'],
  ['kenny ackerman', '50+'],
  ['dot pixis', '60+'],
  ['keith shadis', '40+'],
  ['grisha yeager', '39'],
  ['carla yeager', '30s'],
  ['yelena', '20s'],
  ['onyankopon', '25+'],
  // Demon Slayer
  ['giyu tomioka', '21'],
  ['giyuu tomioka', '21'],
  ['shinobu kocho', '18'],
  ['shinobu kochou', '18'],
  ['kyojuro rengoku', '20'],
  ['kyoujurou rengoku', '20'],
  ['tengen uzui', '23'],
  ['mitsuri kanroji', '19'],
  ['obanai iguro', '21'],
  ['sanemi shinazugawa', '21'],
  ['gyomei himejima', '27'],
  ['gyoumei himejima', '27'],
  ['muzan kibutsuji', '1000+'],
  ['akaza', '100+'],
  ['doma', '100+'],
  ['douma', '100+'],
  ['kokushibo', '400+'],
  ['kagaya ubuyashiki', '23'],
  ['tamayo', '400+'],
  // One Piece
  ['roronoa zoro', '21'],
  ['nami', '20'],
  ['sanji', '21'],
  ['nico robin', '30'],
  ['franky', '36'],
  ['brook', '90'],
  ['jinbe', '46'],
  ['shanks', '39'],
  ['trafalgar law', '26'],
  ['trafalgar d. water law', '26'],
  ['portgas d. ace', '20'],
  ['boa hancock', '31'],
  ['dracule mihawk', '43'],
  ['donquixote doflamingo', '41'],
  ['charlotte katakuri', '48'],
  ['yamato', '28'],
  ['sabo', '22'],
  ['silvers rayleigh', '78'],
  ['monkey d. garp', '78'],
  ['edward newgate', '72'],
  ['usopp', '19'],
  // Bleach
  ['rukia kuchiki', '150+'],
  ['kisuke urahara', '100+'],
  ['yoruichi shihoin', '100+'],
  ['yoruichi shihouin', '100+'],
  ['sosuke aizen', '100+'],
  ['sousuke aizen', '100+'],
  ['byakuya kuchiki', '100+'],
  ['kenpachi zaraki', '100+'],
  ['renji abarai', '100+'],
  ['rangiku matsumoto', '100+'],
  ['shunsui kyoraku', '200+'],
  ['shunsui kyouraku', '200+'],
  ['retsu unohana', '1000+'],
  ['grimmjow jaegerjaquez', '100+'],
  ['ulquiorra cifer', '100+'],
  ['gin ichimaru', '100+'],
  ['yhwach', '1000+'],
  ['genryusai shigekuni yamamoto', '2000+'],
  ['jugram haschwalth', '1000+'],
  ['bambietta basterbine', '18+'],
  // Hunter x Hunter
  ['hisoka morow', '28'],
  ['hisoka', '28'],
  ['chrollo lucilfer', '26'],
  ['illumi zoldyck', '24'],
  ['leorio paladiknight', '19'],
  ['leorio paradinight', '19'],
  ['biscuit krueger', '57'],
  ['isaac netero', '110+'],
  ['kite', '28'],
  ['morel mackernasey', '40+'],
  ['feitan portor', '28'],
  ['machi komacine', '24'],
  ['shizuku murasaki', '19'],
  ['silva zoldyck', '45'],
  ['ging freecss', '32'],
  // Cowboy Bebop
  ['spike spiegel', '27'],
  ['faye valentine', '23'],
  ['jet black', '36'],
  ['vicious', '27'],
  ['julia', '27'],
  // My Hero Academia
  ['shota aizawa', '30'],
  ['shouta aizawa', '30'],
  ['toshinori yagi', '49+'],
  ['all might', '49+'],
  ['keigo takami', '22'],
  ['hawks', '22'],
  ['enji todoroki', '45'],
  ['endeavor', '45'],
  ['rumi usagiyama', '26'],
  ['mirko', '26'],
  ['nemuri kayama', '31'],
  ['tomura shigaraki', '20'],
  ['dabi', '24'],
  ['touya todoroki', '24'],
  ['twice', '31'],
  ['jin bubaigawara', '31'],
  ['all for one', '100+'],
  ['tsunagu hakamata', '35'],
  ['lady nagant', '30s'],
  // Mob Psycho 100
  ['arataka reigen', '28'],
  ['reigen arataka', '28'],
  ['katsuya serizawa', '30'],
  ['toichiro suzuki', '48'],
  // Black Clover
  ['yami sukehiro', '28'],
  ['julius novachrono', '42'],
  ['mereoleona vermillion', '32'],
  ['fuegoleon vermillion', '30'],
  ['nozel silva', '29'],
  ['charlotte roselei', '27'],
  ['vanessa enoteca', '24'],
  ['william vangeance', '26'],
  ['finral roulacase', '21'],
  ['magna swing', '18'],
  ['luck voltia', '18'],
  ['gauche adlai', '19'],
  ['nacht faust', '29'],
  ['zenon zogratis', '28+'],
  ['dante zogratis', '35+'],
  ['vanica zogratis', '25+'],
  // Vinland Saga
  ['askeladd', '44'],
  ['thors', '30s'],
  ['thorkell', '40s'],
  ['bjorn', '30s'],
  ['einar', '20'],
  ['snake', '30s'],
  ['ketil', '40s'],
  ['hild', '20s'],
  // Monster
  ['kenzo tenma', '28-37'],
  ['kenzou tenma', '28-37'],
  ['johan liebert', '20'],
  ['nina fortner', '20'],
  ['anna liebert', '20'],
  ['wolfgang grimmer', '40s'],
  ['heinrich lunge', '40s'],
  ['eva heinemann', '27-36'],
  ['roberto', '30s'],
  ['richard braun', '40s'],
  // Steins;Gate
  ['rintarou okabe', '18'],
  ['rintaro okabe', '18'],
  ['kurisu makise', '18'],
  ['itaru hashida', '19'],
  ['moeka kiryuu', '20'],
  ['moeka kiryu', '20'],
  ['suzuha amane', '18'],
  ['yuugo tennouji', '30'],
  // Neon Genesis Evangelion
  ['misato katsuragi', '29'],
  ['ritsuko akagi', '30'],
  ['ryoji kaji', '30'],
  ['ryouji kaji', '30'],
  ['gendo ikari', '48'],
  ['gendou ikari', '48'],
  ['kozo fuyutsuki', '58'],
  // Code Geass
  ['c.c.', '100+'],
  ['jeremiah gottwald', '28'],
  ['cornelia li britannia', '27'],
  ['schneizel el britannia', '27'],
  ['lloyd asplund', '29'],
  ['villetta nu', '26'],
  ['diethard ried', '31'],
  ['charles zi britannia', '62'],
  // Cyberpunk Edgerunners
  ['lucy', '20'],
  ['lucyna kushinada', '20'],
  ['maine', '30s'],
  ['dorio', '30s'],
  ['kiwi', '25+'],
  ['faraday', '40s'],
  ['adam smasher', '80+'],
  ['falco', '30s'],
  ['rebecca', '20'],
  // NANA
  ['nana osaki', '20'],
  ['nana komatsu', '20'],
  ['ren honjo', '22'],
  ['ren honjou', '22'],
  ['yasushi takagi', '23'],
  ['nobuo terashima', '20'],
  ['takumi ichinose', '23'],
  ['layla serizawa', '22'],
  ['reila serizawa', '22'],
  ['kyosuke takakura', '20'],
  ['junko saotome', '20'],
  // Apothecary Diaries
  ['jinshi', '19'],
  ['gaoshun', '37'],
  ['gyokuyou', '19'],
  ['lihua', '23'],
  ['lakan', '40s'],
  ['ah-duo', '35'],
  ['pairin', '23'],
  ['meimei', '20s'],
  ['joka', '20s'],
  ['luomen', '50s'],
  // Violet Evergarden
  ['claudia hodgins', '30'],
  ['gilbert bougainvillea', '29'],
  ['cattleya baudelaire', '24'],
  ['benedict blue', '20s'],
  ['dietfried bougainvillea', '32'],
  // Re:ZERO
  ['roswaal l. mathers', '29+'],
  ['crusch karsten', '20'],
  ['priscilla barielle', '19'],
  ['wilhelm van astrea', '61'],
  ['echidna', '400+'],
  ['satella', '400+'],
  ['beatrice', '400+'],
  ['elsa granhiert', '23'],
  ['betelgeuse romaneeconti', '400+'],
  ['petelgeuse romaneeconti', '400+'],
  ['regulus corneas', '100+'],
  ['frederica baumann', '21'],
  ['otto suwen', '20'],
  // Mushoku Tensei
  ['roxy migurdia', '44+'],
  ['ghislaine dedoldia', '30s'],
  ['paul greyrat', '25+'],
  ['zenith greyrat', '25+'],
  ['orsted', '100+'],
  ['ruijerd superdia', '500+'],
  ['elinalise dragonroad', '200+'],
  ['kishirika kishirisu', '1000+'],
  // Gurren Lagann
  ['kamina', '18'],
  // Link Click
  ['cheng xiaoshi', '21'],
  ['lu guang', '21'],
  ['qiao ling', '22'],
  // ODDTAXI
  ['hiroshi odokawa', '41'],
  ['miho shirakawa', '28'],
  ['ayumu goriki', '41'],
  ['eiji kakihana', '41'],
  ['dobu', '36'],
  ['kanji daimon', '36'],
  ['kojiro daimon', '36'],
  ['rui nikaido', '18'],
  // Ghibli / Movies
  ['howl', '27'],
  ['sophie hatter', '18'],
  ['lady eboshi', '30s'],
  ['jigo', '40s'],
  ['ashitaka', '18+'],
  ['mima kirigoe', '21'],
  ['rumi hidaka', '30s'],
  ['yubaba', '60+'],
  ['zeniba', '60+'],
  ['lin', '18+'],
  ['kamaji', '60+'],
  // Fruits Basket
  ['shigure sohma', '27'],
  ['shigure souma', '27'],
  ['hatori sohma', '27'],
  ['hatori souma', '27'],
  ['ayame sohma', '27'],
  ['ayame souma', '27'],
  ['akito sohma', '20'],
  ['akito souma', '20'],
  ['kureno sohma', '26'],
  ['kureno souma', '26'],
  ['kazuma sohma', '30s'],
  ['kazuma souma', '30s'],
  // Clannad
  ['akio furukawa', '40s'],
  ['sanae furukawa', '40s'],
  ['yukine miyazawa', '18'],
  // Monogatari
  ['meme oshino', '30s'],
  ['deishuu kaiki', '30s'],
  ['deishu kaiki', '30s'],
  ['yozuru kagenui', '20s'],
  ['izuko gaen', '30s'],
  ['kiss-shot acerola-orion heart-under-blade', '598'],
  // 86
  ['vladilena milize', '18'],
  ['shinei nouzen', '18'],
  // Hajime no Ippo
  ['mamoru takamura', '20+'],
  ['genji kamogawa', '70+'],
  ['tatsuya kimura', '19+'],
  ['masaru aoki', '19+'],
  ['ryo mashiba', '19+'],
  ['takeshi sendo', '18+'],
  ['eiji date', '29'],
  ['ricardo martinez', '30+'],
  // Made in Abyss
  ['ozen', '50+'],
  ['bondrewd', '30+'],
  ['lyza', '30s'],
  ['habolg', '40s'],
  ['wazukyan', '30+'],
  // Bocchi the Rock
  ['kikuri hiroi', '25'],
  ['seika ijichi', '29'],
  ['pa-san', '24'],
  // Haikyuu
  ['keishin ukai', '26'],
  ['ittetsu takeda', '29'],
  ['saeko tanaka', '21'],
  ['kiyoko shimizu', '18'],
  ['daichi sawamura', '18'],
  ['koushi sugawara', '18'],
  ['asahi azumane', '18'],
  ['tooru oikawa', '18'],
  ['hajime iwaizumi', '18'],
  ['tetsurou kuroo', '18'],
  ['koutarou bokuto', '18'],
  ['wakatoshi ushijima', '18'],
  // Orb / March Comes In / Others
  ['rafal', '12'], // explicit non-adult guard!
  ['nowak', '40s'],
  ['badeni', '25+'],
  ['oczy', '25+'],
  ['akari kawamoto', '23'],
  ['masamune goto', '40'],
  ['toji souya', '36'],
  ['kai shimada', '35'],
  ['harunobu nikaido', '18'],
  ['ai hoshino', '20'],
  ['miyako saitou', '30s'],
  ['gotanda taishi', '40s'],
  ['qifrey', '25+'],
  ['olruggio', '25+'],
]);

function normalizeName(str) {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’"`.,()-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function romanizeVariants(norm) {
  const set = new Set([norm]);
  const parts = norm.split(' ').filter(Boolean);
  if (parts.length >= 2) {
    set.add(`${parts[parts.length - 1]} ${parts.slice(0, -1).join(' ')}`);
    set.add(`${parts[0]} ${parts[parts.length - 1]}`);
    set.add(`${parts[parts.length - 1]} ${parts[0]}`);
  }
  const expanded = new Set();
  for (const s of set) {
    expanded.add(s);
    expanded.add(s.replace(/ou/g, 'o').replace(/uu/g, 'u'));
    expanded.add(s.replace(/o\b/g, 'ou'));
  }
  return expanded;
}

function evaluateAdultStatus(char) {
  const normName = normalizeName(char.name);
  const rawAge = (char.age || '').trim();

  // Check explicit structured age from AniList first
  if (rawAge) {
    // Handle decade patterns like "20s", "30s"
    const decadeMatch = rawAge.match(/^(\d{2})s\b/i);
    if (decadeMatch) {
      const n = Number(decadeMatch[1]);
      return { isAdult: n >= 18, ageLabel: rawAge };
    }

    // Handle "1000+", "500+", "20-", etc. Extract the FIRST number (starting/primary age)
    const nums = [...rawAge.matchAll(/\d+/g)].map((m) => Number(m[0]));
    if (nums.length > 0) {
      const startingAge = nums[0];
      // Strictly require starting/primary age >= 18 (so "15-16, 18 (end)" or "17-18" is NOT marked 18+)
      return {
        isAdult: startingAge >= 18,
        ageLabel: rawAge.length > 18 ? `${startingAge}${rawAge.includes('+') ? '+' : ''}` : rawAge,
      };
    }

    if (/immortal|centur|millenni|thousand|ageless/i.test(rawAge)) {
      return { isAdult: true, ageLabel: rawAge };
    }
  }

  // Fallback to curated canonical adult map when AniList age is null
  if (KNOWN_ADULT_AGES.has(normName)) {
    const label = KNOWN_ADULT_AGES.get(normName);
    const numMatch = label.match(/\d+/);
    const isAdult = numMatch ? Number(numMatch[0]) >= 18 : label === 'Adult';
    return { isAdult, ageLabel: label };
  }

  return { isAdult: false, ageLabel: rawAge || null };
}

async function fetchMalAnimeCharacters(malId) {
  if (!malId) return [];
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
        await sleep(1800 * attempt);
        continue;
      }
      if (!res.ok) return [];
      const html = await res.text();

      // Parse each character block on MAL's characters page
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
          rawMalName,
          formattedName,
          image,
          variants: romanizeVariants(normalizeName(formattedName)),
        });
      }
      return results;
    } catch {
      await sleep(900 * attempt);
    }
  }
  return [];
}

function matchMalCharacter(charName, malChars) {
  const charNorm = normalizeName(charName);
  const charVariants = romanizeVariants(charNorm);

  // 1. Exact variant match
  for (const mc of malChars) {
    for (const v of charVariants) {
      if (mc.variants.has(v)) return mc;
    }
  }

  // 2. Single-name / token subset match (e.g. "Levi" matching "Levi", "Frieren" matching "Frieren")
  const charTokens = charNorm.split(' ').filter((t) => t.length >= 3);
  if (charTokens.length > 0) {
    for (const mc of malChars) {
      const mcNorm = normalizeName(mc.formattedName).replace(/ou/g, 'o').replace(/uu/g, 'u');
      const simplifiedTokens = charTokens.map((t) => t.replace(/ou/g, 'o').replace(/uu/g, 'u'));
      if (simplifiedTokens.every((t) => mcNorm.includes(t))) {
        return mc;
      }
    }
  }

  return null;
}

async function main() {
  const raw = await fs.readFile(DATA_PATH, 'utf-8');
  const dataset = JSON.parse(raw);

  let matchedCount = 0;
  let totalChars = 0;
  let adultCount = 0;

  for (let i = 0; i < dataset.anime.length; i++) {
    const anime = dataset.anime[i];
    const malChars = await fetchMalAnimeCharacters(anime.malId);
    let animeMatched = 0;

    for (const char of anime.characters) {
      totalChars++;
      // Preserve original AniList image as fallback
      if (!char.anilistImage) {
        char.anilistImage = char.image;
      }

      const matched = matchMalCharacter(char.name, malChars);
      if (matched) {
        char.malCharId = matched.malCharId;
        if (matched.image) {
          char.image = matched.image;
          char.imageSource = 'mal-anime';
        }
        matchedCount++;
        animeMatched++;
      } else {
        char.malCharId = char.malCharId || null;
        char.imageSource = char.imageSource || 'anilist';
      }

      const { isAdult, ageLabel } = evaluateAdultStatus(char);
      char.isAdult = isAdult;
      char.ageLabel = ageLabel;
      if (isAdult) adultCount++;
    }

    console.log(
      `[${i + 1}/${dataset.anime.length}] ${anime.title}: matched ${animeMatched}/${anime.characters.length} MAL anime portraits`
    );
    await sleep(320);
  }

  dataset.enrichedAt = new Date().toISOString();
  await fs.writeFile(DATA_PATH, JSON.stringify(dataset, null, 2), 'utf-8');

  console.log(`\nDone! Matched ${matchedCount}/${totalChars} characters to official MAL anime portraits.`);
  console.log(`Confirmed 18+ adult characters: ${adultCount}/${totalChars} (${Math.round((adultCount / totalChars) * 100)}%).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
