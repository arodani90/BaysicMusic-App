import { Artist, LyricLine, Song } from '../types/music';

const COVER_CACHE_KEY = 'baysic_cover_cache_v3';
const ARTIST_CACHE_KEY = 'baysic_artist_cache_v6';
const YT_CACHE_KEY = 'baysic_yt_cache_v7';
const LYRICS_CACHE_KEY = 'baysic_lyrics_cache_v9';

export interface YouTubeCandidate {
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
}

export interface DirectAudioStream {
  streamUrl: string;
  durationSeconds: number;
  source: string;
}

const memoryCoverCache = new Map<string, string>();
const memoryArtistCache = new Map<string, string>();
const memoryYtCache = new Map<string, YouTubeCandidate[]>();
const memoryLyricsCache = new Map<string, LyricLine[]>();
const memoryDirectAudioCache = new Map<string, { data: DirectAudioStream | null; expiresAt: number }>();

const inFlightCovers = new Map<string, Promise<string | null>>();
const inFlightArtists = new Map<string, Promise<string | null>>();
const inFlightYt = new Map<string, Promise<YouTubeCandidate[]>>();
const inFlightLyrics = new Map<string, Promise<LyricLine[]>>();
const inFlightDirectAudio = new Map<string, Promise<DirectAudioStream | null>>();

function loadStorageCache<T>(key: string, target: Map<string, T>) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, T>;
    Object.entries(parsed).forEach(([k, v]) => {
      if (v) target.set(k, v);
    });
  } catch {
    // ignore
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
    // ignore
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
      if (active < maxConcurrent) run();
      else pending.push(run);
    });
  };
}

const enqueueCover = createQueue(8);
const enqueueArtist = createQueue(4);

