import { Artist, LyricLine, Song } from '../types/music';

const COVER_CACHE_KEY = 'baysic_cover_cache_v2';
const ARTIST_CACHE_KEY = 'baysic_artist_cache_v5';
const YT_CACHE_KEY = 'baysic_yt_cache_v6';
const LYRICS_CACHE_KEY = 'baysic_lyrics_cache_v8';

// Clean up any stale caches from earlier builds
try {
  localStorage.removeItem('baysic_cover_cache_v1');
  localStorage.removeItem('baysic_artist_cache_v1');
  localStorage.removeItem('baysic_artist_cache_v2');
  localStorage.removeItem('baysic_artist_cache_v3');
  localStorage.removeItem('baysic_artist_cache_v4');
  localStorage.removeItem('baysic_yt_cache_v1');
  localStorage.removeItem('baysic_yt_cache_v2');
  localStorage.removeItem('baysic_yt_cache_v3');
  localStorage.removeItem('baysic_yt_cache_v4');
  localStorage.removeItem('baysic_yt_cache_v5');
  localStorage.removeItem('baysic_lyrics_cache_v1');
  localStorage.removeItem('baysic_lyrics_cache_v2');
  localStorage.removeItem('baysic_lyrics_cache_v3');
  localStorage.removeItem('baysic_lyrics_cache_v4');
  localStorage.removeItem('baysic_lyrics_cache_v5');
  localStorage.removeItem('baysic_lyrics_cache_v6');
  localStorage.removeItem('baysic_lyrics_cache_v7');
} catch {
  // ignore
}

export interface YouTubeCandidate {
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
}

const memoryCoverCache = new Map<string, string>();
const memoryArtistCache = new Map<string, string>();
const memoryYtCache = new Map<string, YouTubeCandidate[]>();
const memoryLyricsCache = new Map<string, LyricLine[]>();

const inFlightCovers = new Map<string, Promise<string | null>>();
const inFlightArtists = new Map<string, Promise<string | null>>();
const inFlightYt = new Map<string, Promise<YouTubeCandidate[]>>();
const inFlightLyrics = new Map<string, Promise<LyricLine[]>>();

function loadStorageCache<T>(key: string, target: Map<string, T>) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, T>;
    Object.entries(parsed).forEach(([k, v]) => {
      if (v) target.set(k, v);
    });
  } catch {
    // ignore storage errors
  }
}

function saveStorageCache<T>(key: string, source: Map<string, T>) {
  try {
    const obj: Record<string, T> = {};
    let count = 0;
    for (const [k, v] of source.entries()) {
      obj[k] = v;
      count++;
      if (count > 500) break;
    }
    localStorage.setItem(key, JSON.stringify(obj));
  } catch {
    // ignore storage quota errors
  }
}

loadStorageCache(COVER_CACHE_KEY, memoryCoverCache);
loadStorageCache(ARTIST_CACHE_KEY, memoryArtistCache);
loadStorageCache(YT_CACHE_KEY, memoryYtCache);
loadStorageCache(LYRICS_CACHE_KEY, memoryLyricsCache);

function createQueue(maxConcurrent: number) {
  let active = 0;
  const pending: Array<() => void> = [];
  return function enqueue<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const run = () => {
        active++;
        fn()
          .then(resolve)
          .catch(reject)
          .finally(() => {
            active--;
            const next = pending.shift();
            if (next) next();
          });
      };
      if (active < maxConcurrent) {
        run();
      } else {
        pending.push(run);
      }
    });
  };
}

const enqueueCover = createQueue(8);
const enqueueArtist = createQueue(4);

export async function resolveSongCover(song: Song): Promise<string | null> {
  const cached = memoryCoverCache.get(song.id);
  if (cached) return cached;

  const existing = inFlightCovers.get(song.id);
  if (existing) return existing;

  const promise = enqueueCover(async () => {
    try {
      const params = new URLSearchParams({
        title: song.title,
        artist: song.artistName,
        album: song.album,
        category: song.category,
      });
      const res = await fetch(`/api/media/cover?${params.toString()}`);
      if (!res.ok) return null;
      const data = (await res.json()) as { url?: string | null };
      if (data.url) {
        memoryCoverCache.set(song.id, data.url);
        saveStorageCache(COVER_CACHE_KEY, memoryCoverCache);
        return data.url;
      }
      return null;
    } catch {
      return null;
    } finally {
      inFlightCovers.delete(song.id);
    }
  });

  inFlightCovers.set(song.id, promise);
  return promise;
}

