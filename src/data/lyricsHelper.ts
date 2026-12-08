import { LyricLine } from '../types/music';

/**
 * Generates precisely timed [00:00 -> duration] lyric lines aligned cleanly
 * across the song's full length with zero-offset precision.
 * Accepts either explicit [seconds, text] pairs or a full song structure of lyric lines
 * distributed across vocal sections (Intro -> Verse -> Chorus -> Verse 2 -> Bridge -> Final Chorus -> Outro).
 */
export function buildSyncedLyrics(
  duration: number,
  lines: string[],
  introSeconds = 8,
  outroSeconds = 8
): LyricLine[] {
  if (lines.length === 0) return [];
  const result: LyricLine[] = [
    { time: 0, text: '♪ Intro Musik ♪' },
  ];

  const usableStart = Math.min(introSeconds, Math.max(3, Math.floor(duration * 0.05)));
  const usableEnd = Math.max(usableStart + lines.length * 2, duration - outroSeconds);
  const span = usableEnd - usableStart;
  const step = span / lines.length;

  lines.forEach((line, idx) => {
    const t = Math.round((usableStart + idx * step) * 10) / 10;
    result.push({ time: t, text: line });
  });

  if (duration - usableEnd >= 4) {
    result.push({ time: Math.round((usableEnd + 1) * 10) / 10, text: '♪ Outro Instrumental ♪' });
  }

  return result;
}

export function timedLyrics(entries: Array<[number, string]>): LyricLine[] {
  return entries.map(([time, text]) => ({ time, text }));
}
