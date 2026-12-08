import express from 'express';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// In-memory server caches for fast repeated responses
const coverCache = new Map<string, string | null>();
const artistCache = new Map<string, string | null>();
const youtubeCache = new Map<string, YouTubeCandidate[]>();
const lyricsCache = new Map<
  string,
  Array<{ time: number; text: string; easy?: string; translation?: string }>
>();
const directAudioMetaCache = new Map<
  string,
  { streamUrl: string | null; durationSeconds: number; source: string; expiresAt: number }
>();
const biliDashUrlCache = new Map<string, { urls: string[]; mimeType: string; expiresAt: number }>();

let cachedBiliCookie = '';
let cachedBiliCookieExpires = 0;
let cachedScClientId = '';
let cachedScClientExpires = 0;

interface YouTubeCandidate {
  videoId: string;
  title: string;
  channel: string;
  durationSeconds: number;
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
];

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

function isBannedTitleOrAlbum(title: string, album: string): boolean {
  const combined = `${title} ${album}`.toLowerCase();
  return BANNED_COVER_KEYWORDS.some((kw) => combined.includes(kw));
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
    aliases.push(
      'Jimmy & Sea',
      'JimmySea',
      'Jimmy, Sea',
      'Jimmy Jitaraphol',
      'Sea Tawinan',
      'จิมมี่ จิตรพล',
      'ซี ทวินันท์'
    );
  if (lower.includes('moonlight chicken'))
    aliases.push(
      'Earth Pirapat',
      'Earth, Mix',
      'Earth',
      'Mix Sahaphap',
      'First Kanaphan',
      'Khaotung Thanawat',
      'Gemini Norawit',
      'Fourth Nattawat',
      'Moonlight Chicken'
    );
  if (lower.includes('nanon')) aliases.push('NANON', 'Nanon Korapat', 'นนน กรภัทร์', 'Nanon');
  if (lower.includes('scrubb')) aliases.push('Scrubb', 'SCRUBB', 'สครับบ์');
  if (lower.includes('cocktail')) aliases.push('COCKTAIL', 'Cocktail', 'ค็อกเทล');
  if (lower.includes('cortis')) aliases.push('CORTIS', '코르티스');
  if (lower.includes('lngshot')) aliases.push('LNGSHOT', '롱샷');
  if (lower.includes('hearts2hearts')) aliases.push('Hearts2Hearts', 'H2H', '하츠투하츠');
  return Array.from(new Set(aliases));
}

function stripOstAndParens(title: string): string {
  return title
    .replace(/ost\.?\s*[\w.\s-]+$/i, '')
    .replace(/\(.*?\)/g, '')
    .trim();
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
  const cleanTarget = stripOstAndParens(targetTitle);
  const parenMatch = targetTitle.match(/\(([^)]+)\)/);
  const parenTitle = parenMatch ? parenMatch[1].trim() : '';

  const cand = norm(candidateTitle);
  const targets = [norm(cleanTarget), parenTitle ? norm(parenTitle) : ''].filter(Boolean);
  if (!cand || targets.length === 0) return 0;

  let best = 0;
  for (const targ of targets) {
    if (cand === targ) return 10;
    if (cand.startsWith(targ) || targ.startsWith(cand)) best = Math.max(best, 7);
    else if (cand.includes(targ) || targ.includes(cand)) best = Math.max(best, 5);
  }
  return best;
}

async function resolveCoverFromSources(
  title: string,
  artist: string,
  album: string,
  category: string
): Promise<string | null> {
  const primaryArtist = artist.split('/')[0].trim();
  const cleanTitle = stripOstAndParens(title) || title.replace(/\(.*?\)/g, '').trim();
  const country = COUNTRY_BY_CATEGORY[category] || 'US';

  interface ScoredCover {
    url: string;
    score: number;
  }
  const candidates: ScoredCover[] = [];

  const aliases = artistAliases(artist);
  const searchArtist =
    aliases.find((a) => a !== artist && a.length < artist.length) || primaryArtist;

  // 1. Query iTunes Regional Store + US Store
  const itunesCountries = Array.from(new Set([country, 'US']));
  for (const c of itunesCountries) {
    try {
      const queries = Array.from(
        new Set([
          `${searchArtist} ${cleanTitle}`,
          `${primaryArtist} ${cleanTitle}`,
          artist.includes('Peterpan') ? `NOAH ${cleanTitle}` : '',
          artist.includes('Peterpan') ? `Peterpan ${cleanTitle}` : '',
        ].filter(Boolean))
      );

      for (const q of queries) {
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=${c}&media=music&entity=song&limit=8`;
        const res = await fetch(url);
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
          if (isBannedTitleOrAlbum(tName, cName)) continue;

          const aScore = scoreArtistMatch(aName, artist);
          const tScore = scoreTrackMatch(tName, title);
          if (aScore === 0 || tScore === 0) continue;

          let bonus = 0;
          if (norm(cName).includes(norm(album)) || norm(album).includes(norm(cName))) bonus += 4;
          if (tName.toLowerCase().includes('live') || tName.toLowerCase().includes('karaoke')) bonus -= 4;
          if (cName.toLowerCase().includes('hits') || cName.toLowerCase().includes('compilation')) bonus -= 1;

          candidates.push({
            url: item.artworkUrl100.replace('100x100bb', '600x600bb'),
            score: aScore + tScore + bonus,
          });
        }
      }
    } catch {
      // continue
    }
  }

  // 2. Query Deezer Track Search (1000x1000 official album art)
  try {
    const q = `${searchArtist} ${cleanTitle}`;
    const res = await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=8`);
    if (res.ok) {
      const json = (await res.json()) as {
        data?: Array<{
          title?: string;
          artist?: { name?: string };
          album?: { title?: string; cover_xl?: string; cover_big?: string };
        }>;
      };
      for (const item of json.data || []) {
        const cov = item.album?.cover_xl || item.album?.cover_big;
        if (!cov) continue;
        const tName = item.title || '';
        const aName = item.artist?.name || '';
        const cName = item.album?.title || '';
        if (isBannedTitleOrAlbum(tName, cName)) continue;

        const aScore = scoreArtistMatch(aName, artist);
        const tScore = scoreTrackMatch(tName, title);
        if (aScore === 0 || tScore === 0) continue;

        let bonus = 1; // crisp 1000x1000
        if (norm(cName).includes(norm(album)) || norm(album).includes(norm(cName))) bonus += 4;
        if (tName.toLowerCase().includes('live')) bonus -= 4;

        candidates.push({ url: cov, score: aScore + tScore + bonus });
      }
    }
  } catch {
    // continue
  }

  // 3. Fallback: YouTube video thumbnail for regional OST/TikTok tracks absent from US iTunes/Deezer
  if (candidates.length === 0) {
    try {
      const ytList = await searchYouTubeAudioCandidates(title, artist, '', 0);
      if (ytList.length > 0 && ytList[0].videoId) {
        return `https://i.ytimg.com/vi/${ytList[0].videoId}/hqdefault.jpg`;
      }
      // If DJ remix track has no cover, fall back to original track cover
      if (title.toLowerCase().startsWith('dj ')) {
        const baseTitle = title.replace(/^dj\s+/i, '').trim();
        const res = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(baseTitle)}&country=ID&media=music&entity=song&limit=1`
        );
        if (res.ok) {
          const data = (await res.json()) as { results?: Array<{ artworkUrl100?: string }> };
          const art = data.results?.[0]?.artworkUrl100;
          if (art) return art.replace('100x100bb', '600x600bb');
        }
      }
    } catch {
      // ignore
    }
    return null;
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].url;
}

async function fetchDeezerArtistPhoto(name: string): Promise<string | null> {
  // Deezer top result for "Bini" is a different unrelated artist; resolve BINI via YouTube/Wikipedia instead
  if (name.toLowerCase() === 'bini') return null;
  const aliases = artistAliases(name);
  for (const alias of aliases) {
    try {
      const res = await fetch(`https://api.deezer.com/search/artist?q=${encodeURIComponent(alias)}&limit=5`);
      if (res.ok) {
        const json = (await res.json()) as {
          data?: Array<{ name?: string; picture_xl?: string; picture_big?: string; nb_fan?: number }>;
        };
        const matches = (json.data || [])
          .filter((item) => item.picture_xl && !item.picture_xl.includes('/images/artist//'))
          .map((item) => ({
            url: item.picture_xl || item.picture_big || '',
            score: scoreArtistMatch(item.name || '', name),
            fans: item.nb_fan || 0,
          }))
          .filter((x) => x.score >= 6 && x.url)
          .sort((a, b) => b.score - a.score || b.fans - a.fans);

        if (matches.length > 0) {
          return matches[0].url;
        }
      }
    } catch {
      // continue
    }
  }
  return null;
}

async function fetchWikiArtistPhoto(wikiTitle: string, wikiLang: string): Promise<string | null> {
  if (!wikiTitle) return null;
  for (const lang of Array.from(new Set([wikiLang || 'en', 'en']))) {
    try {
      const res = await fetch(
        `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`,
        { headers: { 'User-Agent': 'BaysicMusic/1.0 (https://baysicmusic.web.app)' } }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          thumbnail?: { source?: string };
          originalimage?: { source?: string };
        };
        const pic = data.thumbnail?.source || data.originalimage?.source;
        if (pic) return pic;
      }
    } catch {
      // continue
    }
  }
  return null;
}

let ytScrapeActive = 0;
let lastYtScrapeAt = 0;
const ytScrapeWaiters: Array<() => void> = [];

