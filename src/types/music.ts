export type ThemeId = 'coklat' | 'hijau' | 'biru' | 'hitam-putih' | 'merah-hitam';

export type SongCategory =
  | 'INDONESIA'
  | 'KOREA'
  | 'JEPANG'
  | 'THAILAND'
  | 'CHINA'
  | 'FILIPHINA'
  | 'PORTUGIS'
  | 'INGGRIS';

export type CategoryTab = 'SEMUA' | 'TRENDING' | SongCategory;

export const CATEGORY_TABS: CategoryTab[] = [
  'SEMUA',
  'TRENDING',
  'INDONESIA',
  'KOREA',
  'JEPANG',
  'THAILAND',
  'CHINA',
  'FILIPHINA',
  'PORTUGIS',
  'INGGRIS',
];

export type NavView =
  | { type: 'home' }
  | { type: 'artist'; artistId: string }
  | { type: 'albums' }
  | { type: 'album-detail'; albumTitle: string; artistId: string }
  | { type: 'favorites' }
  | { type: 'recent' }
  | { type: 'settings' };

export interface UserAccount {
  name: string;
  email: string;
  initials: string;
  isQuickAccount: boolean;
}

export interface LyricLine {
  time: number; // seconds from 00:00
  text: string;
  easy?: string; // Phonetic / romanized easy-to-sing lyrics
  translation?: string; // Indonesian translation
}

export type SongMood = 'ballad' | 'pop' | 'rock' | 'upbeat' | 'rnb' | 'indie';

export interface Song {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  feat?: string;
  album: string;
  year: number;
  category: SongCategory;
  duration: number; // full real duration in seconds
  trendingRank?: number; // 1..10
  bpm: number;
  musicalKey: number; // MIDI root note (e.g. 60 = C4)
  mood: SongMood;
  coverQuery?: string;
  lyrics: LyricLine[];
}

export interface Artist {
  id: string;
  name: string;
  category: SongCategory;
  isGroup: boolean;
  wikiTitle: string;
  wikiLang?: 'en' | 'id' | 'ja' | 'zh' | 'pt';
  photoSource?: 'wiki' | 'youtube' | 'deezer';
  itunesQuery: string;
  accentColor: string;
  bio: string;
}

export interface ThemeTokens {
  id: ThemeId;
  label: string;
  subtitle: string;
  pageBg: string;
  headerBg: string;
  heroBannerBg: string;
  surfaceBg: string;
  surfaceElevated: string;
  surfaceHover: string;
  borderSubtle: string;
  cardRadius: string;
  accentGlow: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentBg: string;
  accentBgHover: string;
  accentText: string;
  accentSoftBg: string;
  accentRing: string;
  avatarBg: string;
  avatarText: string;
  playerBarBg: string;
  sliderTrackHex: string;
  sliderFillHex: string;
  sliderThumbHex: string;
  activeLyricText: string;
}