function cleanQuery(text: string): string {
  return text.replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function resolveSongCover(song: Song): Promise<string | null> {
  const cached = memoryCoverCache.get(song.id);
  if (cached) return cached;
  const existing = inFlightCovers.get(song.id);
  if (existing) return existing;

  const promise = enqueueCover(async () => {
    try {
      const q = `${cleanQuery(song.title)} ${song.artistName.split('/')[0].trim()}`;
      const itRes = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=3`
      );
      if (itRes.ok) {
        const itData = (await itRes.json()) as {
          results?: Array<{ artworkUrl100?: string }>;
        };
        const art = itData.results?.[0]?.artworkUrl100;
        if (art) {
          const url = art.replace('100x100bb', '600x600bb');
          memoryCoverCache.set(song.id, url);
          saveStorageCache(COVER_CACHE_KEY, memoryCoverCache);
          return url;
        }
      }

      const dzRes = await fetch(
        `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=3`
      );
      if (dzRes.ok) {
        const dzData = (await dzRes.json()) as {
          data?: Array<{ album?: { cover_xl?: string; cover_big?: string } }>;
        };
        const cover = dzData.data?.[0]?.album?.cover_xl || dzData.data?.[0]?.album?.cover_big;
        if (cover) {
          memoryCoverCache.set(song.id, cover);
          saveStorageCache(COVER_CACHE_KEY, memoryCoverCache);
          return cover;
        }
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
      const dzRes = await fetch(
        `https://api.deezer.com/search/artist?q=${encodeURIComponent(artist.name)}&limit=3`
      );
      if (dzRes.ok) {
        const dzData = (await dzRes.json()) as {
          data?: Array<{ picture_xl?: string; picture_big?: string; picture_medium?: string }>;
        };
        const pic =
          dzData.data?.[0]?.picture_xl ||
          dzData.data?.[0]?.picture_big ||
          dzData.data?.[0]?.picture_medium;
        if (pic && !pic.includes('default')) {
          memoryArtistCache.set(artist.id, pic);
          saveStorageCache(ARTIST_CACHE_KEY, memoryArtistCache);
          return pic;
        }
      }

      if (artist.wikiTitle) {
        const lang = artist.wikiLang || 'en';
        const wkRes = await fetch(
          `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(artist.wikiTitle)}`
        );
        if (wkRes.ok) {
          const wkData = (await wkRes.json()) as {
            originalimage?: { source?: string };
            thumbnail?: { source?: string };
          };
          const pic = wkData.originalimage?.source || wkData.thumbnail?.source;
          if (pic) {
            memoryArtistCache.set(artist.id, pic);
            saveStorageCache(ARTIST_CACHE_KEY, memoryArtistCache);
            return pic;
          }
        }
      }

      const itRes = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(artist.itunesQuery || artist.name)}&media=music&entity=song&limit=1`
      );
      if (itRes.ok) {
        const itData = (await itRes.json()) as {
          results?: Array<{ artworkUrl100?: string }>;
        };
        const art = itData.results?.[0]?.artworkUrl100;
        if (art) {
          const url = art.replace('100x100bb', '600x600bb');
          memoryArtistCache.set(artist.id, url);
          saveStorageCache(ARTIST_CACHE_KEY, memoryArtistCache);
          return url;
        }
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

export async function resolveDirectAudioStream(song: Song): Promise<DirectAudioStream | null> {
  const cached = memoryDirectAudioCache.get(song.id);
  if (cached && Date.now() < cached.expiresAt) return cached.data;
  const existing = inFlightDirectAudio.get(song.id);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const stageArtist = song.artistName.split('/')[0].trim();
      const kw = `${stageArtist} ${cleanQuery(song.title)}`;
      const searchRes = await fetch(
        `https://mobileservice.kugou.com/api/v3/search/song?format=json&keyword=${encodeURIComponent(kw)}&page=1&pagesize=6`
      );
      if (searchRes.ok) {
        const json = (await searchRes.json()) as {
          data?: {
            info?: Array<{
              songname?: string;
              singername?: string;
              duration?: number;
              hash?: string;
              privilege?: number;
            }>;
          };
        };
        const items = json.data?.info || [];
        for (const item of items) {
          if (!item.hash || item.privilege === 10) continue;
          if (song.duration > 30 && item.duration && Math.abs(item.duration - song.duration) > 12) {
            continue;
          }
          const playRes = await fetch(
            `https://m.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash=${encodeURIComponent(item.hash)}`,
            {
              headers: {
                'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
              },
            }
          );
          if (!playRes.ok) continue;
          const playData = (await playRes.json()) as {
            error?: string;
            url?: string;
            timeLength?: number;
          };
          if (playData.url && !playData.error && (playData.timeLength || 0) >= 45) {
            const result: DirectAudioStream = {
              streamUrl: playData.url,
              durationSeconds: playData.timeLength || item.duration || song.duration,
              source: 'kugou',
            };
            memoryDirectAudioCache.set(song.id, {
              data: result,
              expiresAt: Date.now() + 20 * 60 * 1000,
            });
            return result;
          }
        }
      }
      memoryDirectAudioCache.set(song.id, {
        data: null,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });
      return null;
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
      const q = `${song.artistName.split('/')[0].trim()} ${cleanQuery(song.title)} official audio`;
      const res = await fetch(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          },
        }
      );
      if (!res.ok) return [];
      const html = await res.text();
      const seen = new Set<string>();
      const candidates: YouTubeCandidate[] = [];

      const richRegex =
        /"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"[\s\S]{0,700}?"title":\{"runs":\[\{"text":"([^"]+)"/g;
      let match: RegExpExecArray | null;
      while ((match = richRegex.exec(html)) !== null && candidates.length < 6) {
        const videoId = match[1];
        const title = match[2];
        if (seen.has(videoId)) continue;
        if (/\b(live|fancam|concert|cover|reaction|karaoke|slowed|reverb)\b/i.test(title)) continue;
        seen.add(videoId);
        candidates.push({
          videoId,
          title,
          channel: song.artistName,
          durationSeconds: song.duration,
        });
      }

      if (candidates.length === 0) {
        const simpleRegex = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
        while ((match = simpleRegex.exec(html)) !== null && candidates.length < 5) {
          const videoId = match[1];
          if (seen.has(videoId)) continue;
          seen.add(videoId);
          candidates.push({
            videoId,
            title: song.title,
            channel: song.artistName,
            durationSeconds: song.duration,
          });
        }
      }

      if (candidates.length > 0) {
        memoryYtCache.set(song.id, candidates);
        saveStorageCache(YT_CACHE_KEY, memoryYtCache);
      }
      return candidates;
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

function parseLrc(lrcText: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;
  for (const rawLine of lrcText.split('\n')) {
    const m = rawLine.match(regex);
    if (!m) continue;
    const min = Number(m[1]);
    const sec = Number(m[2]);
    const msStr = (m[3] || '0').padEnd(3, '0').slice(0, 3);
    const time = Math.round((min * 60 + sec + Number(msStr) / 1000) * 100) / 100;
    const text = m[4].trim();
    if (text) lines.push({ time, text });
  }
  return lines;
}

async function clientRescueEasyAndTranslation(
  lines: LyricLine[],
  category: string
): Promise<LyricLine[]> {
  if (category === 'INDONESIA' || lines.length === 0) return lines;
  const sl = CLIENT_LANG_MAP[category] || 'en';
  const needsEasyCat = ['JEPANG', 'KOREA', 'THAILAND', 'CHINA', 'PORTUGIS'].includes(category);

  const missingIndices: number[] = [];
  lines.forEach((l, i) => {
    const txt = l.text.trim();
    if (!txt || txt.startsWith('♪') || txt.endsWith('♪')) return;
    const hasNonAscii = /[^\x00-\x7F]/.test(txt);
    if ((needsEasyCat && hasNonAscii && !l.easy) || !l.translation) {
      missingIndices.push(i);
    }
  });

  if (missingIndices.length === 0) return lines;
  const cloned = lines.map((l) => ({ ...l }));

  await Promise.all(
    missingIndices.slice(0, 50).map(async (idx) => {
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
          const rm = segs
            .map((s) => (typeof s?.[3] === 'string' ? s[3] : ''))
            .filter(Boolean)
            .join(' ')
            .trim();
          if (rm) cloned[idx].easy = rm;
        }
      } catch {
        // ignore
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
      const res = await fetch(
        `https://lrclib.net/api/search?track_name=${encodeURIComponent(
          cleanQuery(song.title)
        )}&artist_name=${encodeURIComponent(song.artistName.split('/')[0].trim())}`
      );
      if (res.ok) {
        const items = (await res.json()) as Array<{
          syncedLyrics?: string;
          plainLyrics?: string;
          duration?: number;
        }>;
        const withSynced = items.find((i) => i.syncedLyrics);
        if (withSynced?.syncedLyrics) {
          const parsed = parseLrc(withSynced.syncedLyrics);
          if (parsed.length > 0) {
            const finalLines = await clientRescueEasyAndTranslation(parsed, song.category);
            memoryLyricsCache.set(cacheKey, finalLines);
            saveStorageCache(LYRICS_CACHE_KEY, memoryLyricsCache);
            return finalLines;
          }
        }
      }

      if (song.lyrics.length > 0) {
        const ratio = song.duration > 0 && targetDur > 0 ? targetDur / song.duration : 1;
        const scaled = song.lyrics.map((line) => ({
          ...line,
          time: Math.round(line.time * ratio * 100) / 100,
        }));
        const finalLines = await clientRescueEasyAndTranslation(scaled, song.category);
        memoryLyricsCache.set(cacheKey, finalLines);
        saveStorageCache(LYRICS_CACHE_KEY, memoryLyricsCache);
        return finalLines;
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