async function withYtScrapeSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (ytScrapeActive >= 2) {
    await new Promise<void>((resolve) => ytScrapeWaiters.push(resolve));
  }
  ytScrapeActive++;
  try {
    const now = Date.now();
    const waitMs = Math.max(0, 150 - (now - lastYtScrapeAt));
    if (waitMs > 0) {
      await new Promise((r) => setTimeout(r, waitMs));
    }
    lastYtScrapeAt = Date.now();
    return await fn();
  } finally {
    ytScrapeActive--;
    const next = ytScrapeWaiters.shift();
    if (next) next();
  }
}

async function fetchYouTubeChannelAvatar(name: string): Promise<string | null> {
  const aliases = artistAliases(name);
  const ytQueries =
    name.toLowerCase() === 'bini' ? ['BINI Official', 'BINI PH'] : aliases;
  for (const qName of ytQueries) {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) {
        await new Promise((r) => setTimeout(r, 500 * attempt));
      }
      try {
        const html = await withYtScrapeSlot(async () => {
          const res = await fetch(
            `https://www.youtube.com/results?search_query=${encodeURIComponent(qName)}&sp=EgIQAg%253D%253D`,
            {
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
                'Accept-Language': 'en-US,en;q=0.9',
              },
            }
          );
          if (!res.ok) return null;
          return res.text();
        });
        if (!html) continue;
        const match = html.match(
          /(?:var ytInitialData|window\["ytInitialData"\])\s*=\s*(\{.*?\});<\/script>/
        );
        if (!match) continue;
        const data = JSON.parse(match[1]) as {
          contents?: {
            twoColumnSearchResultsRenderer?: {
              primaryContents?: {
                sectionListRenderer?: {
                  contents?: Array<{
                    itemSectionRenderer?: {
                      contents?: Array<{
                        channelRenderer?: {
                          title?: { simpleText?: string };
                          thumbnail?: { thumbnails?: Array<{ url?: string }> };
                          ownerBadges?: unknown[];
                        };
                      }>;
                    };
                  }>;
                };
              };
            };
          };
        };

        const sections =
          data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
            ?.contents || [];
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
            const hiResUrl = fullUrl.replace(
              /=s\d+-c-k-c0x00ffffff-no-rj.*/,
              '=s800-c-k-c0x00ffffff-no-rj'
            );
            const verifiedBonus =
              Array.isArray(ch.ownerBadges) && ch.ownerBadges.length > 0 ? 10 : 0;
            const exactQueryBonus = norm(chTitle) === norm(qName) ? 15 : 0;
            const noisyPenalty = /\b(topic|fan|clips|edits|reaction|lyrics)\b/i.test(chTitle)
              ? -6
              : 0;
            candidates.push({
              url: hiResUrl,
              score: aScore + verifiedBonus + exactQueryBonus + noisyPenalty,
            });
          }
        }
        if (candidates.length > 0) {
          candidates.sort((a, b) => b.score - a.score);
          return candidates[0].url;
        }
      } catch {
        // retry
      }
    }
  }
  return null;
}

