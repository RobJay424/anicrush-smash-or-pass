import {
  AnimeCharacter,
  AnimeSeries,
  CastDepth,
  DeckCard,
  GenderFilter,
} from '../types';

export function filterCharacters(
  anime: AnimeSeries,
  depth: CastDepth,
  genderFilter: GenderFilter,
  adultsOnly: boolean
): AnimeCharacter[] {
  // Apply adult filter before slicing cast depth so 18+ mode still gets full eligible cast!
  const pool = adultsOnly
    ? anime.characters.filter((c) => Boolean(c.isAdult))
    : anime.characters;

  let base: AnimeCharacter[];
  if (depth === 'main') {
    const mainOnly = pool.filter((c) => c.role === 'Main');
    base = mainOnly.length > 0 ? mainOnly : pool.slice(0, 4);
  } else if (depth === 'popular') {
    const mainChars = pool.filter((c) => c.role === 'Main');
    const supporting = pool
      .filter((c) => c.role !== 'Main')
      .slice(0, Math.max(4, 10 - mainChars.length));
    base = [...mainChars, ...supporting].slice(0, 10);
  } else {
    base = pool;
  }

  if (genderFilter === 'all') return base;
  return base.filter((c) => c.gender === genderFilter);
}

export function buildCharacterDeck(
  allAnime: AnimeSeries[],
  selectedAnimeIds: number[],
  depth: CastDepth,
  genderFilter: GenderFilter,
  adultsOnly: boolean,
  shuffle: boolean
): DeckCard[] {
  const selectedSet = new Set(selectedAnimeIds);
  const selectedAnime = allAnime.filter((a) => selectedSet.has(a.id));
  const seenCharIds = new Set<number>();
  const cards: DeckCard[] = [];

  for (const anime of selectedAnime) {
    const chars = filterCharacters(anime, depth, genderFilter, adultsOnly);
    for (const character of chars) {
      if (seenCharIds.has(character.id)) continue;
      seenCharIds.add(character.id);
      cards.push({
        id: `${anime.id}-${character.id}`,
        character,
        anime: {
          id: anime.id,
          rank: anime.rank,
          title: anime.title,
          romajiTitle: anime.romajiTitle,
          poster: anime.poster,
          accentColor: anime.accentColor,
        },
      });
    }
  }

  if (shuffle) {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
  }

  return cards;
}

export function countDeckCharacters(
  allAnime: AnimeSeries[],
  selectedAnimeIds: number[],
  depth: CastDepth,
  genderFilter: GenderFilter,
  adultsOnly: boolean
): number {
  const selectedSet = new Set(selectedAnimeIds);
  const seenCharIds = new Set<number>();
  for (const anime of allAnime) {
    if (!selectedSet.has(anime.id)) continue;
    for (const c of filterCharacters(anime, depth, genderFilter, adultsOnly)) {
      seenCharIds.add(c.id);
    }
  }
  return seenCharIds.size;
}
