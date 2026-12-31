import { DeckCard, PokemonEntry } from '../types';

export interface PokemonGenerationInfo {
  gen: number;
  region: string;
  subtitle: string;
  range: string;
  accent: string;
  mascots: number[];
}

export const POKEMON_GENERATIONS: PokemonGenerationInfo[] = [
  {
    gen: 1,
    region: 'Kanto',
    subtitle: 'Red · Blue · Yellow',
    range: '#001 – #151',
    accent: '#ef4444',
    mascots: [25, 6, 150],
  },
  {
    gen: 2,
    region: 'Johto',
    subtitle: 'Gold · Silver · Crystal',
    range: '#152 – #251',
    accent: '#f59e0b',
    mascots: [197, 249, 248],
  },
  {
    gen: 3,
    region: 'Hoenn',
    subtitle: 'Ruby · Sapphire · Emerald',
    range: '#252 – #386',
    accent: '#10b981',
    mascots: [282, 384, 257],
  },
  {
    gen: 4,
    region: 'Sinnoh',
    subtitle: 'Diamond · Pearl · Platinum',
    range: '#387 – #493',
    accent: '#3b82f6',
    mascots: [448, 445, 487],
  },
  {
    gen: 5,
    region: 'Unova',
    subtitle: 'Black · White',
    range: '#494 – #649',
    accent: '#a855f7',
    mascots: [571, 609, 643],
  },
  {
    gen: 6,
    region: 'Kalos',
    subtitle: 'X · Y',
    range: '#650 – #721',
    accent: '#ec4899',
    mascots: [658, 700, 717],
  },
  {
    gen: 7,
    region: 'Alola',
    subtitle: 'Sun · Moon',
    range: '#722 – #809',
    accent: '#f97316',
    mascots: [778, 724, 792],
  },
  {
    gen: 8,
    region: 'Galar & Hisui',
    subtitle: 'Sword · Shield · Arceus',
    range: '#810 – #905',
    accent: '#06b6d4',
    mascots: [815, 887, 890],
  },
  {
    gen: 9,
    region: 'Paldea',
    subtitle: 'Scarlet · Violet',
    range: '#906 – #1025',
    accent: '#8b5cf6',
    mascots: [908, 959, 1006],
  },
];

export const POKEMON_TYPES = [
  'fire',
  'water',
  'grass',
  'electric',
  'psychic',
  'fairy',
  'dark',
  'dragon',
  'ghost',
  'fighting',
  'steel',
  'ice',
  'poison',
  'ground',
  'flying',
  'bug',
  'rock',
  'normal',
] as const;

export const POKEMON_TYPE_COLORS: Record<string, string> = {
  normal: '#a8a77a',
  fire: '#ee8130',
  water: '#6390f0',
  electric: '#f7d02c',
  grass: '#7ac74c',
  ice: '#96d9d6',
  fighting: '#c22e28',
  poison: '#a33ea1',
  ground: '#e2bf65',
  flying: '#a98ff3',
  psychic: '#f95587',
  bug: '#a6b91a',
  rock: '#b6a136',
  ghost: '#735797',
  dragon: '#6f35fc',
  dark: '#705746',
  steel: '#b7b7ce',
  fairy: '#d685ad',
};

const SPRITE_BASE =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

export function getPokemonArtworkUrl(id: number): string {
  return `${SPRITE_BASE}/other/official-artwork/${id}.png`;
}

export function getPokemonGalleryUrls(id: number): string[] {
  return [
    `${SPRITE_BASE}/other/official-artwork/${id}.png`,
    `${SPRITE_BASE}/other/official-artwork/shiny/${id}.png`,
    `${SPRITE_BASE}/other/home/${id}.png`,
    `${SPRITE_BASE}/other/home/shiny/${id}.png`,
    `${SPRITE_BASE}/other/showdown/${id}.gif`,
  ];
}

export function formatDexNumber(id: number): string {
  return `#${String(id).padStart(id >= 1000 ? 4 : 3, '0')}`;
}

export function getRegionName(gen: number): string {
  return (
    POKEMON_GENERATIONS.find((g) => g.gen === gen)?.region || `Gen ${gen}`
  );
}

export function filterPokemon(
  allPokemon: PokemonEntry[],
  selectedGens: number[],
  typeFilter: string,
  finalOnly: boolean,
  legendaryOnly: boolean
): PokemonEntry[] {
  const genSet = new Set(selectedGens);
  return allPokemon.filter((p) => {
    if (!genSet.has(p.gen)) return false;
    if (typeFilter !== 'all' && !p.types.includes(typeFilter)) return false;
    if (finalOnly && !p.isFinal) return false;
    if (legendaryOnly && !p.isLegendary && !p.isMythical) return false;
    return true;
  });
}

export function buildPokemonDeck(
  allPokemon: PokemonEntry[],
  selectedGens: number[],
  typeFilter: string,
  finalOnly: boolean,
  legendaryOnly: boolean,
  shuffle: boolean
): DeckCard[] {
  const filtered = filterPokemon(
    allPokemon,
    selectedGens,
    typeFilter,
    finalOnly,
    legendaryOnly
  );

  const cards: DeckCard[] = filtered.map((p) => {
    const region = getRegionName(p.gen);
    const primaryType = p.types[0] || 'normal';
    const accent = POKEMON_TYPE_COLORS[primaryType] || '#ff2e63';
    const artwork = getPokemonArtworkUrl(p.id);

    return {
      id: `pokemon-${p.id}`,
      kind: 'pokemon',
      character: {
        id: 1_000_000 + p.id,
        name: p.name,
        nativeName: null,
        role: p.isLegendary || p.isMythical ? 'Main' : 'Supporting',
        favorites: 0,
        gender: 'Unknown',
        age: null,
        image: artwork,
      },
      anime: {
        id: 1000 + p.gen,
        rank: p.gen,
        title: `Gen ${p.gen} · ${region}`,
        romajiTitle: region,
        poster: artwork,
        accentColor: accent,
      },
      pokemon: {
        dexId: p.id,
        gen: p.gen,
        region,
        types: p.types,
        isLegendary: p.isLegendary,
        isMythical: p.isMythical,
        isFinal: p.isFinal,
        galleryImages: getPokemonGalleryUrls(p.id),
      },
    };
  });

  if (shuffle) {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
  }

  return cards;
}