async function fetchItunesArtistFallback(name: string, category: string): Promise<string | null> {
  const aliases = artistAliases(name);
  const country = COUNTRY_BY_CATEGORY[category] || 'ID';
  for (const c of Array.from(new Set([country, 'US']))) {
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(aliases[0])}&country=${c}&media=music&entity=song&limit=3`
      );
      if (res.ok) {
        const data = (await res.json()) as { results?: Array<{ artworkUrl100?: string }> };
        const art = data.results?.[0]?.artworkUrl100;
        if (art) return art.replace('100x100bb', '600x600bb');
      }
    } catch {
      // ignore
    }
  }
  return null;
}

async function resolveLatestArtistPhoto(
  name: string,
  wikiTitle: string,
  wikiLang: string,
  category: string,
  photoSource = ''
): Promise<string | null> {
  if (photoSource === 'wiki') {
    const wiki = await fetchWikiArtistPhoto(wikiTitle, wikiLang);
    if (wiki) return wiki;
    const yt = await fetchYouTubeChannelAvatar(name);
    if (yt) return yt;
    const dz = await fetchDeezerArtistPhoto(name);
    if (dz) return dz;
    return fetchItunesArtistFallback(name, category);
  }

  if (photoSource === 'youtube') {
    const yt = await fetchYouTubeChannelAvatar(name);
    if (yt) return yt;
    const dz = await fetchDeezerArtistPhoto(name);
    if (dz) return dz;
    const wiki = await fetchWikiArtistPhoto(wikiTitle, wikiLang);
    if (wiki) return wiki;
    return fetchItunesArtistFallback(name, category);
  }

  // Default: Deezer -> YouTube Official Channel -> Wikipedia -> iTunes
  const dz = await fetchDeezerArtistPhoto(name);
  if (dz) return dz;
  const yt = await fetchYouTubeChannelAvatar(name);
  if (yt) return yt;
  const wiki = await fetchWikiArtistPhoto(wikiTitle, wikiLang);
  if (wiki) return wiki;
  return fetchItunesArtistFallback(name, category);
}

function parseDurationText(txt: string): number {
  const parts = txt.split(':').map((n) => Number(n.trim()));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

async function isYouTubeEmbeddable(videoId: string): Promise<boolean> {
  try {
    const oe = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`
    );
    if (!oe.ok) return false;
    const emb = await fetch(`https://www.youtube.com/embed/${videoId}`);
    if (!emb.ok) return false;
    const html = await emb.text();
    if (
      html.includes('UNPLAYABLE') ||
      html.includes('Video unavailable') ||
      html.includes('embedding disabled')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function searchYouTubeAudioCandidates(
  title: string,
  artist: string,
  feat: string,
  expectedDuration = 0
): Promise<YouTubeCandidate[]> {
  const aliases = artistAliases(artist);
  const primaryArtist = artist.split('/')[0].trim();
  const stageArtist =
    aliases.find((a) => a !== primaryArtist && a.length >= 3 && a.length < primaryArtist.length) ||
    primaryArtist;
  const cleanTitle = title.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  const isDjTrack = title.toLowerCase().startsWith('dj ');
  const isOstTrack = title.toLowerCase().includes('ost.');
  const featClean = feat ? feat.replace(/feat\.|with/gi, '').trim() : '';

  interface RankedVideo extends YouTubeCandidate {
    score: number;
    isStudioMaster: boolean;
  }

  const parseSearchPage = async (queryText: string): Promise<RankedVideo[]> => {
    try {
      const res = await fetch(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(queryText)}`,
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'Accept-Language': 'en-US,en;q=0.9',
          },
          signal: AbortSignal.timeout(7000),
        }
      );
      if (!res.ok) return [];
      const html = await res.text();
      const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
      if (!match) return [];

      const data = JSON.parse(match[1]) as {
        contents?: {
          twoColumnSearchResultsRenderer?: {
            primaryContents?: {
              sectionListRenderer?: {
                contents?: Array<{
                  itemSectionRenderer?: {
                    contents?: Array<{
                      videoRenderer?: {
                        videoId?: string;
                        title?: { runs?: Array<{ text?: string }> };
                        ownerText?: { runs?: Array<{ text?: string }> };
                        lengthText?: { simpleText?: string };
                      };
                    }>;
                  };
                }>;
              };
            };
          };
        };
      };

      const sections =
        data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents ||
        [];

      const list: RankedVideo[] = [];
      for (const sec of sections) {
        const items = sec?.itemSectionRenderer?.contents || [];
        for (const item of items) {
          const vr = item.videoRenderer;
          if (!vr?.videoId) continue;
          const vTitle = vr.title?.runs?.map((r) => r.text || '').join('') || '';
          const vChan = vr.ownerText?.runs?.map((r) => r.text || '').join('') || '';
          const vLen = parseDurationText(vr.lengthText?.simpleText || '');

          // Skip shorts/teasers (< 60s) or full-album compilations (> 600s)
          if (vLen > 0 && (vLen < 60 || vLen > 600)) continue;

          const lower = vTitle.toLowerCase();
          const chanLower = vChan.toLowerCase();
          if (isConcertOrNonStudio(vTitle, vChan, title)) {
            continue;
          }

          let score = 0;
          const nTitle = norm(vTitle);
          const nTargetTitle = norm(stripOstAndParens(title) || cleanTitle);
          const parenMatch = title.match(/\(([^)]+)\)/);
          const parenRaw = parenMatch ? parenMatch[1].trim() : '';
          const nParen = parenRaw ? norm(parenRaw) : '';
          const nArtist = norm(stageArtist);

          const hasTitleMatch =
            matchesTrackBoundary(vTitle, title) ||
            (nTargetTitle.length >= 4 && nTitle.includes(nTargetTitle)) ||
            (nParen.length >= 2 && nTitle.includes(nParen)) ||
            scoreTrackMatch(vTitle, title) >= 7;
          if (!hasTitleMatch) continue;

          const hasArtistMatch =
            (nArtist.length >= 2 && nTitle.includes(nArtist)) ||
            scoreArtistMatch(vTitle, artist) > 0 ||
            scoreArtistMatch(vChan, artist) > 0 ||
            (featClean
              ? scoreArtistMatch(vTitle, featClean) > 0 || scoreArtistMatch(vChan, featClean) > 0
              : false);
          if (!hasArtistMatch) continue;

          if (nTargetTitle && nTitle.includes(nTargetTitle)) score += 8;
          if (nParen && nTitle.includes(nParen)) score += 7;
          if (scoreTrackMatch(vTitle, title) >= 7) score += 6;
          score += 6;

          const isTopic = chanLower.includes('- topic');
          const isOfficialArtistChannel =
            isTopic ||
            scoreArtistMatch(vChan, artist) >= 6 ||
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
            lower.includes('official lyric') ||
            lower.includes('lyric video') ||
            lower.includes('lyrics');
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

          // Strongly prioritize studio album uploads (- Topic & official artist/label channels) so vocals align 1:1 with LRC timestamps
          if (isTopic) score += 26;
          if (isOfficialArtistChannel && !isTopic) score += 16;
          if (isOfficialLabel && !isOfficialArtistChannel) score += 12;
          if (isOfficialAudio) score += 16;
          if (isLyricVideo) score += 12;
          if (isMusicVideo) score -= 18;
          if (/\b(ao\s*vivo|dvd)\b/i.test(lower)) score -= 24;

          // Tight duration alignment against studio track length
          if (expectedDuration > 30 && vLen > 30) {
            const diff = Math.abs(vLen - expectedDuration);
            if (diff <= 1.5) score += 16;
            else if (diff <= 3) score += 11;
            else if (diff <= 6) score += 5;
            else if (diff <= 12) score -= 4;
            else score -= 16;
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
  const primaryQuery = `${stageArtist} ${featClean} ${cleanTitle} ${primarySuffix}`.replace(/\s+/g, ' ').trim();
  const rawMap = new Map<string, RankedVideo>();

  const firstPass = await parseSearchPage(primaryQuery);
  for (const item of firstPass) {
    const prev = rawMap.get(item.videoId);
    if (!prev || item.score > prev.score) rawMap.set(item.videoId, item);
  }

  const bestSoFar = Array.from(rawMap.values()).sort((a, b) => b.score - a.score)[0];
  const needsTopicPass =
    !isDjTrack &&
    (!bestSoFar ||
      !bestSoFar.isStudioMaster ||
      (expectedDuration > 30 &&
        bestSoFar.durationSeconds > 30 &&
        Math.abs(bestSoFar.durationSeconds - expectedDuration) > 4));

  if (needsTopicPass) {
    const topicQuery = `${stageArtist} ${cleanTitle} topic`.replace(/\s+/g, ' ').trim();
    const secondPass = await parseSearchPage(topicQuery);
    for (const item of secondPass) {
      const prev = rawMap.get(item.videoId);
      if (!prev || item.score > prev.score) rawMap.set(item.videoId, item);
    }

    const parenNative = title.match(/\(([^)]+)\)/)?.[1]?.trim() || '';
    if (parenNative && /[^\x00-\x7F]/.test(parenNative)) {
      const nativeQuery = `${stageArtist} ${parenNative}`.replace(/\s+/g, ' ').trim();
      const thirdPass = await parseSearchPage(nativeQuery);
      for (const item of thirdPass) {
        const prev = rawMap.get(item.videoId);
        if (!prev || item.score > prev.score) rawMap.set(item.videoId, item);
      }
    }
  }

  const sorted = Array.from(rawMap.values()).sort((a, b) => b.score - a.score);
  const top = sorted.slice(0, 6);

  const verified: YouTubeCandidate[] = [];
  for (const cand of top) {
    const ok = await isYouTubeEmbeddable(cand.videoId);
    if (ok) {
      verified.push({
        videoId: cand.videoId,
        title: cand.title,
        channel: cand.channel,
        durationSeconds: cand.durationSeconds,
      });
      if (verified.length >= 3) break;
    }
  }

  return verified.length > 0
    ? verified
    : top.slice(0, 3).map((c) => ({
        videoId: c.videoId,
        title: c.title,
        channel: c.channel,
        durationSeconds: c.durationSeconds,
      }));
}

function isLrcCreditOrHeaderLine(text: string, time: number): boolean {
  const t = text.trim();
  if (!t) return true;
  if (
    /^(lyrics|lyricist|composed|composer|arranged|arranger|produced|producer|written|music|vocal|vocals|mixed|mastered|recording|published|copyright|词|曲|作词|作曲|编曲|制作人|演唱|歌手|和声|混音|母带|监制|出品|录音|发行)\s*(by)?\s*[:：]/i.test(
      t
    )
  ) {
    return true;
  }
  if (time <= 10 && /[:：]/.test(t) && t.length < 70) {
    return true;
  }
  if (time <= 5 && /\s-\s/.test(t) && t.length < 180) {
    return true;
  }
  return false;
}

function parseLrcLyrics(lrc: string): Array<{ time: number; text: string }> {
  const lines = lrc.split(/\r?\n/);
  const parsed: Array<{ time: number; text: string }> = [];
  const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const rawLine of lines) {
    const matches = Array.from(rawLine.matchAll(timeRegex));
    if (matches.length === 0) continue;
    const text = rawLine.replace(timeRegex, '').trim();
    if (!text) continue;

    for (const m of matches) {
      const min = Number(m[1]);
      const sec = Number(m[2]);
      const fracRaw = m[3] || '0';
      const frac = Number(fracRaw) / Math.pow(10, fracRaw.length);
      const time = Math.round((min * 60 + sec + frac) * 100) / 100;
      if (isLrcCreditOrHeaderLine(text, time)) continue;
      parsed.push({ time, text });
    }
  }

  parsed.sort((a, b) => a.time - b.time);
  if (parsed.length > 0 && parsed[0].time > 2.5) {
    parsed.unshift({ time: 0, text: '♪ Intro Musik ♪' });
  }
  return parsed;
}

async function resolveSyncedLyricsFromKugou(
  title: string,
  artist: string,
  targetDuration: number
): Promise<Array<{ time: number; text: string }>> {
  const cleanTitle = stripOstAndParens(title) || title.replace(/\(.*?\)/g, '').trim();
  const parenMatch = title.match(/\(([^)]+)\)/);
  const titleQueries = Array.from(
    new Set([cleanTitle, parenMatch ? parenMatch[1].trim() : ''].filter(Boolean))
  );
  const aliases = artistAliases(artist);
  const primaryArtist = aliases[0] || artist.split('/')[0].trim();

  interface KugouSongItem {
    songname?: string;
    singername?: string;
    duration?: number;
    hash?: string;
  }

  const matchedSongs: Array<{ song: KugouSongItem; score: number }> = [];

  for (const tQuery of titleQueries) {
    for (const aName of [primaryArtist, ...aliases.slice(1, 3)]) {
      try {
        const kw = `${aName} ${tQuery}`.trim();
        const searchRes = await fetch(
          `https://mobileservice.kugou.com/api/v3/search/song?format=json&keyword=${encodeURIComponent(
            kw
          )}&page=1&pagesize=6`,
          { signal: AbortSignal.timeout(5500) }
        );
        if (!searchRes.ok) continue;
        const json = (await searchRes.json()) as { data?: { info?: KugouSongItem[] } };
        const items = json.data?.info || [];
        for (const item of items) {
          if (!item.hash || !item.songname || !item.singername) continue;
          const tScore = scoreTrackMatch(item.songname, title);
          const aScore = scoreArtistMatch(item.singername, artist);
          if (tScore === 0 || aScore === 0) continue;

          let durScore = 0;
          if (targetDuration > 45 && typeof item.duration === 'number' && item.duration > 45) {
            const diff = Math.abs(item.duration - targetDuration);
            if (diff > 22) continue;
            if (diff <= 1.5) durScore = 25;
            else if (diff <= 4) durScore = 15;
            else if (diff <= 10) durScore = 4;
            else durScore = -10;
          }
          matchedSongs.push({ song: item, score: tScore + aScore + durScore });
        }
        if (matchedSongs.some((m) => m.score >= 30)) break;
      } catch {
        // continue
      }
    }
    if (matchedSongs.some((m) => m.score >= 30)) break;
  }

  if (matchedSongs.length === 0) return [];
  matchedSongs.sort((a, b) => b.score - a.score);

  for (const { song } of matchedSongs.slice(0, 2)) {
    try {
      const durMs = (song.duration || targetDuration || 200) * 1000;
      const krcRes = await fetch(
        `https://krcs.kugou.com/search?ver=1&man=yes&client=mobi&keyword=&duration=${durMs}&hash=${encodeURIComponent(
          song.hash || ''
        )}`,
        { signal: AbortSignal.timeout(5500) }
      );
      if (!krcRes.ok) continue;
      const krcJson = (await krcRes.json()) as {
        candidates?: Array<{ id?: string; accesskey?: string; score?: number }>;
      };
      const candidates = (krcJson.candidates || []).sort((a, b) => (b.score || 0) - (a.score || 0));
      for (const cand of candidates.slice(0, 2)) {
        if (!cand.id || !cand.accesskey) continue;
        const dlRes = await fetch(
          `https://lyrics.kugou.com/download?ver=1&client=pc&id=${encodeURIComponent(
            cand.id
          )}&accesskey=${encodeURIComponent(cand.accesskey)}&fmt=lrc&charset=utf8`,
          { signal: AbortSignal.timeout(5500) }
        );
        if (!dlRes.ok) continue;
        const dlJson = (await dlRes.json()) as { content?: string };
        if (!dlJson.content) continue;
        const lrcText = Buffer.from(dlJson.content, 'base64').toString('utf8');
        const parsed = parseLrcLyrics(lrcText);
        if (parsed.length >= 8) {
          return parsed;
        }
      }
    } catch {
      // continue
    }
  }

  return [];
}

function distributePlainLyrics(plain: string, targetDuration: number): Array<{ time: number; text: string }> {
  const rawLines = plain
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^\[.*\]$/.test(l));
  if (rawLines.length === 0) return [];
  const dur = targetDuration > 30 ? targetDuration : Math.max(120, rawLines.length * 4);
  const intro = Math.min(12, Math.max(4, Math.round(dur * 0.065)));
  const outro = Math.min(10, Math.max(4, Math.round(dur * 0.055)));
  const span = Math.max(rawLines.length * 1.6, dur - intro - outro);
  const step = span / rawLines.length;
  const result: Array<{ time: number; text: string }> = [{ time: 0, text: '♪ Intro Musik ♪' }];
  rawLines.forEach((text, idx) => {
    result.push({
      time: Math.round((intro + idx * step) * 100) / 100,
      text,
    });
  });
  return result;
}

async function resolveSyncedLyricsFromLrclib(
  title: string,
  artist: string,
  targetDuration: number
): Promise<Array<{ time: number; text: string }>> {
  const cleanTitle = stripOstAndParens(title) || title.replace(/\(.*?\)/g, '').trim();
  const parenMatch = title.match(/\(([^)]+)\)/);
  const titleQueries = Array.from(
    new Set([cleanTitle, parenMatch ? parenMatch[1].trim() : ''].filter(Boolean))
  );

  const aliases = artistAliases(artist);
  const searchArtists = Array.from(
    new Set([
      ...aliases,
      artist.split('/')[0].trim(),
    ].filter(Boolean))
  );

  interface LrcRecord {
    trackName?: string;
    artistName?: string;
    duration?: number;
    syncedLyrics?: string;
    plainLyrics?: string;
  }

  const syncedMatches: Array<{ record: LrcRecord; score: number; durDiff: number }> = [];
  const plainMatches: Array<{ record: LrcRecord; score: number }> = [];
  const wantsSpecialVersion = /(live|acoustic|remix|sped up|slowed|instrumental)/i.test(title);

  const scoreAndCollect = (list: LrcRecord[]) => {
    for (const rec of list) {
      if (!rec.syncedLyrics && !rec.plainLyrics) continue;
      if (typeof rec.duration === 'number' && rec.duration < 45) continue;

      const tScore = scoreTrackMatch(rec.trackName || '', title);
      const aScore = scoreArtistMatch(rec.artistName || '', artist);
      if (tScore === 0 || aScore === 0) continue;

      let versionPenalty = 0;
      const recNameLower = (rec.trackName || '').toLowerCase();
      if (
        !wantsSpecialVersion &&
        /(live|acoustic|remix|sped up|slowed|instrumental|karaoke)/i.test(recNameLower)
      ) {
        versionPenalty = -22;
      }

      let durScore = 0;
      let durDiff = 99;
      if (targetDuration > 45 && typeof rec.duration === 'number' && rec.duration > 45) {
        durDiff = Math.abs(rec.duration - targetDuration);
        if (durDiff > 30) continue;
        if (durDiff <= 1.5) durScore = 30;
        else if (durDiff <= 3) durScore = 22;
        else if (durDiff <= 6) durScore = 10;
        else if (durDiff <= 12) durScore = -6;
        else durScore = -16;
      }

      const totalScore = tScore + aScore + durScore + versionPenalty;
      if (rec.syncedLyrics) {
        syncedMatches.push({ record: rec, score: totalScore, durDiff });
      } else if (rec.plainLyrics) {
        plainMatches.push({ record: rec, score: totalScore });
      }
    }
  };

  const hasExactDurMatch = () =>
    syncedMatches.some((m) => m.score >= 32 && m.durDiff <= 2.5);

  for (const tQuery of titleQueries) {
    for (const aName of searchArtists) {
      try {
        const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(tQuery)}&artist_name=${encodeURIComponent(aName)}`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'BaysicMusic/1.0 (https://baysicmusic.web.app)' },
          signal: AbortSignal.timeout(6000),
        });
        if (res.ok) {
          const list = (await res.json()) as LrcRecord[];
          if (Array.isArray(list)) scoreAndCollect(list);
        }
        if (hasExactDurMatch()) break;
      } catch {
        // continue
      }
    }
    if (hasExactDurMatch()) break;
  }

  // Fallback query using free-text ?q= search on LRCLIB (catches hyphen/punctuation differences or tighter duration edits)
  if (!hasExactDurMatch()) {
    for (const tQuery of titleQueries) {
      for (const aName of searchArtists.slice(0, 2)) {
        try {
          const url = `https://lrclib.net/api/search?q=${encodeURIComponent(`${tQuery} ${aName}`)}`;
          const res = await fetch(url, {
            headers: { 'User-Agent': 'BaysicMusic/1.0 (https://baysicmusic.web.app)' },
            signal: AbortSignal.timeout(6000),
          });
          if (res.ok) {
            const list = (await res.json()) as LrcRecord[];
            if (Array.isArray(list)) scoreAndCollect(list);
          }
          if (hasExactDurMatch()) break;
        } catch {
          // continue
        }
      }
      if (hasExactDurMatch()) break;
    }
  }

  if (syncedMatches.length > 0) {
    syncedMatches.sort((a, b) => b.score - a.score);
    const bestLrc = syncedMatches[0].record.syncedLyrics;
    if (bestLrc) return parseLrcLyrics(bestLrc);
  }

  // Try Kugou exact millisecond-synced LRC before falling back to unsynced plain lyrics
  const kugouSynced = await resolveSyncedLyricsFromKugou(title, artist, targetDuration);
  if (kugouSynced.length > 0) {
    return kugouSynced;
  }

  if (plainMatches.length > 0) {
    plainMatches.sort((a, b) => b.score - a.score);
    const bestPlain = plainMatches[0].record.plainLyrics;
    if (bestPlain) return distributePlainLyrics(bestPlain, targetDuration);
  }

  // Secondary fallback: api.lyrics.ovh for international plain lyrics
  for (const aName of searchArtists.slice(0, 2)) {
    try {
      const ovhRes = await fetch(
        `https://api.lyrics.ovh/v1/${encodeURIComponent(aName)}/${encodeURIComponent(cleanTitle)}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (ovhRes.ok) {
        const data = (await ovhRes.json()) as { lyrics?: string };
        if (data.lyrics && data.lyrics.trim().length > 40) {
          return distributePlainLyrics(data.lyrics, targetDuration);
        }
      }
    } catch {
      // continue
    }
  }

  return [];
}

type RichLyricLine = {
  time: number;
  text: string;
  easy?: string;
  translation?: string;
};

const SOURCE_LANG_BY_CATEGORY: Record<string, string> = {
  JEPANG: 'ja',
  KOREA: 'ko',
  THAILAND: 'th',
  CHINA: 'zh-CN',
  PORTUGIS: 'pt',
  INGGRIS: 'en',
  FILIPHINA: 'tl',
};

const CATEGORIES_NEED_EASY = new Set(['JEPANG', 'KOREA', 'THAILAND', 'CHINA', 'PORTUGIS']);
const CATEGORIES_NEED_TRANSLATION = new Set([
  'JEPANG',
  'KOREA',
  'THAILAND',
  'CHINA',
  'PORTUGIS',
  'INGGRIS',
  'FILIPHINA',
]);

function isMusicalMarker(text: string): boolean {
  return text.startsWith('♪') || text.endsWith('♪');
}

function cleanThaiRomanization(raw: string): string {
  // Clean ISO-11940 Thai romanization returned by Google Translate into readable singable Latin syllables
  let s = raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ṭh/gi, 'th')
    .replace(/ṭ/gi, 't')
    .replace(/ĥ/gi, 'h')
    .replace(/ẁ/gi, 'w')
    .replace(/æ/gi, 'ae')
    .replace(/([bcdfghjklmnpqrstvwxyz])x(?=[bcdfghjklmnpqrstvwxyz\s,.;!?]|$)/gi, '$1o')
    .replace(/x/gi, 'o')
    .replace(/c(?=[aeiou])/gi, 'ch')
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}

function portugueseToEasyPhonetic(line: string): string {
  // Singable Indonesian-friendly phonetic guide for Brazilian/Portuguese lyrics
  return line
    .replace(/ções\b/gi, 'soins')
    .replace(/ção\b/gi, 'saung')
    .replace(/lh/gi, 'ly')
    .replace(/nh/gi, 'ny')
    .replace(/ch/gi, 'sy')
    .replace(/qu([ei])/gi, 'k$1')
    .replace(/gu([ei])/gi, 'g$1')
    .replace(/\b(de|te)\b/gi, (m) => (m.toLowerCase() === 'de' ? 'ji' : 'ci'))
    .replace(/eu\b/gi, 'ew')
    .replace(/ou\b/gi, 'ow')
    .replace(/eixa/gi, 'eysya')
    .replace(/ixa/gi, 'isya')
    .replace(/c([ei])/gi, 's$1')
    .replace(/ç/gi, 's')
    .replace(/ã/gi, 'a')
    .replace(/õ/gi, 'o')
    .replace(/ê|é/gi, 'e')
    .replace(/á|à|â/gi, 'a')
    .replace(/ó|ô/gi, 'o')
    .replace(/ú/gi, 'u')
    .replace(/í/gi, 'i')
    .replace(/\bvocê\b/gi, 'vo-se')
    .replace(/\bvoce\b/gi, 'vo-se')
    .replace(/\s+/g, ' ')
    .trim();
}

const K_INITIAL = [
  'g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h',
];
const K_MEDIAL = [
  'a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i',
];
const K_FINAL = [
  '', 'k', 'k', 'ks', 'n', 'nj', 'nh', 't', 'l', 'lk', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'p', 'ps', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 'h',
];

function koreanToEasyRomanization(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const sIndex = code - 0xac00;
      const l = Math.floor(sIndex / (21 * 28));
      const v = Math.floor((sIndex % (21 * 28)) / 28);
      const t = sIndex % 28;
      const syl = K_INITIAL[l] + K_MEDIAL[v] + K_FINAL[t];
      out += syl;
      // Add subtle hyphen/space separation only between Korean syllable runs when helpful
      const nextCode = i + 1 < text.length ? text.charCodeAt(i + 1) : 0;
      if (nextCode >= 0xac00 && nextCode <= 0xd7a3 && t === 0 && (K_INITIAL[Math.floor((nextCode - 0xac00) / (21 * 28))] === '')) {
        out += '-';
      }
    } else {
      out += text[i];
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

const KANA_MAP: Record<string, string> = {
  きゃ:'kya',きゅ:'kyu',きょ:'kyo',しゃ:'sha',しゅ:'shu',しょ:'sho',ちゃ:'cha',ちゅ:'chu',ちょ:'cho',
  にゃ:'nya',にゅ:'nyu',にょ:'nyo',ひゃ:'hya',ひゅ:'hyu',ひょ:'hyo',みゃ:'mya',みゅ:'myu',みょ:'myo',
  りゃ:'rya',りゅ:'ryu',りょ:'ryo',ぎゃ:'gya',ぎゅ:'gyu',ぎょ:'gyo',じゃ:'ja',じゅ:'ju',じょ:'jo',
  びゃ:'bya',びゅ:'byu',びょ:'byo',ぴゃ:'pya',ぴゅ:'pyu',ぴょ:'pyo',
  あ:'a',い:'i',う:'u',え:'e',お:'o',か:'ka',き:'ki',く:'ku',け:'ke',こ:'ko',
  さ:'sa',し:'shi',す:'su',せ:'se',そ:'so',た:'ta',ち:'chi',つ:'tsu',て:'te',と:'to',
  な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',は:'ha',ひ:'hi',ふ:'fu',へ:'he',ほ:'ho',
  ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',や:'ya',ゆ:'yu',よ:'yo',
  ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',わ:'wa',を:'o',ん:'n',
  が:'ga',ぎ:'gi',ぐ:'gu',げ:'ge',ご:'go',ざ:'za',じ:'ji',ず:'zu',ぜ:'ze',ぞ:'zo',
  だ:'da',ぢ:'ji',づ:'zu',で:'de',ど:'do',ば:'ba',び:'bi',ぶ:'bu',べ:'be',ぼ:'bo',
  ぱ:'pa',ぴ:'pi',ぷ:'pu',ぺ:'pe',ぽ:'po',ぁ:'a',ぃ:'i',ぅ:'u',ぇ:'e',ぉ:'o',ゃ:'ya',ゅ:'yu',ょ:'yo',
};

function kanaToRomaji(text: string): string {
  // Normalize katakana to hiragana first
  let hira = '';
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 0x30a1 && code <= 0x30f6) {
      hira += String.fromCharCode(code - 0x60);
    } else {
      hira += ch;
    }
  }
  let out = '';
  for (let i = 0; i < hira.length; i++) {
    const ch = hira[i];
    if (ch === 'っ') {
      const nextTwo = hira.slice(i + 1, i + 3);
      const nextOne = hira[i + 1] || '';
      const rom = KANA_MAP[nextTwo] || KANA_MAP[nextOne] || '';
      if (rom) out += rom[0];
      continue;
    }
    if (ch === 'ー') {
      const prev = out[out.length - 1];
      if (prev && 'aeiou'.includes(prev)) out += prev;
      continue;
    }
    const two = hira.slice(i, i + 2);
    if (KANA_MAP[two]) {
      out += KANA_MAP[two];
      i++;
    } else if (KANA_MAP[ch]) {
      out += KANA_MAP[ch];
    } else {
      out += ch;
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

async function fetchMyMemoryTransBatch(
  texts: string[],
  sourceLang: string
): Promise<string[]> {
  if (texts.length === 0) return [];
  const src = sourceLang === 'tl' ? 'tl' : sourceLang;
  const results = new Array<string>(texts.length).fill('');
  // Try grouped multiline batches of 6 lines first (fast & keeps line order)
  const SUB_BATCH = 6;
  for (let s = 0; s < texts.length; s += SUB_BATCH) {
    const sub = texts.slice(s, s + SUB_BATCH);
    try {
      const joined = sub.join('\n');
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(joined)}&langpair=${encodeURIComponent(`${src}|id`)}&de=arodani26@gmail.com`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const j = (await res.json()) as { responseData?: { translatedText?: string } };
        const translated = j.responseData?.translatedText || '';
        const parts = translated.split('\n').map((x) => x.trim());
        if (parts.length === sub.length && parts.every((p) => p.length > 0)) {
          parts.forEach((p, idx) => {
            results[s + idx] = p;
          });
          continue;
        }
      }
    } catch {
      // fall through to per-line below
    }

    // Per-line fallback with concurrency 4 for this sub-batch
    await Promise.all(
      sub.map(async (line, idx) => {
        try {
          const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(line)}&langpair=${encodeURIComponent(`${src}|id`)}&de=arodani26@gmail.com`;
          const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
          if (!res.ok) return;
          const j = (await res.json()) as { responseData?: { translatedText?: string } };
          if (j.responseData?.translatedText) {
            results[s + idx] = j.responseData.translatedText.trim();
          }
        } catch {
          // ignore
        }
      })
    );
  }
  return results;
}

async function fetchGoogleTransBatch(
  texts: string[],
  sourceLang: string
): Promise<string[]> {
  if (texts.length === 0) return [];
  try {
    const joined = texts.join('\n');
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sourceLang
    )}&tl=id&dt=t&q=${encodeURIComponent(joined)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const data = (await res.json()) as [Array<[string?, string?]>, ...unknown[]];
      let combined = '';
      for (const seg of data[0] || []) {
        if (seg?.[0]) combined += seg[0];
      }
      const split = combined.split('\n').map((s) => s.trim());
      if (split.length === texts.length) {
        return split;
      }
    }
  } catch {
    // fallback below
  }

  // Fallback directly to MyMemory when Google Translate rate-limits or rejects
  return fetchMyMemoryTransBatch(texts, sourceLang);
}

async function fetchGoogleRomanizationBatch(
  texts: string[],
  sourceLang: string
): Promise<string[]> {
  if (texts.length === 0) return [];
  try {
    const joined = texts.join(' || ');
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sourceLang
    )}&tl=id&dt=rm&q=${encodeURIComponent(joined)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const data = (await res.json()) as [Array<[unknown?, unknown?, unknown?, string?]>, ...unknown[]];
      const rmFull = (data[0] || [])
        .map((s) => (typeof s?.[3] === 'string' ? s[3] : ''))
        .filter(Boolean)
        .join(' ');
      const split = rmFull.split(/\s*\|\s*\|\s*/).map((s) => s.trim());
      if (split.length === texts.length) {
        return split;
      }
    }
  } catch {
    // fallback below
  }

  // Deterministic offline romanization fallback for Korean & Japanese Kana
  return texts.map((txt) => {
    if (sourceLang === 'ko') return koreanToEasyRomanization(txt);
    if (sourceLang === 'ja') {
      const rom = kanaToRomaji(txt);
      // Only return offline Kana romaji if no raw Kanji dominates untouched, otherwise keep partial romaji if meaningful
      return /[a-z]/i.test(rom) ? rom : '';
    }
    return '';
  });
}

async function enrichLyricsWithEasyAndTranslation(
  lines: RichLyricLine[],
  category: string
): Promise<RichLyricLine[]> {
  const cat = category.toUpperCase();
  if (cat === 'INDONESIA' || lines.length === 0) return lines;

  const needEasy = CATEGORIES_NEED_EASY.has(cat);
  const needTrans = CATEGORIES_NEED_TRANSLATION.has(cat);
  if (!needEasy && !needTrans) return lines;

  const sourceLang = SOURCE_LANG_BY_CATEGORY[cat] || 'en';
  const indices: number[] = [];
  const textsToTranslate: string[] = [];

  lines.forEach((line, i) => {
    const trimmed = line.text.trim();
    if (!trimmed || isMusicalMarker(trimmed)) return;
    indices.push(i);
    textsToTranslate.push(trimmed);
  });

  if (textsToTranslate.length === 0) return lines;

  const cloned = lines.map((l) => ({ ...l }));

  // Chunk translation & romanization in batches of 12 lines
  const CHUNK = 12;
  for (let start = 0; start < textsToTranslate.length; start += CHUNK) {
    const batchTexts = textsToTranslate.slice(start, start + CHUNK);
    const batchIndices = indices.slice(start, start + CHUNK);

    const isNonLatinSource =
      sourceLang === 'ja' || sourceLang === 'ko' || sourceLang === 'th' || sourceLang === 'zh-CN';

    const [translations, romanizations] = await Promise.all([
      needTrans ? fetchGoogleTransBatch(batchTexts, sourceLang) : Promise.resolve([]),
      needEasy && isNonLatinSource
        ? fetchGoogleRomanizationBatch(batchTexts, sourceLang)
        : Promise.resolve([]),
    ]);

    batchIndices.forEach((lineIdx, j) => {
      const orig = batchTexts[j];
      if (needTrans && !cloned[lineIdx].translation) {
        const tr = translations[j];
        if (tr) {
          cloned[lineIdx].translation = tr;
        }
      }
      if (needEasy && !cloned[lineIdx].easy) {
        if (cat === 'PORTUGIS') {
          const ptEasy = portugueseToEasyPhonetic(orig);
          if (ptEasy) cloned[lineIdx].easy = ptEasy;
        } else if (isNonLatinSource) {
          let rm = romanizations[j] || '';
          if (!rm && cat === 'KOREA') rm = koreanToEasyRomanization(orig);
          if (cat === 'THAILAND' && rm) {
            rm = cleanThaiRomanization(rm);
          }
          // Skip Easy Lirik on pure-English lines inside JEPANG/KOREA/THAILAND/CHINA tracks
          const hasNonAscii = /[^\x00-\x7F]/.test(orig);
          if (rm && hasNonAscii && norm(rm) !== norm(orig)) {
            cloned[lineIdx].easy = rm;
          }
        }
      }
    });
  }

  return cloned;
}

// API Routes
app.use(express.json({ limit: '1mb' }));

app.get('/api/media/cover', async (req, res) => {
  const title = String(req.query.title || '');
  const artist = String(req.query.artist || '');
  const album = String(req.query.album || '');
  const category = String(req.query.category || 'US');

  if (!title || !artist) {
    res.status(400).json({ url: null });
    return;
  }

  const key = `${artist}::${title}::${album}`;
  if (coverCache.has(key)) {
    res.json({ url: coverCache.get(key) });
    return;
  }

  const url = await resolveCoverFromSources(title, artist, album, category);
  coverCache.set(key, url);
  res.json({ url });
});

app.get('/api/media/artist', async (req, res) => {
  const name = String(req.query.name || '');
  const wikiTitle = String(req.query.wikiTitle || '');
  const wikiLang = String(req.query.wikiLang || 'en');
  const category = String(req.query.category || 'US');
  const photoSource = String(req.query.photoSource || '');

  if (!name) {
    res.status(400).json({ url: null });
    return;
  }

  const cacheKey = `${name}::${photoSource || 'default'}`;
  if (artistCache.has(cacheKey)) {
    res.json({ url: artistCache.get(cacheKey) });
    return;
  }

  const url = await resolveLatestArtistPhoto(name, wikiTitle, wikiLang, category, photoSource);
  artistCache.set(cacheKey, url);
  res.json({ url });
});

app.get('/api/media/youtube', async (req, res) => {
  const title = String(req.query.title || '');
  const artist = String(req.query.artist || '');
  const feat = String(req.query.feat || '');
  const duration = Number(req.query.duration || 0);

  if (!title || !artist) {
    res.status(400).json({ candidates: [] });
    return;
  }

  const key = `${artist}::${title}::${feat}::${duration}`;
  if (youtubeCache.has(key)) {
    res.json({ candidates: youtubeCache.get(key) });
    return;
  }

  try {
    const candidates = await searchYouTubeAudioCandidates(title, artist, feat, duration);
    if (candidates.length > 0) {
      youtubeCache.set(key, candidates);
    }
    res.json({ candidates });
  } catch {
    res.json({ candidates: [] });
  }
});

app.get('/api/media/lyrics', async (req, res) => {
  const title = String(req.query.title || '');
  const artist = String(req.query.artist || '');
  const category = String(req.query.category || 'INDONESIA').toUpperCase();
  const duration = Number(req.query.duration || 0);

  if (!title || !artist) {
    res.status(400).json({ lyrics: [] });
    return;
  }

  const bucketDur = Math.round(duration / 3) * 3;
  const key = `${artist}::${title}::${category}::${bucketDur}`;
  if (lyricsCache.has(key)) {
    res.json({ lyrics: lyricsCache.get(key) });
    return;
  }

  try {
    const rawLyrics = await resolveSyncedLyricsFromLrclib(title, artist, duration);
    if (rawLyrics.length > 0) {
      const enriched = await enrichLyricsWithEasyAndTranslation(rawLyrics, category);
      lyricsCache.set(key, enriched);
      res.json({ lyrics: enriched });
      return;
    }
    res.json({ lyrics: [] });
  } catch {
    res.json({ lyrics: [] });
  }
});

app.post('/api/media/enrich-lyrics', async (req, res) => {
  try {
    const { title = '', artist = '', category = 'INDONESIA', lyrics = [] } = req.body as {
      title?: string;
      artist?: string;
      category?: string;
      lyrics?: RichLyricLine[];
    };
    if (!Array.isArray(lyrics) || lyrics.length === 0) {
      res.json({ lyrics: [] });
      return;
    }
    const key = `fallback::${artist}::${title}::${category.toUpperCase()}::${lyrics.length}`;
    if (lyricsCache.has(key)) {
      res.json({ lyrics: lyricsCache.get(key) });
      return;
    }
    const enriched = await enrichLyricsWithEasyAndTranslation(lyrics, category);
    lyricsCache.set(key, enriched);
    res.json({ lyrics: enriched });
  } catch {
    res.json({ lyrics: [] });
  }
});

async function getBilibiliCookie(): Promise<string> {
  if (cachedBiliCookie && Date.now() < cachedBiliCookieExpires) {
    return cachedBiliCookie;
  }
  try {
    const spi = await fetch('https://api.bilibili.com/x/frontend/finger/spi', {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(4500),
    });
    if (spi.ok) {
      const json = (await spi.json()) as { data?: { b_3?: string; b_4?: string } };
      if (json.data?.b_3) {
        cachedBiliCookie = `buvid3=${json.data.b_3}; buvid4=${json.data.b_4 || ''}`;
        cachedBiliCookieExpires = Date.now() + 90 * 60 * 1000;
        return cachedBiliCookie;
      }
    }
  } catch {
    // ignore
  }
  return '';
}

async function resolveBilibiliDashUrl(
  bvid: string
): Promise<{ urls: string[]; mimeType: string } | null> {
  const cached = biliDashUrlCache.get(bvid);
  if (cached && Date.now() < cached.expiresAt) {
    return { urls: cached.urls, mimeType: cached.mimeType };
  }
  try {
    const cookie = await getBilibiliCookie();
    const headers = {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      Referer: 'https://www.bilibili.com/',
      ...(cookie ? { Cookie: cookie } : {}),
    };
    const viewRes = await fetch(
      `https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`,
      { headers, signal: AbortSignal.timeout(5000) }
    );
    if (!viewRes.ok) return null;
    const viewJson = (await viewRes.json()) as { data?: { cid?: number } };
    const cid = viewJson.data?.cid;
    if (!cid) return null;

    const playRes = await fetch(
      `https://api.bilibili.com/x/player/playurl?bvid=${encodeURIComponent(
        bvid
      )}&cid=${cid}&fnval=16`,
      { headers, signal: AbortSignal.timeout(5000) }
    );
    if (!playRes.ok) return null;
    const playJson = (await playRes.json()) as {
      data?: {
        dash?: {
          audio?: Array<{ id?: number; baseUrl?: string; backupUrl?: string[]; mimeType?: string }>;
        };
      };
    };
    const audios = playJson.data?.dash?.audio || [];
    if (audios.length === 0) return null;
    audios.sort((a, b) => (b.id || 0) - (a.id || 0));
    const collectedUrls: string[] = [];
    for (const a of audios) {
      if (a.baseUrl) collectedUrls.push(a.baseUrl);
      if (Array.isArray(a.backupUrl)) collectedUrls.push(...a.backupUrl);
    }
    const uniqueUrls = Array.from(new Set(collectedUrls)).sort((a, b) => {
      const aBili = a.includes('.bilivideo.') ? 0 : 1;
      const bBili = b.includes('.bilivideo.') ? 0 : 1;
      return aBili - bBili;
    });
    if (uniqueUrls.length === 0) return null;
    const mimeType = audios[0].mimeType || 'audio/mp4';
    biliDashUrlCache.set(bvid, {
      urls: uniqueUrls,
      mimeType,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });
    return { urls: uniqueUrls, mimeType };
  } catch {
    return null;
  }
}

function hasUnrequestedVariant(candidateTitle: string, requestedTitle: string): boolean {
  const reqNorm = norm(requestedTitle);
  const benignPattern =
    /^(explicit|clean|album version|album ver\.?|original|original version|single version|studio version|official audio|audio|audio only|áudio oficial|audio oficial|official lyric video|official lyric|lyric video|official music video|official mv|official video|vídeo oficial|video oficial|visualizer|visualiser|color coded.*|lyrics?.*|lyrics? indo|indo|sub indo|thaisub|engsub|rom.*|letra.*|hi-res|无损|官方|官方版|原版|完整版|中英字幕|中文字幕|歌词|ost.*|เพลงประกอบซีรีส์.*|feat\.?.*|ft\.?.*|with .*|prod\.?.*)$/i;
  const matches = candidateTitle.matchAll(/[（(\[【]([^）)\]】]+)[）)\]】]/g);
  for (const m of matches) {
    const inside = (m[1] || '').trim();
    if (!inside) continue;
    if (benignPattern.test(inside)) continue;
    const insideNorm = norm(inside);
    if (insideNorm && reqNorm.includes(insideNorm)) continue;
    return true;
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

  // Asian fancam / concert upload date codes & year-event markers
  if (
    /^(?:\[?\d{6}\]?|\d{8}|\[?\d{2}\.\d{2}\.\d{2,4}\]?)\s+/i.test(candidateTitle.trim()) ||
    /[\[(]\d{6}[\])]|\b20\d{2}\s*(?:mama|concert|tour|live|festival|awards|fanday|fancon|fanmeet|starlympics?|summerswag)\b/i.test(
      candidateTitle
    )
  ) {
    return true;
  }

  // Concert venue "@" marker & event hashtags
  if (
    /\s@\s/.test(candidateTitle) ||
    /#\S*(?:tour|concert|live|fanday|fancon|fanmeet|afterparty|stage|fancam|festival|encore|awards|starlympics?|summerswag)\b/i.test(
      candidateTitle
    )
  ) {
    return true;
  }

  // Explicit concert, live stage, fanmeeting, TV broadcast, cover, karaoke, instrumental keywords
  const nonStudioKeywords =
    /\b(live(?!\s+action)|concert|tour|fancam|fanday|fancon|fanmeet|fan\s*meeting|afterparty|after\s*party|starlympics?|starlimpics?|festival|showcase|encore|soundcheck|stage|t-pop\s*stage|live\s*house|medley|turnê|turne|rock\s*in\s*rio|coachella|lollapalooza|glastonbury|summerswag|summersonic|mama\s*awards|melon\s*music|golden\s*disc|inkigayo|music\s*bank|music\s*core|m\s*countdown|the\s*seasons|sketchbook|immortal\s*songs|tiny\s*desk|tinydesk|killing\s*voice|first\s*take|it's\s*live|colors\s*show|unplugged|band\s*ver|band\s*version|acoustic|choreography|dance\s*practice|karaoke|instrumental|kwinst|remix|cover|covered\s*by|tribute|reaction|teaser|trailer|tutorial|behind|sped\s*up|slowed|nightcore|8d|1\s*hour|mashup|demo|unreleased|leaked|1\.0\+|version\s*1\.0|acapella|vocals?\s*only|tab|tabs)\b|เวอร์ชัน|เวอร์ชั่น|คาราโอเกะ|คอนเสิร์ต|แฟนมีต|แฟนคอน|แสดงสด|ร้องสด|งานคอน|现场|演唱会|音乐节|巡演|巡回|日本场|舞台|直拍|安可|打歌|音银|伴奏|纯音乐|翻唱|耳返|返听|爆改|清唱|吉他|贝斯|架子鼓|简谱|五线谱|琴谱|歌谱|乐谱|曲谱|教学|콘서트|라이브|무대|직캠|팬미팅|팬콘|앵콜|페스티벌|음악중심|인기가요|뮤직뱅크|엠카운트다운|더\s*시즌즈|킬링보이스|ライブ|コンサート|フェス|ツアー|公演|生歌|弾き語り|カバー/i;

  if (nonStudioKeywords.test(candidateTitle)) {
    return true;
  }

  if (
    /\b(t-pop\s*stage|kbs\s*kpop|mbc\s*kpop|sbs\s*kpop|mnet\s*k-pop|1thek\s*live|it's\s*live|the\s*first\s*take|npr\s*music|bbc\s*radio|coachella|fancam)\b|谱|吉他|贝斯|鼓|钢琴|教学|教室/i.test(
      channelOrAuthor
    )
  ) {
    return true;
  }

  if (hasUnrequestedVariant(candidateTitle, requestedTitle)) {
    return true;
  }

  return false;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesTrackBoundary(candidateTitle: string, targetTitle: string): boolean {
  const cleanTarget = stripOstAndParens(targetTitle) || targetTitle.replace(/\(.*?\)/g, '').trim();
  const cleanLower = cleanTarget.toLowerCase().trim();
  const isAsciiShort = /^[\x00-\x7F]+$/.test(cleanLower) && cleanLower.replace(/\s+/g, '').length <= 5;
  if (isAsciiShort) {
    const cleanAlpha = cleanLower.replace(/[^\p{L}\p{N}\s]/gu, '').trim();
    if (!cleanAlpha) return false;
    const re = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegExp(cleanAlpha)}(?:$|[^\\p{L}\\p{N}])`, 'iu');
    return re.test(candidateTitle.normalize('NFKD'));
  }
  const nCand = norm(candidateTitle);
  const nTarget = norm(cleanTarget);
  return Boolean(nTarget && nCand.includes(nTarget));
}