export function getCachedCoverUrl(songId: string): string | undefined {
  return memoryCoverCache.get(songId);
}

export async function resolveArtistPhoto(artist: Artist): Promise<string | null> {
  const cached = memoryArtistCache.get(artist.id);
  if (cached) return cached;

  const existing = inFlightArtists.get(artist.id);
  if (existing) return existing;

  const promise = enqueueArtist(async () => {
    try {
      const params = new URLSearchParams({
        name: artist.name,
        wikiTitle: artist.wikiTitle,
        wikiLang: artist.wikiLang || 'en',
        category: artist.category,
        photoSource: artist.photoSource || '',
      });
      const res = await fetch(`/api/media/artist?${params.toString()}`);
      if (!res.ok) return null;
      const data = (await res.json()) as { url?: string | null };
      if (data.url) {
        memoryArtistCache.set(artist.id, data.url);
        saveStorageCache(ARTIST_CACHE_KEY, memoryArtistCache);
        return data.url;
      }
      return null;
    } catch {
      return null;
    } finally {
      inFlightArtists.delete(artist.id);
    }
  });

  inFlightArtists.set(artist.id, promise);
  return promise;
}

export interface DirectAudioStream {
  streamUrl: string;
  durationSeconds: number;
  source: string;
}

const memoryDirectAudioCache = new Map<string, { data: DirectAudioStream | null; expiresAt: number }>();
const inFlightDirectAudio = new Map<string, Promise<DirectAudioStream | null>>();

export async function resolveDirectAudioStream(song: Song): Promise<DirectAudioStream | null> {
  const cached = memoryDirectAudioCache.get(song.id);
  if (cached && Date.now() < cached.expiresAt) return cached.data;

  const existing = inFlightDirectAudio.get(song.id);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const params = new URLSearchParams({
        title: song.title,
        artist: song.artistName,
        feat: song.feat || '',
        duration: String(Math.round(song.duration)),
      });
      const res = await fetch(`/api/media/audio-stream?${params.toString()}`);
      if (!res.ok) return null;
      const data = (await res.json()) as {
        streamUrl?: string | null;
        durationSeconds?: number;
        source?: string;
      };
      const result: DirectAudioStream | null = data.streamUrl
        ? {
            streamUrl: data.streamUrl,
            durationSeconds: data.durationSeconds || song.duration,
            source: data.source || 'direct',
          }
        : null;
      memoryDirectAudioCache.set(song.id, {
        data: result,
        expiresAt: Date.now() + 15 * 60 * 1000,
      });
      return result;
    } catch {
      return null;
    } finally {
      inFlightDirectAudio.delete(song.id);
    }
  })();

  inFlightDirectAudio.set(song.id, promise);
  return promise;
}

export async function resolveYouTubeCandidates(song: Song): Promise<YouTubeCandidate[]> {
  const cached = memoryYtCache.get(song.id);
  if (cached && cached.length > 0) return cached;

  const existing = inFlightYt.get(song.id);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const params = new URLSearchParams({
        title: song.title,
        artist: song.artistName,
        feat: song.feat || '',
        duration: String(Math.round(song.duration)),
      });
      const res = await fetch(`/api/media/youtube?${params.toString()}`);
      if (!res.ok) return [];
      const data = (await res.json()) as { candidates?: YouTubeCandidate[] };
      const list = data.candidates || [];
      if (list.length > 0) {
        memoryYtCache.set(song.id, list);
        saveStorageCache(YT_CACHE_KEY, memoryYtCache);
      }
      return list;
    } catch {
      return [];
    } finally {
      inFlightYt.delete(song.id);
    }
  })();

  inFlightYt.set(song.id, promise);
  return promise;
}

const CLIENT_LANG_MAP: Record<string, string> = {
  JEPANG: 'ja',
  KOREA: 'ko',
  THAILAND: 'th',
  CHINA: 'zh-CN',
  PORTUGIS: 'pt',
  INGGRIS: 'en',
  FILIPHINA: 'tl',
};

