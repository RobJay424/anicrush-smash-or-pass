export type AppMode = 'anime' | 'pokemon';

export type GenderType = 'Female' | 'Male' | 'Other' | 'Unknown';

export interface AnimeCharacter {
  id: number;
  malCharId?: number | null;
  name: string;
  nativeName: string | null;
  role: 'Main' | 'Supporting';
  favorites: number;
  gender: GenderType;
  age: string | null;
  ageLabel?: string | null;
  isAdult?: boolean;
  image: string;
  anilistImage?: string;
  imageSource?: string;
}

export interface AnimeSeries {
  id: number;
  malId: number | null;
  rank: number;
  score: number | null;
  popularity: number;
  franchiseKey: string;
  title: string;
  romajiTitle: string;
  year: number | null;
  type: string | null;
  genres: string[];
  accentColor: string;
  poster: string;
  characters: AnimeCharacter[];
}

export interface Top50Dataset {
  generatedAt: string;
  enrichedAt?: string;
  anime: AnimeSeries[];
}

export interface PokemonEntry {
  id: number;
  slug: string;
  name: string;
  gen: number;
  types: string[];
  isLegendary: boolean;
  isMythical: boolean;
  isFinal: boolean;
}

export interface PokemonDataset {
  generatedAt: string;
  pokemon: PokemonEntry[];
}

export interface PokemonCardMeta {
  dexId: number;
  gen: number;
  region: string;
  types: string[];
  isLegendary: boolean;
  isMythical: boolean;
  isFinal: boolean;
  galleryImages: string[];
}

export interface DeckCard {
  id: string;
  kind?: AppMode;
  character: AnimeCharacter;
  anime: {
    id: number;
    rank: number;
    title: string;
    romajiTitle: string;
    poster: string;
    accentColor: string;
  };
  pokemon?: PokemonCardMeta;
}

export type Decision = 'smash' | 'pass';

export interface JudgmentEntry {
  card: DeckCard;
  decision: Decision;
  timestamp: number;
}

export type CastDepth = 'main' | 'popular' | 'all';
export type GenderFilter = 'all' | 'Female' | 'Male';