async function resolveKugouDirectAudio(
  title: string,
  artist: string,
  expectedDuration: number
): Promise<{ streamUrl: string; durationSeconds: number } | null> {
  const cleanTitle = stripOstAndParens(title) || title.replace(/\(.*?\)/g, '').trim();
  const parenMatch = title.match(/\(([^)]+)\)/);
  const aliases = artistAliases(artist);
  const stageArtist =
    aliases.find((a) => a.length >= 2) || artist.split('/')[0].trim();
  const isDjTrack = title.toLowerCase().startsWith('dj ');
  const wantsSpecial = /(remix|live|acoustic|inst|demo|ver\.|version)/i.test(title);

  const queries = Array.from(
    new Set([
      `${stageArtist} ${cleanTitle}`,
      parenMatch ? `${stageArtist} ${parenMatch[1].trim()}` : '',
    ].filter(Boolean))
  );

  for (const kw of queries) {
    try {
      const res = await fetch(
        `https://mobileservice.kugou.com/api/v3/search/song?format=json&keyword=${encodeURIComponent(
          kw
        )}&page=1&pagesize=6`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) continue;
      const json = (await res.json()) as {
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
        if (!item.hash || !item.songname || !item.singername) continue;
        if (item.privilege === 10) continue;
        if (
          !wantsSpecial &&
          !isDjTrack &&
          (/\b(dj|kwinst|inst|edit|ver|version)\b/i.test(item.songname) ||
            isConcertOrNonStudio(item.songname, item.singername, title))
        ) {
          continue;
        }
        const tScore = scoreTrackMatch(item.songname, title);
        const aScore = scoreArtistMatch(item.singername, artist);
        if (tScore < 7 || aScore === 0 || !matchesTrackBoundary(item.songname, title)) continue;
        if (expectedDuration > 30 && item.duration && Math.abs(item.duration - expectedDuration) > 5) {
          continue;
        }

        const playRes = await fetch(
          `https://m.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash=${encodeURIComponent(
            item.hash
          )}`,
          {
            headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' },
            signal: AbortSignal.timeout(4500),
          }
        );
        if (!playRes.ok) continue;
        const playData = (await playRes.json()) as {
          errcode?: number;
          error?: string;
          url?: string;
          timeLength?: number;
          privilege?: number;
        };
        if (playData.url && !playData.error && (playData.timeLength || 0) >= 55) {
          if (
            expectedDuration > 30 &&
            playData.timeLength &&
            Math.abs(playData.timeLength - expectedDuration) > 5
          ) {
            continue;
          }
          return {
            streamUrl: `/api/media/proxy-audio?src=${encodeURIComponent(playData.url)}`,
            durationSeconds: playData.timeLength || item.duration || expectedDuration,
          };
        }
      }
    } catch {
      // continue
    }
  }
  return null;
}

