import { Artist, LyricLine, Song } from '../types/music';

const COVER_CACHE_KEY = 'baysic_cover_cache_v7';
const ARTIST_CACHE_KEY = 'baysic_artist_cache_v10';
const YT_CACHE_KEY = 'baysic_yt_cache_v11';
const LYRICS_CACHE_KEY = 'baysic_lyrics_cache_v13';

try {
  for (const oldKey of [
    'baysic_cover_cache_v5',
    'baysic_cover_cache_v6',
    'baysic_artist_cache_v8',
    'baysic_artist_cache_v9',
    'baysic_yt_cache_v9',
    'baysic_yt_cache_v10',
    'baysic_lyrics_cache_v11',
    'baysic_lyrics_cache_v12',
  ]) {
    localStorage.removeItem(oldKey);
  }
} catch {
  // ignore
}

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

const COUNTRY_BY_CATEGORY: Record<string, string> = {
  INDONESIA: 'ID',
  KOREA: 'KR',
  JEPANG: 'JP',
  THAILAND: 'TH',
  CHINA: 'CN',
  FILIPHINA: 'PH',
  PORTUGIS: 'BR',
  INGGRIS: 'US',
};

const BANNED_COVER_KEYWORDS = [
  'karaoke',
  'tribute',
  'ringtone',
  '8-bit',
  '8 bit',
  'lullaby',
  'piano cover',
  'guitar cover',
  'instrumental version',
  'made famous',
  'originally performed',
  'workout mix',
  'sped up',
  'slowed',
  'ao vivo',
  'en vivo',
  'concert',
  'live at',
  'live in',
  'live from',
  'unplugged',
  'tour edition',
];

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

function isBannedTitleOrAlbum(title: string, album: string, requestedTitle: string): boolean {
  const wantsSpecial = /\b(live|acoustic|concert|ao vivo)\b/i.test(requestedTitle);
  if (wantsSpecial) return false;
  const combined = `${title} ${album}`.toLowerCase();
  if (BANNED_COVER_KEYWORDS.some((kw) => combined.includes(kw))) return true;
  if (/\((?:live|acoustic|ao vivo|concert)[^)]*\)/i.test(combined)) return true;
  return false;
}

function artistAliases(artistName: string): string[] {
  const parts = artistName.split('/').map((s) => s.trim()).filter(Boolean);
  const aliases = [...parts];
  const lower = artistName.toLowerCase();
  if (lower.includes('peterpan')) aliases.push('NOAH', 'Peterpan');
  if (lower.includes('rosé')) aliases.push('ROSÉ', 'ROSE');
  if (lower === 'txt') aliases.push('TOMORROW X TOGETHER', 'TXT');
  if (lower.includes('dew jirawat')) aliases.push('DEW', 'Dew Jirawat');
  if (lower.includes('tee teeradech')) aliases.push('Tee Teeradech', 'TEE');
  if (lower.includes('bright vachirawit')) aliases.push('BRIGHT', 'Bright');
  if (lower.includes('win metawin')) aliases.push('WIN', 'Win Metawin');
  if (lower.includes("d'masiv")) aliases.push("D'Masiv", 'DMasiv');
  if (lower.includes('rokudenashi')) aliases.push('ロクデナシ', 'Rokudenashi');
  if (lower.includes('kenshi yonezu')) aliases.push('米津玄師', 'Kenshi Yonezu');
  if (lower.includes('official hige')) aliases.push('Official髭男dism', 'Official HIGE DANdism');
  if (lower.includes('fujii kaze')) aliases.push('藤井風', 'Fujii Kaze');
  if (lower.includes('mrs. green')) aliases.push('Mrs. GREEN APPLE');
  if (lower.includes('lan xin yu')) aliases.push('蓝心羽', '藍心羽', 'Lan Xin Yu');
  if (lower.includes('jay chou')) aliases.push('周杰伦', '周杰倫', 'Jay Chou');
  if (lower.includes('eric chou')) aliases.push('周兴哲', '周興哲', 'Eric Chou');
  if (lower.includes('g.e.m.')) aliases.push('邓紫棋', '鄧紫棋', 'G.E.M.');
  if (lower.includes('mao buyi')) aliases.push('毛不易', 'Mao Buyi', 'Mao Bu Yi');
  if (lower.includes('silence wang')) aliases.push('汪苏泷', '汪蘇瀧', 'Silence Wang');
  if (lower.includes('william jakrapatr'))
    aliases.push('William Jakrapatr', 'WILLIAM JAKRAPATR', 'วิลเลี่ยม จักรภัทร');
  if (lower.includes('jimmy & sea'))
    aliases.push('Jimmy & Sea', 'JimmySea', 'Jimmy, Sea', 'Jimmy Jitaraphol', 'Sea Tawinan', 'จิมมี่ จิตรพล', 'ซี ทวินันท์');
  if (lower.includes('moonlight chicken'))
    aliases.push('Earth Pirapat', 'Earth, Mix', 'Earth', 'Mix Sahaphap', 'First Kanaphan', 'Khaotung Thanawat', 'Gemini Norawit', 'Fourth Nattawat', 'Moonlight Chicken');
  if (lower.includes('nanon')) aliases.push('NANON', 'Nanon Korapat', 'นนน กรภัทร์', 'Nanon');
  if (lower.includes('scrubb')) aliases.push('Scrubb', 'SCRUBB', 'สครับบ์');
  if (lower.includes('cocktail')) aliases.push('COCKTAIL', 'Cocktail', 'ค็อกเทล');
  if (lower.includes('cortis')) aliases.push('CORTIS', '코르티스');
  if (lower.includes('lngshot')) aliases.push('LNGSHOT', '롱샷');
  if (lower.includes('hearts2hearts')) aliases.push('Hearts2Hearts', 'H2H', '하츠투하츠');
  if (lower.includes('yasmin')) aliases.push('Yasmin Sensação', 'Yasmin Sensacao');
  return Array.from(new Set(aliases));
}

