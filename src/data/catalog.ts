import { Song } from '../types/music';
import { SONGS_INDONESIA } from './songsIndonesia';
import { SONGS_KOREA } from './songsKorea';
import { SONGS_JEPANG } from './songsJepang';
import { SONGS_THAILAND } from './songsThailand';
import { SONGS_CHINA } from './songsChina';
import { SONGS_FILIPHINA } from './songsFiliphina';
import { SONGS_PORTUGIS } from './songsPortugis';
import { SONGS_INGGRIS } from './songsInggris';

// Assign exact Trending ranks #1 through #10
const TRENDING_RANK_BY_ID: Record<string, number> = {
  'kr-rose-1': 1,       // APT. - Rosé & Bruno Mars
  'ph-coj-2': 2,        // Multo - Cup of Joe
  'id-bernadya-2': 3,   // Satu Bulan - Bernadya
  'ph-coj-1': 4,        // Pahina - Cup of Joe
  'id-noah-3': 5,       // Separuh Aku - Peterpan / NOAH
  'th-tee-4': 6,        // Our name (เสียงของเงา) Ost.Mr.Kill - Tee Teeradech
  'kr-izna-8': 7,       // R.I.P. - izna
  'en-bruno-1': 8,      // Die With A Smile - Bruno Mars & Lady Gaga
  'id-tulus-1': 9,      // Hati-Hati di Jalan - Tulus
  'th-jasper-3': 10,    // Please - JASP.ER
};

export const ALL_SONGS: Song[] = [
  ...SONGS_INDONESIA,
  ...SONGS_KOREA,
  ...SONGS_JEPANG,
  ...SONGS_THAILAND,
  ...SONGS_CHINA,
  ...SONGS_FILIPHINA,
  ...SONGS_PORTUGIS,
  ...SONGS_INGGRIS,
].map((song) => ({
  ...song,
  trendingRank: TRENDING_RANK_BY_ID[song.id],
}));

export const TRENDING_SONGS: Song[] = ALL_SONGS.filter(
  (s) => typeof s.trendingRank === 'number'
).sort((a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99));

export const SONG_MAP = new Map<string, Song>(ALL_SONGS.map((s) => [s.id, s]));

export interface AlbumSummary {
  albumTitle: string;
  artistId: string;
  artistName: string;
  year: number;
  category: Song['category'];
  songs: Song[];
}

export function getAllAlbums(): AlbumSummary[] {
  const map = new Map<string, AlbumSummary>();
  for (const song of ALL_SONGS) {
    const key = `${song.artistId}::${song.album}`;
    const existing = map.get(key);
    if (existing) {
      existing.songs.push(song);
    } else {
      map.set(key, {
        albumTitle: song.album,
        artistId: song.artistId,
        artistName: song.artistName,
        year: song.year,
        category: song.category,
        songs: [song],
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.year - a.year);
}