async function resolveBilibiliDirectAudio(
  title: string,
  artist: string,
  feat: string,
  expectedDuration: number
): Promise<{ streamUrl: string; durationSeconds: number } | null> {
  const aliases = artistAliases(artist);
  const stageArtist = aliases[0] || artist.split('/')[0].trim();
  const nativeArtist = aliases.find((a) => /[^\x00-\x7F]/.test(a)) || stageArtist;
  const cleanTitle = stripOstAndParens(title) || title.replace(/\(.*?\)/g, '').trim();
  const parenMatch = title.match(/\(([^)]+)\)/);
  const nativeParenTitle = parenMatch ? parenMatch[1].split('/')[0].trim() : '';
  const isDjTrack = title.toLowerCase().startsWith('dj ');
  const wantsSpecial = /(remix|live|acoustic|sped up|slowed|instrumental|demo)/i.test(title);

  const cookie = await getBilibiliCookie();
  const featClean = feat ? feat.replace(/feat\.|with/gi, '').trim() : '';
  const queries = Array.from(
    new Set([
      `${stageArtist} ${featClean} ${cleanTitle}`.replace(/\s+/g, ' ').trim(),
      nativeParenTitle ? `${nativeArtist} ${nativeParenTitle}`.replace(/\s+/g, ' ').trim() : '',
    ].filter(Boolean))
  );

  for (const kw of queries) {
    try {
      const sr = await fetch(
        `https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=${encodeURIComponent(
          kw
        )}`,
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            Referer: 'https://www.bilibili.com/',
            ...(cookie ? { Cookie: cookie } : {}),
          },
          signal: AbortSignal.timeout(5500),
        }
      );
      if (!sr.ok) continue;
      const rawTxt = await sr.text();
      if (!rawTxt.startsWith('{')) continue;
      const sd = JSON.parse(rawTxt) as {
        data?: {
          result?: Array<{
            bvid?: string;
            title?: string;
            author?: string;
            duration?: string;
          }>;
        };
      };

      const candidates: Array<{ bvid: string; dur: number; score: number }> = [];
      for (const v of sd.data?.result || []) {
        if (!v.bvid || !v.title) continue;
        const vTitle = v.title.replace(/<[^>]+>/g, '').trim();
        const vLen = parseDurationText(v.duration || '');
        if (vLen < 55 || vLen > 540) continue;

        if (
          !wantsSpecial &&
          !isDjTrack &&
          (/\b(bgm|clip|cut|midi)\b|整活|恶搞|鬼畜|ai合唱|synthv|utau|教学|教程|发音|跟唱|降调|升调|男声|女声|动态|中阮|长号|尤克里里|二胡|古筝|唢呐|小提琴|萨克斯/i.test(
            vTitle
          ) ||
            isConcertOrNonStudio(vTitle, v.author || '', title))
        ) {
          continue;
        }

        const nTitle = norm(vTitle);
        const tScore = scoreTrackMatch(vTitle, title);
        const nNative = norm(nativeParenTitle);
        const hasTitle =
          matchesTrackBoundary(vTitle, title) ||
          (nNative.length >= 2 && nTitle.includes(nNative));
        if (!hasTitle) continue;

        const hasArtist =
          scoreArtistMatch(vTitle, artist) > 0 ||
          scoreArtistMatch(v.author || '', artist) > 0 ||
          aliases.some((al) => norm(al).length >= 2 && nTitle.includes(norm(al)));
        if (!hasArtist) continue;

        let durScore = 0;
        if (expectedDuration > 30) {
          const diff = Math.abs(vLen - expectedDuration);
          if (diff > 4) continue;
          if (diff <= 1.5) durScore = 22;
          else if (diff <= 3) durScore = 14;
          else durScore = 5;
        }

        let bonus = 0;
        if (/(hi-res|无损|official audio|audio|lyrics|官方)/i.test(vTitle)) bonus += 10;

        candidates.push({ bvid: v.bvid, dur: vLen, score: tScore + durScore + bonus });
      }

      candidates.sort((a, b) => b.score - a.score);
      for (const cand of candidates.slice(0, 2)) {
        const dash = await resolveBilibiliDashUrl(cand.bvid);
        if (dash) {
          return {
            streamUrl: `/api/media/proxy-audio?bvid=${encodeURIComponent(cand.bvid)}`,
            durationSeconds: cand.dur,
          };
        }
      }
    } catch {
      // continue
    }
  }
  return null;
}