function stripOstAndParens(title: string): string {
  return title
    .replace(/ost\.?\s*[\w.\s-]+$/i, '')
    .replace(/\(.*?\)/g, '')
    .trim();
}

function titleVariants(targetTitle: string): string[] {
  const cleanTarget = stripOstAndParens(targetTitle);
  const parenMatch = targetTitle.match(/\(([^)]+)\)/);
  const parenTitle = parenMatch ? parenMatch[1].trim() : '';
  const list = [cleanTarget, parenTitle].filter(Boolean);
  if (/^dj\s+/i.test(cleanTarget)) {
    list.push(cleanTarget.replace(/^dj\s+/i, '').trim());
  }
  const n = norm(cleanTarget);
  if (n === 'fanatico') list.push('Fanatismo');
  if (n === 'xiayutian' || parenTitle.includes('下雨天')) list.push('突然一场雨', '淋一场雨');
  return Array.from(new Set(list));
}

function scoreArtistMatch(candidateArtist: string, targetArtist: string): number {
  const cand = norm(candidateArtist);
  if (!cand) return 0;
  const aliases = artistAliases(targetArtist);
  let best = 0;
  for (const al of aliases) {
    const target = norm(al);
    if (!target) continue;
    if (cand === target) return 10;
    if (cand.includes(target) || target.includes(cand)) best = Math.max(best, 6);
  }
  return best;
}