async function clientRescueEasyAndTranslation(
  lines: LyricLine[],
  category: string
): Promise<LyricLine[]> {
  if (category === 'INDONESIA' || lines.length === 0) return lines;
  const sl = CLIENT_LANG_MAP[category] || 'en';
  const needsEasyCat =
    category === 'JEPANG' ||
    category === 'KOREA' ||
    category === 'THAILAND' ||
    category === 'CHINA' ||
    category === 'PORTUGIS';

  const missingIndices: number[] = [];
  lines.forEach((l, i) => {
    const txt = l.text.trim();
    if (!txt || txt.startsWith('♪') || txt.endsWith('♪')) return;
    const hasNonAscii = /[^\x00-\x7F]/.test(txt);
    const missEasy = needsEasyCat && hasNonAscii && !l.easy;
    const missTrans = !l.translation;
    if (missEasy || missTrans) missingIndices.push(i);
  });

  if (missingIndices.length === 0) return lines;

  const cloned = lines.map((l) => ({ ...l }));
  // Fill missing easy/translation directly from user browser if server IP hit rate limits
  const batchLimit = missingIndices.slice(0, 60);
  await Promise.all(
    batchLimit.map(async (idx) => {
      const txt = cloned[idx].text.trim();
      try {
        const res = await fetch(
          `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
            sl
          )}&tl=id&dt=t&dt=rm&q=${encodeURIComponent(txt)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as [Array<[string?, string?, unknown?, string?]>];
        const segs = data[0] || [];
        if (!cloned[idx].translation) {
          const tr = segs.map((s) => s?.[0] || '').join('').trim();
          if (tr) cloned[idx].translation = tr;
        }
        if (needsEasyCat && !cloned[idx].easy && /[^\x00-\x7F]/.test(txt)) {
          const rm = segs.map((s) => (typeof s?.[3] === 'string' ? s[3] : '')).filter(Boolean).join(' ').trim();
          if (rm) cloned[idx].easy = rm;
        }
      } catch {
        // ignore browser rescue error
      }
    })
  );
  return cloned;
}

export async function resolveSyncedLyrics(
  song: Song,
  actualDuration: number
): Promise<LyricLine[]> {
  const targetDur = Math.round(actualDuration > 30 ? actualDuration : song.duration);
  const cacheKey = `${song.id}::${song.category}::${Math.round(targetDur / 3) * 3}`;

  const cached = memoryLyricsCache.get(cacheKey);
  if (cached && cached.length > 0) return cached;

  const existing = inFlightLyrics.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const params = new URLSearchParams({
        title: song.title,
        artist: song.artistName,
        category: song.category,
        duration: String(targetDur),
      });
      const res = await fetch(`/api/media/lyrics?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as { lyrics?: LyricLine[] };
        const lines = data.lyrics || [];
        if (lines.length > 0) {
          const finalLines = await clientRescueEasyAndTranslation(lines, song.category);
          memoryLyricsCache.set(cacheKey, finalLines);
          saveStorageCache(LYRICS_CACHE_KEY, memoryLyricsCache);
          return finalLines;
        }
      }

      // If LRCLIB had no record and song is non-Indonesian, enrich fallback lyrics with Easy Lirik & Indonesian translation
      if (song.category !== 'INDONESIA' && song.lyrics.length > 0) {
        const ratio = song.duration > 0 && targetDur > 0 ? targetDur / song.duration : 1;
        const scaledFallback = song.lyrics.map((line) => ({
          ...line,
          time: Math.round(line.time * ratio * 100) / 100,
        }));
        const enrichRes = await fetch('/api/media/enrich-lyrics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: song.title,
            artist: song.artistName,
            category: song.category,
            lyrics: scaledFallback,
          }),
        });
        if (enrichRes.ok) {
          const enrichedData = (await enrichRes.json()) as { lyrics?: LyricLine[] };
          const enrichedLines = enrichedData.lyrics || [];
          if (enrichedLines.length > 0) {
            const finalLines = await clientRescueEasyAndTranslation(enrichedLines, song.category);
            memoryLyricsCache.set(cacheKey, finalLines);
            saveStorageCache(LYRICS_CACHE_KEY, memoryLyricsCache);
            return finalLines;
          }
        }
      }
      return [];
    } catch {
      return [];
    } finally {
      inFlightLyrics.delete(cacheKey);
    }
  })();

  inFlightLyrics.set(cacheKey, promise);
  return promise;
}