async function getSoundCloudClientId(): Promise<string> {
  if (cachedScClientId && Date.now() < cachedScClientExpires) return cachedScClientId;
  try {
    const html = await (
      await fetch('https://soundcloud.com/discover', {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(5000),
      })
    ).text();
    const scripts = html.match(/https:\/\/a-v2\.sndcdn\.com\/assets\/[^"']+\.js/g) || [];
    for (const s of scripts.slice(-6)) {
      const js = await (await fetch(s, { signal: AbortSignal.timeout(4500) })).text();
      const m = js.match(/client_id\s*:\s*["']([a-zA-Z0-9]{20,40})["']/);
      if (m) {
        cachedScClientId = m[1];
        cachedScClientExpires = Date.now() + 6 * 60 * 60 * 1000;
        return cachedScClientId;
      }
    }
  } catch {
    // ignore
  }
  return '';
}

async function resolveSoundCloudDirectAudio(
  title: string,
  artist: string,
  expectedDuration: number
): Promise<{ streamUrl: string; durationSeconds: number } | null> {
  const cid = await getSoundCloudClientId();
  if (!cid) return null;
  const cleanTitle = stripOstAndParens(title) || title.replace(/\(.*?\)/g, '').trim();
  const stageArtist = artist.split('/')[0].trim();
  const isDjTrack = title.toLowerCase().startsWith('dj ');
  const wantsSpecial = /(remix|live|acoustic|sped up|slowed|demo)/i.test(title);

  try {
    const res = await fetch(
      `https://api-v2.soundcloud.com/search/tracks?q=${encodeURIComponent(
        `${stageArtist} ${cleanTitle}`
      )}&client_id=${cid}&limit=6`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      collection?: Array<{
        title?: string;
        duration?: number;
        full_duration?: number;
        policy?: string;
        streamable?: boolean;
        user?: { username?: string };
        media?: {
          transcodings?: Array<{ url?: string; format?: { protocol?: string } }>;
        };
      }>;
    };

    for (const tr of json.collection || []) {
      if (!tr.streamable || tr.policy !== 'ALLOW' || !tr.title) continue;
      const durSec = Math.round((tr.duration || 0) / 1000);
      const fullSec = Math.round((tr.full_duration || 0) / 1000);
      if (durSec < 55 || (fullSec > 0 && Math.abs(durSec - fullSec) > 5)) continue;
      if (isConcertOrNonStudio(tr.title, tr.user?.username || '', title)) {
        continue;
      }
      const tScore = scoreTrackMatch(tr.title, title);
      const aScore = Math.max(
        scoreArtistMatch(tr.title, artist),
        scoreArtistMatch(tr.user?.username || '', artist)
      );
      if (tScore < 7 || aScore < 5 || !matchesTrackBoundary(tr.title, title)) continue;
      if (expectedDuration > 30 && Math.abs(durSec - expectedDuration) > 5) continue;

      const prog = tr.media?.transcodings?.find(
        (tc) => tc.format?.protocol === 'progressive' && tc.url
      );
      if (!prog?.url) continue;

      const trRes = await fetch(`${prog.url}?client_id=${cid}`, {
        signal: AbortSignal.timeout(4500),
      });
      if (!trRes.ok) continue;
      const trData = (await trRes.json()) as { url?: string };
      if (trData.url) {
        return {
          streamUrl: `/api/media/proxy-audio?src=${encodeURIComponent(trData.url)}`,
          durationSeconds: durSec,
        };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function isAllowedProxyHost(hostname: string): boolean {
  return (
    hostname === 'sharefs.kugou.com' ||
    hostname === 'sharefs.tx.kugou.com' ||
    hostname === 'trackercdn.kugou.com' ||
    hostname.endsWith('.kugou.com') ||
    hostname.endsWith('.bilivideo.com') ||
    hostname.endsWith('.bilivideo.cn') ||
    hostname.endsWith('.sndcdn.com')
  );
}

app.get('/api/media/audio-stream', async (req, res) => {
  const title = String(req.query.title || '');
  const artist = String(req.query.artist || '');
  const feat = String(req.query.feat || '');
  const duration = Number(req.query.duration || 0);

  if (!title || !artist) {
    res.status(400).json({ streamUrl: null });
    return;
  }

  const cacheKey = `${artist}::${title}::${feat}::${Math.round(duration)}`;
  const cached = directAudioMetaCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    res.json({
      streamUrl: cached.streamUrl,
      durationSeconds: cached.durationSeconds,
      source: cached.source,
    });
    return;
  }

  try {
    // Run verified direct studio audio resolvers cleanly in parallel
    const [kugou, bilibili, soundcloud] = await Promise.all([
      resolveKugouDirectAudio(title, artist, duration),
      resolveBilibiliDirectAudio(title, artist, feat, duration),
      resolveSoundCloudDirectAudio(title, artist, duration),
    ]);

    const winner = kugou
      ? { ...kugou, source: 'kugou' }
      : bilibili
      ? { ...bilibili, source: 'bilibili' }
      : soundcloud
      ? { ...soundcloud, source: 'soundcloud' }
      : null;

    const entry = winner
      ? {
          streamUrl: winner.streamUrl,
          durationSeconds: winner.durationSeconds,
          source: winner.source,
          expiresAt: Date.now() + 20 * 60 * 1000,
        }
      : {
          streamUrl: null,
          durationSeconds: duration,
          source: 'youtube',
          expiresAt: Date.now() + 10 * 60 * 1000,
        };

    directAudioMetaCache.set(cacheKey, entry);
    res.json({
      streamUrl: entry.streamUrl,
      durationSeconds: entry.durationSeconds,
      source: entry.source,
    });
  } catch {
    res.json({ streamUrl: null, durationSeconds: duration, source: 'youtube' });
  }
});

app.get('/api/media/proxy-audio', async (req, res) => {
  try {
    const bvid = String(req.query.bvid || '');
    const src = String(req.query.src || '');

    let candidateUrls: string[] = [];
    let forcedMime = '';
    let isBili = false;

    if (bvid) {
      const dash = await resolveBilibiliDashUrl(bvid);
      if (!dash || dash.urls.length === 0) {
        res.status(404).end();
        return;
      }
      candidateUrls = dash.urls;
      forcedMime = dash.mimeType;
      isBili = true;
    } else if (src) {
      const parsed = new URL(src);
      if (!isAllowedProxyHost(parsed.hostname)) {
        res.status(403).end();
        return;
      }
      candidateUrls = [src];
    } else {
      res.status(400).end();
      return;
    }

    let upstream: Response | null = null;
    let activeTarget = '';
    for (const targetUrl of candidateUrls.slice(0, 4)) {
      const upstreamHeaders: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      };
      if (isBili || targetUrl.includes('bilivideo') || targetUrl.includes('akamaized')) {
        upstreamHeaders.Referer = 'https://www.bilibili.com/';
      }
      if (req.headers.range) {
        upstreamHeaders.Range = String(req.headers.range);
      }
      try {
        const resp = await fetch(targetUrl, {
          headers: upstreamHeaders,
          signal: AbortSignal.timeout(8000),
        });
        if (resp.ok || resp.status === 206) {
          upstream = resp;
          activeTarget = targetUrl;
          break;
        }
      } catch {
        // try next CDN mirror
      }
    }

    if (!upstream) {
      res.status(502).end();
      return;
    }

    res.status(upstream.status);
    const ct =
      forcedMime ||
      upstream.headers.get('content-type') ||
      (activeTarget.includes('.mp3') ? 'audio/mpeg' : 'audio/mp4');
    res.setHeader(
      'Content-Type',
      ct === 'application/octet-stream' || ct === 'video/mp4' ? 'audio/mp4' : ct
    );
    res.setHeader('Accept-Ranges', upstream.headers.get('accept-ranges') || 'bytes');
    const cl = upstream.headers.get('content-length');
    if (cl) res.setHeader('Content-Length', cl);
    const cr = upstream.headers.get('content-range');
    if (cr) res.setHeader('Content-Range', cr);
    res.setHeader('Cache-Control', 'public, max-age=1800');

    if (!upstream.body) {
      res.end();
      return;
    }

    const nodeStream = Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]);
    req.on('close', () => {
      nodeStream.destroy();
    });
    nodeStream.pipe(res);
  } catch {
    if (!res.headersSent) res.status(502).end();
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use((req, _res, next) => {
      if (req.url === '/BaysicMusic.html' || req.url === '/baysicmusic.html') {
        req.url = '/index.html';
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(['/BaysicMusic.html', '/baysicmusic.html'], (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Baysic Music server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