function scoreTrackMatch(candidateTitle: string, targetTitle: string): number {
  const cand = norm(candidateTitle);
  const targets = titleVariants(targetTitle).map(norm).filter(Boolean);
  if (!cand || targets.length === 0) return 0;
  let best = 0;
  for (const targ of targets) {
    if (cand === targ) return 10;
    if (cand.startsWith(targ) || targ.startsWith(cand)) best = Math.max(best, 7);
    else if (cand.includes(targ) || targ.includes(cand)) best = Math.max(best, 5);
  }
  return best;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesTrackBoundary(candidateTitle: string, targetTitle: string): boolean {
  const variants = titleVariants(targetTitle);
  for (const cleanTarget of variants) {
    const cleanLower = cleanTarget.toLowerCase().trim();
    const isAsciiShort = /^[\x00-\x7F]+$/.test(cleanLower) && cleanLower.replace(/\s+/g, '').length <= 5;
    if (isAsciiShort) {
      const cleanAlpha = cleanLower.replace(/[^\p{L}\p{N}\s]/gu, '').trim();
      if (!cleanAlpha) continue;
      const re = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegExp(cleanAlpha)}(?:$|[^\\p{L}\\p{N}])`, 'iu');
      if (re.test(candidateTitle.normalize('NFKD'))) return true;
    } else {
      const nCand = norm(candidateTitle);
      const nTarget = norm(cleanTarget);
      if (nTarget && nCand.includes(nTarget)) return true;
    }
  }
  return false;
}

function hasUnrequestedVariant(candidateTitle: string, requestedTitle: string): boolean {
  const reqNorm = norm(requestedTitle);
  const badParen =
    /\b(live|ao\s*vivo|en\s*vivo|concert|tour|dvd|fancam|acoustic|unplugged|band\s*ver|remix|cover|karaoke|mad|amv|instrumental|sped\s*up|slowed|nightcore|8d|1\s*hour|mashup|demo|reaction|teaser|trailer|tutorial|acapella)\b|คาราโอเกะ|คอนเสิร์ต|แสดงสด|ร้องสด|现场|演唱会|伴奏|翻唱|콘서트|라이브|カバー|カラオケ|歌っちゃ王|ピアノ|ライブ/i;
  const matches = candidateTitle.matchAll(/[（(\[【]([^）)\]】]+)[）)\]】]/g);
  for (const m of matches) {
    const inside = (m[1] || '').trim();
    if (!inside) continue;
    const insideNorm = norm(inside);
    if (insideNorm && reqNorm.includes(insideNorm)) continue;
    if (badParen.test(inside)) return true;
  }
  return false;
}

function isConcertOrNonStudio(
  candidateTitle: string,
  channelOrAuthor: string,
  requestedTitle: string
): boolean {
  const isDjReq = requestedTitle.toLowerCase().startsWith('dj ');
  const wantsSpecial = /\b(remix|live|acoustic|concert|inst|instrumental|demo|mashup|ao vivo)\b/i.test(
    requestedTitle
  );
  if (isDjReq || wantsSpecial) return false;
  if (
    /^(?:\[?\d{6}\]?|\d{8}|\[?\d{2}\.\d{2}\.\d{2,4}\]?)\s+/i.test(candidateTitle.trim()) ||
    /[\[(]\d{6}[\])]|\b20\d{2}\s*(?:mama|concert|tour|live|festival|awards|fanday|fancon|fanmeet|starlympics?|summerswag)\b/i.test(
      candidateTitle
    )
  ) {
    return true;
  }
  if (
    /\s@\s/.test(candidateTitle) ||
    /#\S*(?:tour|concert|live|fanday|fancon|fanmeet|afterparty|stage|fancam|festival|encore|awards|starlympics?|summerswag)\b/i.test(
      candidateTitle
    )
  ) {
    return true;
  }
  const nonStudioKeywords =
    /\b(live(?!\s+action)|ao\s*vivo|en\s*vivo|concert|tour|dvd|fancam|fanday|fancon|fanmeet|fan\s*meeting|afterparty|after\s*party|starlympics?|starlimpics?|festival|showcase|encore|soundcheck|t-pop\s*stage|live\s*house|medley|turnê|turne|rock\s*in\s*rio|coachella|lollapalooza|glastonbury|summerswag|summersonic|mama\s*awards|melon\s*music|golden\s*disc|inkigayo|music\s*bank|music\s*core|m\s*countdown|the\s*seasons|sketchbook|immortal\s*songs|tiny\s*desk|tinydesk|killing\s*voice|first\s*take|it's\s*live|colors\s*show|unplugged|band\s*ver|band\s*version|acoustic|choreography|choreo|zumba|dance\s*practice|karaoke|mad|amv|instrumental|kwinst|remix|cover|covered\s*by|tribute|reaction|teaser|trailer|tutorial|behind|sped\s*up|slowed|nightcore|8d|1\s*hour|mashup|demo|unreleased|leaked|1\.0\+|version\s*1\.0|acapella|vocals?\s*only|tab|tabs)\b|เวอร์ชัน|เวอร์ชั่น|คาราโอเกะ|คอนเสิร์ต|แฟนมีต|แฟนคอน|แสดงสด|ร้องสด|งานคอน|现场|演唱会|音乐节|巡演|巡回|日本场|舞台|直拍|安可|打歌|音银|伴奏|纯音乐|翻唱|耳返|返听|爆改|清唱|吉他|贝斯|架子鼓|简谱|五线谱|琴谱|歌谱|乐谱|曲谱|教学|콘서트|라이브|무대|직캠|팬미팅|팬콘|앵콜|페스티벌|음악중심|인기가요|뮤직뱅크|엠카운트다운|더\s*시즌즈|킬링보이스|ライブ|コンサート|フェス|ツアー|公演|生歌|弾き語り|カバー|カラオケ|歌っちゃ王|ピアノ/i;
  if (nonStudioKeywords.test(candidateTitle)) return true;
  if (
    /\b(t-pop\s*stage|kbs\s*kpop|mbc\s*kpop|sbs\s*kpop|mnet\s*k-pop|1thek\s*live|it's\s*live|the\s*first\s*take|npr\s*music|bbc\s*radio|coachella|fancam)\b|谱|吉他|贝斯|鼓|钢琴|教学|教室/i.test(
      channelOrAuthor
    )
  ) {
    return true;
  }
  return hasUnrequestedVariant(candidateTitle, requestedTitle);
}

function parseDurationText(txt: string): number {
  const parts = txt.trim().split(':').map((n) => Number(n));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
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

const enqueueCover = createQueue(6);
const enqueueArtist = createQueue(3);

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

async function youtubeInnertubeSearch(query: string, params?: string, timeoutMs = 1700): Promise<any> {
  try {
    const res = await withTimeout(
      fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: {
            client: {
              clientName: 'WEB',
              clientVersion: '2.20241120.01.00',
              hl: 'en',
              gl: 'US',
            },
          },
          query,
          ...(params ? { params } : {}),
        }),
      }),
      timeoutMs,
      null as Response | null
    );
    if (res && res.ok) {
      return await res.json();
    }
  } catch {
    // fall through
  }
  return null;
}

export async function resolveSongCover(song: Song): Promise<string | null> {
  const cached = memoryCoverCache.get(song.id);
  if (cached) return cached;
  const existing = inFlightCovers.get(song.id);
  if (existing) return existing;

  const promise = enqueueCover(async () => {
    try {
      const primaryArtist = song.artistName.split('/')[0].trim();
      const variants = titleVariants(song.title);
      const cleanTitle = variants[0] || song.title;
      const country = COUNTRY_BY_CATEGORY[song.category] || 'US';
      const aliases = artistAliases(song.artistName);
      const searchArtist =
        aliases.find((a) => a !== song.artistName && a.length < song.artistName.length) || primaryArtist;

      const candidates: Array<{ url: string; score: number }> = [];
      const itunesCountries = Array.from(new Set([country, 'US']));

      for (const c of itunesCountries) {
        const queries = Array.from(
          new Set([
            `${searchArtist} ${cleanTitle}`,
            `${primaryArtist} ${cleanTitle}`,
            variants[1] ? `${searchArtist} ${variants[1]}` : '',
            song.artistName.includes('Peterpan') ? `NOAH ${cleanTitle}` : '',
            song.artistName.includes('Peterpan') ? `Peterpan ${cleanTitle}` : '',
          ].filter(Boolean))
        );
        for (const q of queries) {
          try {
            const res = await fetch(
              `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=${c}&media=music&entity=song&limit=10`
            );
            if (!res.ok) continue;
            const json = (await res.json()) as {
              results?: Array<{
                trackName?: string;
                artistName?: string;
                collectionName?: string;
                artworkUrl100?: string;
              }>;
            };
            for (const item of json.results || []) {
              if (!item.artworkUrl100) continue;
              const tName = item.trackName || '';
              const aName = item.artistName || '';
              const cName = item.collectionName || '';
              if (isBannedTitleOrAlbum(tName, cName, song.title)) continue;
              const aScore = scoreArtistMatch(aName, song.artistName);
              const tScore = scoreTrackMatch(tName, song.title);
              if (aScore === 0 || tScore === 0) continue;
              let bonus = 0;
              if (norm(cName).includes(norm(song.album)) || norm(song.album).includes(norm(cName))) bonus += 5;
              if (cName.toLowerCase().includes('hits') || cName.toLowerCase().includes('compilation')) bonus -= 2;
              candidates.push({
                url: item.artworkUrl100.replace('100x100bb', '600x600bb'),
                score: aScore + tScore + bonus,
              });
            }
          } catch {
            // continue
          }
        }
      }

      if (candidates.length === 0 && song.album) {
        try {
          const albRes = await fetch(
            `https://itunes.apple.com/search?term=${encodeURIComponent(`${searchArtist} ${song.album}`)}&country=${country}&media=music&entity=album&limit=6`
          );
          if (albRes.ok) {
            const albJson = (await albRes.json()) as {
              results?: Array<{ artistName?: string; collectionName?: string; artworkUrl100?: string }>;
            };
            for (const item of albJson.results || []) {
              if (!item.artworkUrl100) continue;
              const aScore = scoreArtistMatch(item.artistName || '', song.artistName);
              if (aScore === 0 || isBannedTitleOrAlbum('', item.collectionName || '', song.title)) continue;
              candidates.push({
                url: item.artworkUrl100.replace('100x100bb', '600x600bb'),
                score: aScore + 6,
              });
            }
          }
        } catch {
          // ignore
        }
      }

      for (const t of variants) {
        try {
          const q = `${searchArtist} ${t}`;
          const dzRes = await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=8`);
          if (!dzRes.ok) continue;
          const dzJson = (await dzRes.json()) as {
            data?: Array<{
              title?: string;
              artist?: { name?: string };
              album?: { title?: string; cover_xl?: string; cover_big?: string };
            }>;
          };
          for (const item of dzJson.data || []) {
            const cov = item.album?.cover_xl || item.album?.cover_big;
            if (!cov) continue;
            const tName = item.title || '';
            const aName = item.artist?.name || '';
            const cName = item.album?.title || '';
            if (isBannedTitleOrAlbum(tName, cName, song.title)) continue;
            const aScore = scoreArtistMatch(aName, song.artistName);
            const tScore = scoreTrackMatch(tName, song.title);
            if (aScore === 0 || tScore === 0) continue;
            let bonus = 2;
            if (norm(cName).includes(norm(song.album)) || norm(song.album).includes(norm(cName))) bonus += 5;
            candidates.push({ url: cov, score: aScore + tScore + bonus });
          }
        } catch {
          // continue
        }
      }

      if (candidates.length > 0) {
        candidates.sort((a, b) => b.score - a.score);
        const bestUrl = candidates[0].url;
        memoryCoverCache.set(song.id, bestUrl);
        saveStorageCache(COVER_CACHE_KEY, memoryCoverCache);
        return bestUrl;
      }

      const ytList = await resolveYouTubeCandidates(song);
      if (ytList.length > 0) {
        const topicCand = ytList.find((y) => y.channel.toLowerCase().includes('- topic')) || ytList[0];
        if (topicCand?.videoId) {
          const ytThumb = `https://i.ytimg.com/vi/${topicCand.videoId}/hqdefault.jpg`;
          memoryCoverCache.set(song.id, ytThumb);
          saveStorageCache(COVER_CACHE_KEY, memoryCoverCache);
          return ytThumb;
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

async function fetchDeezerArtistPhoto(name: string): Promise<string | null> {
  if (name.toLowerCase() === 'bini') return null;
  const aliases = artistAliases(name);
  for (const alias of aliases) {
    try {
      const res = await fetch(`https://api.deezer.com/search/artist?q=${encodeURIComponent(alias)}&limit=5`);
      if (!res.ok) continue;
      const json = (await res.json()) as {
        data?: Array<{ name?: string; picture_xl?: string; picture_big?: string; nb_fan?: number }>;
      };
      const matches = (json.data || [])
        .filter(
          (item) =>
            (item.picture_xl || item.picture_big) &&
            !String(item.picture_xl || item.picture_big).includes('/images/artist//') &&
            !String(item.picture_xl || item.picture_big).includes('d41d8cd98f00b204e9800998ecf8427e')
        )
        .map((item) => ({
          url: item.picture_xl || item.picture_big || '',
          score: scoreArtistMatch(item.name || '', name),
          fans: item.nb_fan || 0,
        }))
        .filter((x) => x.score >= 6 && x.url)
        .sort((a, b) => b.score - a.score || b.fans - a.fans);
      if (matches.length > 0) return matches[0].url;
    } catch {
      // continue
    }
  }
  return null;
}

async function fetchWikiArtistPhoto(wikiTitle: string, wikiLang: string): Promise<string | null> {
  if (!wikiTitle) return null;
  for (const lang of Array.from(new Set([wikiLang || 'en', 'en', 'id']))) {
    try {
      const res = await fetch(
        `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle.replace(/ /g, '_'))}`,
        { headers: { 'User-Agent': 'BaysicMusic/1.0' } }
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        originalimage?: { source?: string };
        thumbnail?: { source?: string };
      };
      const pic = data.originalimage?.source || data.thumbnail?.source;
      if (pic && !pic.toLowerCase().endsWith('.svg')) return pic;
    } catch {
      // continue
    }
  }
  return null;
}

async function fetchYouTubeChannelAvatar(name: string): Promise<string | null> {
  const aliases = artistAliases(name);
  const ytQueries = name.toLowerCase() === 'bini' ? ['BINI Official', 'BINI PH'] : aliases;
  for (const qName of ytQueries) {
    try {
      const data = await youtubeInnertubeSearch(qName, 'EgIQAg==', 4000);
      if (!data) continue;
      const sections =
        data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
      const candidates: Array<{ url: string; score: number }> = [];
      for (const sec of sections) {
        for (const item of sec?.itemSectionRenderer?.contents || []) {
          const ch = item.channelRenderer;
          if (!ch?.thumbnail?.thumbnails?.length) continue;
          const chTitle = ch.title?.simpleText || '';
          const aScore = scoreArtistMatch(chTitle, name);
          if (aScore === 0) continue;
          const rawUrl = ch.thumbnail.thumbnails[ch.thumbnail.thumbnails.length - 1]?.url || '';
          if (!rawUrl) continue;
          const fullUrl = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl;
          const hiResUrl = fullUrl.replace(/=s\d+-c-k-c0x00ffffff-no-rj.*/, '=s800-c-k-c0x00ffffff-no-rj');
          const verifiedBonus = Array.isArray(ch.ownerBadges) && ch.ownerBadges.length > 0 ? 10 : 0;
          const exactBonus = norm(chTitle) === norm(qName) ? 15 : 0;
          const noisyPenalty = /\b(topic|fan|clips|edits|reaction|lyrics)\b/i.test(chTitle) ? -6 : 0;
          candidates.push({ url: hiResUrl, score: aScore + verifiedBonus + exactBonus + noisyPenalty });
        }
      }
      if (candidates.length > 0) {
        candidates.sort((a, b) => b.score - a.score);
        return candidates[0].url;
      }
    } catch {
      // continue
    }
  }
  return null;
}

async function fetchItunesArtistFallback(artist: Artist): Promise<string | null> {
  const country = COUNTRY_BY_CATEGORY[artist.category] || 'ID';
  const queries = Array.from(new Set([artist.itunesQuery, artist.name].filter(Boolean)));
  for (const q of queries) {
    for (const c of Array.from(new Set([country, 'US']))) {
      try {
        const res = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=${c}&media=music&entity=song&limit=3`
        );
        if (!res.ok) continue;
        const data = (await res.json()) as {
          results?: Array<{ artistName?: string; artworkUrl100?: string }>;
        };
        const matched = (data.results || []).find(
          (r) => r.artworkUrl100 && scoreArtistMatch(r.artistName || '', artist.name) > 0
        );
        const art = matched?.artworkUrl100 || data.results?.[0]?.artworkUrl100;
        if (art) return art.replace('100x100bb', '600x600bb');
      } catch {
        // continue
      }
    }
  }
  return null;
}

export async function resolveArtistPhoto(artist: Artist): Promise<string | null> {
  const cached = memoryArtistCache.get(artist.id);
  if (cached) return cached;
  const existing = inFlightArtists.get(artist.id);
  if (existing) return existing;

  const promise = enqueueArtist(async () => {
    try {
      let pic: string | null = null;
      if (artist.photoSource === 'wiki') {
        pic =
          (await fetchWikiArtistPhoto(artist.wikiTitle, artist.wikiLang || 'en')) ||
          (await fetchYouTubeChannelAvatar(artist.name)) ||
          (await fetchDeezerArtistPhoto(artist.name));
      } else if (artist.photoSource === 'youtube') {
        pic =
          (await fetchYouTubeChannelAvatar(artist.name)) ||
          (await fetchDeezerArtistPhoto(artist.name)) ||
          (await fetchWikiArtistPhoto(artist.wikiTitle, artist.wikiLang || 'en'));
      } else {
        pic =
          (await fetchDeezerArtistPhoto(artist.name)) ||
          (await fetchWikiArtistPhoto(artist.wikiTitle, artist.wikiLang || 'en')) ||
          (await fetchYouTubeChannelAvatar(artist.name));
      }
      if (!pic) {
        pic = await fetchItunesArtistFallback(artist);
      }
      if (pic) {
        memoryArtistCache.set(artist.id, pic);
        saveStorageCache(ARTIST_CACHE_KEY, memoryArtistCache);
        return pic;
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

let cachedScClientId = '';
let cachedScClientExpires = 0;

async function warmSoundCloudClientId(): Promise<string> {
  if (cachedScClientId && Date.now() < cachedScClientExpires) return cachedScClientId;
  try {
    const page = await withTimeout(
      fetch('https://soundcloud.com/discover', {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
      }),
      3500,
      null as Response | null
    );
    if (!page || !page.ok) return '';
    const html = await page.text();
    const scripts = Array.from(html.matchAll(/src="(https:\/\/a-v2\.sndcdn\.com\/assets\/[^"]+\.js)"/g)).map(
      (m) => m[1]
    );
    for (const s of scripts.reverse().slice(0, 5)) {
      const jsRes = await withTimeout(fetch(s), 2500, null as Response | null);
      if (!jsRes || !jsRes.ok) continue;
      const js = await jsRes.text();
      const m = js.match(/client_id:"([a-zA-Z0-9]{20,40})"/);
      if (m) {
        cachedScClientId = m[1];
        cachedScClientExpires = Date.now() + 30 * 60 * 1000;
        return cachedScClientId;
      }
    }
  } catch {
    // ignore
  }
  return '';
}

if (typeof window !== 'undefined') {
  window.setTimeout(() => {
    void warmSoundCloudClientId();
  }, 1200);
}

function browserSupportsHlsAudio(): boolean {
  try {
    if (typeof document === 'undefined') return false;
    const a = document.createElement('audio');
    return Boolean(a.canPlayType('application/vnd.apple.mpegurl'));
  } catch {
    return false;
  }
}

async function resolveSoundCloudStream(song: Song, query: string): Promise<DirectAudioStream | null> {
  try {
    const cid = cachedScClientId && Date.now() < cachedScClientExpires ? cachedScClientId : '';
    if (!cid) return null;
    const allowHls = browserSupportsHlsAudio();

    const res = await withTimeout(
      fetch(
        `https://api-v2.soundcloud.com/search/tracks?q=${encodeURIComponent(query)}&client_id=${cid}&limit=6`
      ),
      1100,
      null as Response | null
    );
    if (!res || !res.ok) return null;
    const json = (await res.json()) as {
      collection?: Array<{
        title?: string;
        policy?: string;
        streamable?: boolean;
        duration?: number;
        full_duration?: number;
        user?: { username?: string };
        media?: { transcodings?: Array<{ url?: string; format?: { protocol?: string } }> };
      }>;
    };

    for (const tr of json.collection || []) {
      if (!tr.streamable || tr.policy !== 'ALLOW' || !tr.title) continue;
      const durSec = Math.round((tr.duration || 0) / 1000);
      const fullSec = Math.round((tr.full_duration || 0) / 1000);
      if (durSec < 55 || (fullSec > 0 && Math.abs(durSec - fullSec) > 5)) continue;
      if (isConcertOrNonStudio(tr.title, tr.user?.username || '', song.title)) continue;
      const tScore = scoreTrackMatch(tr.title, song.title);
      const aScore = Math.max(
        scoreArtistMatch(tr.title, song.artistName),
        scoreArtistMatch(tr.user?.username || '', song.artistName)
      );
      if (tScore < 7 || aScore === 0 || !matchesTrackBoundary(tr.title, song.title)) continue;
      if (song.duration > 30 && Math.abs(durSec - song.duration) > 10) continue;

      const tc =
        tr.media?.transcodings?.find((x) => x.format?.protocol === 'progressive' && x.url) ||
        (allowHls ? tr.media?.transcodings?.find((x) => x.format?.protocol === 'hls' && x.url) : undefined);
      if (!tc?.url) continue;

      const trRes = await withTimeout(fetch(`${tc.url}?client_id=${cid}`), 1000, null as Response | null);
      if (!trRes || !trRes.ok) continue;
      const trData = (await trRes.json()) as { url?: string };
      if (trData.url) {
        return {
          streamUrl: trData.url,
          durationSeconds: durSec,
          source: 'soundcloud',
        };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

async function resolveKugouStream(song: Song, query: string): Promise<DirectAudioStream | null> {
  try {
    const isDjTrack = song.title.toLowerCase().startsWith('dj ');
    const wantsSpecial = /(remix|live|acoustic|inst|demo|ver\.|version)/i.test(song.title);
    const searchRes = await withTimeout(
      fetch(
        `https://mobileservice.kugou.com/api/v3/search/song?format=json&keyword=${encodeURIComponent(query)}&page=1&pagesize=5`
      ),
      1100,
      null as Response | null
    );
    if (!searchRes || !searchRes.ok) return null;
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

    for (const item of json.data?.info || []) {
      if (!item.hash || !item.songname || !item.singername || item.privilege === 10) continue;
      if (
        !wantsSpecial &&
        !isDjTrack &&
        (/\b(dj|kwinst|inst|edit|ver|version)\b/i.test(item.songname) ||
          isConcertOrNonStudio(item.songname, item.singername, song.title))
      ) {
        continue;
      }
      const tScore = scoreTrackMatch(item.songname, song.title);
      const aScore = scoreArtistMatch(item.singername, song.artistName);
      if (tScore < 7 || aScore === 0 || !matchesTrackBoundary(item.songname, song.title)) continue;
      if (song.duration > 30 && item.duration && Math.abs(item.duration - song.duration) > 5) continue;

      const playRes = await withTimeout(
        fetch(`https://m.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash=${encodeURIComponent(item.hash)}`, {
          headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' },
        }),
        1000,
        null as Response | null
      );
      if (!playRes || !playRes.ok) continue;
      const playData = (await playRes.json()) as {
        error?: string;
        url?: string;
        timeLength?: number;
      };
      if (playData.url && !playData.error && (playData.timeLength || 0) >= 55) {
        if (song.duration > 30 && playData.timeLength && Math.abs(playData.timeLength - song.duration) > 5) {
          continue;
        }
        return {
          streamUrl: playData.url,
          durationSeconds: playData.timeLength || item.duration || song.duration,
          source: 'kugou',
        };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export async function resolveDirectAudioStream(song: Song): Promise<DirectAudioStream | null> {
  const cached = memoryDirectAudioCache.get(song.id);
  if (cached && Date.now() < cached.expiresAt) return cached.data;
  const existing = inFlightDirectAudio.get(song.id);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const variants = titleVariants(song.title);
      const aliases = artistAliases(song.artistName);
      const primaryArtist = song.artistName.split('/')[0].trim();
      const stageArtist =
        aliases.find((a) => a !== primaryArtist && a.length >= 2 && a.length < primaryArtist.length) ||
        primaryArtist;
      const kw = `${stageArtist} ${variants[0] || song.title}`.trim();

      const [kugou, sc] = await withTimeout(
        Promise.all([resolveKugouStream(song, kw), resolveSoundCloudStream(song, kw)]),
        1200,
        [null, null] as [DirectAudioStream | null, DirectAudioStream | null]
      );
      const winner = kugou || sc;
      if (winner) {
        memoryDirectAudioCache.set(song.id, {
          data: winner,
          expiresAt: Date.now() + 20 * 60 * 1000,
        });
        return winner;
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

interface RankedVideo extends YouTubeCandidate {
  score: number;
  isStudioMaster: boolean;
}

export async function resolveYouTubeCandidates(song: Song): Promise<YouTubeCandidate[]> {
  const cached = memoryYtCache.get(song.id);
  if (cached && cached.length > 0) return cached;
  const existing = inFlightYt.get(song.id);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const variants = titleVariants(song.title);
      const cleanTitle = variants[0] || song.title;
      const aliases = artistAliases(song.artistName);
      const primaryArtist = song.artistName.split('/')[0].trim();
      const stageArtist =
        aliases.find((a) => a !== primaryArtist && a.length >= 2 && a.length < primaryArtist.length) ||
        primaryArtist;
      const featClean = song.feat ? song.feat.replace(/^feat\.?\s*/i, '').trim() : '';
      const isDjTrack = song.title.toLowerCase().startsWith('dj ');
      const isOstTrack = /\bost\b/i.test(song.title);

      const parseSearchPage = async (queryText: string): Promise<RankedVideo[]> => {
        try {
          const data = await youtubeInnertubeSearch(queryText, undefined, 1600);
          if (!data) return [];
          const sections =
            data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
          const list: RankedVideo[] = [];

          for (const sec of sections) {
            for (const item of sec?.itemSectionRenderer?.contents || []) {
              const vr = item.videoRenderer;
              if (!vr?.videoId) continue;
              const vTitle = vr.title?.runs?.map((r: any) => r.text || '').join('') || '';
              const vChan = vr.ownerText?.runs?.map((r: any) => r.text || '').join('') || '';
              const vLen = parseDurationText(vr.lengthText?.simpleText || '');
              if (vLen > 0 && (vLen < 60 || vLen > 600)) continue;
              if (isConcertOrNonStudio(vTitle, vChan, song.title)) continue;

              const lower = vTitle.toLowerCase();
              const chanLower = vChan.toLowerCase();
              const nTitle = norm(vTitle);
              const nTargetTitle = norm(cleanTitle);
              const nParen = variants[1] ? norm(variants[1]) : '';
              const nArtist = norm(stageArtist);

              const hasTitleMatch =
                matchesTrackBoundary(vTitle, song.title) ||
                (nTargetTitle.length >= 4 && nTitle.includes(nTargetTitle)) ||
                (nParen.length >= 2 && nTitle.includes(nParen)) ||
                scoreTrackMatch(vTitle, song.title) >= 7;
              if (!hasTitleMatch) continue;

              const hasArtistMatch =
                (nArtist.length >= 2 && nTitle.includes(nArtist)) ||
                scoreArtistMatch(vTitle, song.artistName) > 0 ||
                scoreArtistMatch(vChan, song.artistName) > 0 ||
                (featClean ? scoreArtistMatch(vTitle, featClean) > 0 || scoreArtistMatch(vChan, featClean) > 0 : false) ||
                (isDjTrack && nTitle.includes(norm(variants[variants.length - 1] || cleanTitle)));
              if (!hasArtistMatch) continue;

              let score = 6;
              if (nTargetTitle && nTitle.includes(nTargetTitle)) score += 8;
              if (nParen && nTitle.includes(nParen)) score += 7;
              if (scoreTrackMatch(vTitle, song.title) >= 7) score += 6;

              const isTopic = chanLower.includes('- topic');
              const isOfficialArtistChannel =
                isTopic ||
                scoreArtistMatch(vChan, song.artistName) >= 6 ||
                (featClean ? scoreArtistMatch(vChan, featClean) >= 6 : false);
              const isOfficialLabel =
                /\b(gmmtv\s*records|riser\s*music|genelab|gmm\s*grammy|boxx\s*music|what\s*the\s*duck|spicydisc|smallroom|loveis|som\s*livre|vevo|atlantic\s*records|republic\s*records|interscope|warner\s*music|sony\s*music|universal\s*music|smtown|hybe\s*labels|yg\s*entertainment|jyp\s*entertainment|starship|cube|musica\s*studios|trinity\s*optima)\b/i.test(
                  vChan
                );
              const isOfficialAudio =
                lower.includes('official audio') ||
                lower.includes('áudio oficial') ||
                lower.includes('audio oficial') ||
                lower.includes('(audio)') ||
                lower.includes('[audio]') ||
                lower.includes('audio only');
              const isLyricVideo =
                lower.includes('official lyric') || lower.includes('lyric video') || lower.includes('lyrics');
              const isMusicVideo =
                lower.includes('official music video') ||
                lower.includes('music video') ||
                lower.includes('official mv') ||
                lower.includes('m/v') ||
                lower.includes('official video') ||
                lower.includes('vídeo oficial') ||
                lower.includes('video oficial') ||
                lower.includes('[mv]') ||
                lower.includes('(mv)');

              if (isTopic) score += 30;
              if (isOfficialArtistChannel && !isTopic) score += 16;
              if (isOfficialLabel && !isOfficialArtistChannel) score += 12;
              if (isOfficialAudio) score += 20;
              if (isLyricVideo) score += 12;
              if (isMusicVideo) score -= 24;
              if (/\b(ao\s*vivo|dvd)\b/i.test(lower)) score -= 24;

              if (song.duration > 30 && vLen > 30) {
                const diff = Math.abs(vLen - song.duration);
                if (diff <= 1.5) score += 18;
                else if (diff <= 3) score += 12;
                else if (diff <= 6) score += 5;
                else if (diff <= 12) score -= 4;
                else score -= 18;
              }

              list.push({
                videoId: vr.videoId,
                title: vTitle,
                channel: vChan,
                durationSeconds: vLen,
                score,
                isStudioMaster: isTopic || isOfficialAudio || isOfficialArtistChannel || isOfficialLabel,
              });
            }
          }
          return list;
        } catch {
          return [];
        }
      };

      const primarySuffix = isDjTrack ? 'remix full bass' : isOstTrack ? 'audio' : 'official audio';
      const rawMap = new Map<string, RankedVideo>();
      const merge = (items: RankedVideo[]) => {
        for (const item of items) {
          const prev = rawMap.get(item.videoId);
          if (!prev || item.score > prev.score) rawMap.set(item.videoId, item);
        }
      };

      const primaryQuery = `${stageArtist} ${featClean} ${cleanTitle} ${primarySuffix}`.replace(/\s+/g, ' ').trim();
      const topicQuery = `${stageArtist} ${cleanTitle} topic`.trim();
      const [r1, r2] = await Promise.all([
        parseSearchPage(primaryQuery),
        !isDjTrack ? parseSearchPage(topicQuery) : Promise.resolve([]),
      ]);
      merge(r1);
      merge(r2);

      if (rawMap.size === 0) {
        const extraPasses: Promise<RankedVideo[]>[] = [];
        if (variants[1]) extraPasses.push(parseSearchPage(`${stageArtist} ${variants[1]}`.trim()));
        if (variants[2]) extraPasses.push(parseSearchPage(`${stageArtist} ${variants[2]}`.trim()));
        if (primaryArtist !== stageArtist) extraPasses.push(parseSearchPage(`${primaryArtist} ${cleanTitle}`.trim()));
        extraPasses.push(parseSearchPage(`${stageArtist} ${variants[variants.length - 1] || cleanTitle}`.trim()));
        const results = await Promise.all(extraPasses);
        for (const r of results) merge(r);
      }

      const finalResult = Array.from(rawMap.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((c) => ({
          videoId: c.videoId,
          title: c.title,
          channel: c.channel,
          durationSeconds: c.durationSeconds,
        }));

      if (finalResult.length > 0) {
        memoryYtCache.set(song.id, finalResult);
        saveStorageCache(YT_CACHE_KEY, memoryYtCache);
      }
      return finalResult;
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
  let offsetSec = 0;
  const offsetMatch = lrcText.match(/\[offset:\s*(-?\d+)\s*\]/i);
  if (offsetMatch) {
    offsetSec = Number(offsetMatch[1]) / 1000;
  }
  const tagRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  for (const rawLine of lrcText.split(/\r?\n/)) {
    const matches = Array.from(rawLine.matchAll(tagRegex));
    if (matches.length === 0) continue;
    const text = rawLine.replace(tagRegex, '').replace(/\[[a-z]{2,8}:[^\]]*\]/gi, '').trim();
    if (!text) continue;
    for (const m of matches) {
      const min = Number(m[1]);
      const sec = Number(m[2]);
      const msStr = (m[3] || '0').padEnd(3, '0').slice(0, 3);
      const rawTime = min * 60 + sec + Number(msStr) / 1000 - offsetSec;
      const time = Math.max(0, Math.round(rawTime * 100) / 100);
      lines.push({ time, text });
    }
  }
  lines.sort((a, b) => a.time - b.time);
  return lines;
}

async function clientRescueEasyAndTranslation(lines: LyricLine[], category: string): Promise<LyricLine[]> {
  if (category === 'INDONESIA' || lines.length === 0) return lines;
  const sl = CLIENT_LANG_MAP[category] || 'en';
  const needsEasyCat = ['JEPANG', 'KOREA', 'THAILAND', 'CHINA', 'PORTUGIS'].includes(category);

  const missingIndices: number[] = [];
  lines.forEach((l, i) => {
    const txt = l.text.trim();
    if (!txt || txt.startsWith('♪') || txt.endsWith('♪')) return;
    const hasNonAscii = /[^\x00-\x7F]/.test(txt);
    if ((needsEasyCat && hasNonAscii && !l.easy) || !l.translation) missingIndices.push(i);
  });

  if (missingIndices.length === 0) return lines;
  const cloned = lines.map((l) => ({ ...l }));

  const batches: number[][] = [];
  const capped = missingIndices.slice(0, 60);
  for (let i = 0; i < capped.length; i += 15) {
    batches.push(capped.slice(i, i + 15));
  }

  await withTimeout(
    Promise.all(
      batches.map(async (batch) => {
        try {
          const joined = batch.map((idx) => cloned[idx].text.replace(/\n+/g, ' ').trim()).join('\n');
          const res = await withTimeout(
            fetch(
              `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=id&dt=t&dt=rm&q=${encodeURIComponent(joined)}`
            ),
            1600,
            null as Response | null
          );
          if (!res || !res.ok) return;
          const ct = res.headers.get('content-type') || '';
          if (!ct.includes('json') && !ct.includes('javascript')) return;
          const data = (await res.json()) as [Array<[string?, string?, unknown?, string?]>];
          const segs = data[0] || [];
          const fullTr = segs.map((s) => s?.[0] || '').join('');
          const trLines = fullTr.split('\n');
          const fullRm = segs.map((s) => (typeof s?.[3] === 'string' ? s[3] : '')).join('');
          const rmLines = fullRm.split('\n');
          batch.forEach((idx, pos) => {
            const tr = (trLines[pos] || '').trim();
            if (!cloned[idx].translation && tr) cloned[idx].translation = tr;
            const rm = (rmLines[pos] || '').trim();
            if (needsEasyCat && !cloned[idx].easy && /[^\x00-\x7F]/.test(cloned[idx].text) && rm) {
              cloned[idx].easy = rm;
            }
          });
        } catch {
          // ignore
        }
      })
    ),
    2000,
    undefined
  );
  return cloned;
}

export async function resolveSyncedLyrics(song: Song, actualDuration: number): Promise<LyricLine[]> {
  const targetDur = Math.round(actualDuration > 30 ? actualDuration : song.duration);
  const cacheKey = `${song.id}::${song.category}::${Math.round(targetDur / 3) * 3}`;
  const cached = memoryLyricsCache.get(cacheKey);
  if (cached && cached.length > 0) return cached;
  const existing = inFlightLyrics.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const variants = titleVariants(song.title);
      const cleanTitle = variants[0] || song.title;
      const primaryArtist = song.artistName.split('/')[0].trim();
      const aliases = artistAliases(song.artistName);
      const searchArtist =
        aliases.find((a) => a !== primaryArtist && a.length >= 2 && a.length < primaryArtist.length) ||
        primaryArtist;

      const [getRes, searchRes] = await Promise.all([
        withTimeout(
          fetch(
            `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(searchArtist)}&duration=${targetDur}`
          ),
          2500,
          null as Response | null
        ),
        withTimeout(
          fetch(
            `https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(searchArtist)}`
          ),
          2500,
          null as Response | null
        ),
      ]);

      const candidates: Array<{
        trackName?: string;
        artistName?: string;
        albumName?: string;
        syncedLyrics?: string;
        duration?: number;
      }> = [];

      if (getRes && getRes.ok) {
        const one = await getRes.json();
        if (one?.syncedLyrics) candidates.push(one);
      }
      if (searchRes && searchRes.ok) {
        const arr = await searchRes.json();
        if (Array.isArray(arr)) candidates.push(...arr);
      }

      if (candidates.length === 0 && variants[1]) {
        const altRes = await withTimeout(
          fetch(
            `https://lrclib.net/api/search?track_name=${encodeURIComponent(variants[1])}&artist_name=${encodeURIComponent(searchArtist)}`
          ),
          2000,
          null as Response | null
        );
        if (altRes && altRes.ok) {
          const arr = await altRes.json();
          if (Array.isArray(arr)) candidates.push(...arr);
        }
      }

      const valid = candidates
        .filter((item) => {
          if (!item.syncedLyrics) return false;
          const tName = item.trackName || '';
          const aName = item.artistName || '';
          const alName = item.albumName || '';
          if (isBannedTitleOrAlbum(tName, alName, song.title)) return false;
          if (tName && scoreTrackMatch(tName, song.title) < 5) return false;
          if (aName && scoreArtistMatch(aName, song.artistName) === 0) return false;
          if (item.duration && Math.abs(item.duration - targetDur) > 8) return false;
          return true;
        })
        .sort((a, b) => {
          const da = a.duration ? Math.abs(a.duration - targetDur) : 99;
          const db = b.duration ? Math.abs(b.duration - targetDur) : 99;
          return da - db;
        });

      const matched = valid[0];
      if (matched?.syncedLyrics) {
        let parsed = parseLrc(matched.syncedLyrics);
        if (parsed.length > 0) {
          if (matched.duration && Math.abs(matched.duration - targetDur) >= 1.5) {
            const ratio = targetDur / matched.duration;
            parsed = parsed.map((line) => ({
              ...line,
              time: Math.round(line.time * ratio * 100) / 100,
            }));
          }
          const finalLines = await clientRescueEasyAndTranslation(parsed, song.category);
          memoryLyricsCache.set(cacheKey, finalLines);
          saveStorageCache(LYRICS_CACHE_KEY, memoryLyricsCache);
          return finalLines;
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
