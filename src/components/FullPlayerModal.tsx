import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Heart,
  Repeat,
  Shuffle,
  Volume2,
  Minus,
  Plus,
} from 'lucide-react';
import { LyricLine, Song, ThemeId } from '../types/music';
import { THEMES } from '../data/themes';
import { CoverArt } from './CoverArt';
import { formatTime } from './PlayerBar';
import { AnimatedThemeBackground } from './AnimatedThemeBackground';
import { ThemePlayfulCritter } from './ThemePlayfulCritter';

interface Props {
  song: Song;
  theme: ThemeId;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  exactLyrics: LyricLine[] | null;
  isLoadingLyrics: boolean;
  isFavorite: boolean;
  shuffle: boolean;
  repeat: boolean;
  volume: number;
  onClose: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (time: number) => void;
  onToggleFavorite: (songId: string) => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onChangeVolume: (vol: number) => void;
  onOpenArtist: (artistId: string) => void;
}

export const FullPlayerModal: React.FC<Props> = ({
  song,
  theme,
  isPlaying,
  isLoading,
  currentTime,
  duration,
  exactLyrics,
  isLoadingLyrics,
  isFavorite,
  shuffle,
  repeat,
  volume,
  onClose,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleFavorite,
  onToggleShuffle,
  onToggleRepeat,
  onChangeVolume,
  onOpenArtist,
}) => {
  const tokens = THEMES[theme];
  const lyricsContainerRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  const [syncOffset, setSyncOffset] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('baysic_lyric_offset_v1');
      if (!raw) return 0;
      const map = JSON.parse(raw) as Record<string, number>;
      return typeof map[song.id] === 'number' ? map[song.id] : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem('baysic_lyric_offset_v1');
      if (!raw) {
        setSyncOffset(0);
        return;
      }
      const map = JSON.parse(raw) as Record<string, number>;
      setSyncOffset(typeof map[song.id] === 'number' ? map[song.id] : 0);
    } catch {
      setSyncOffset(0);
    }
  }, [song.id]);

  const adjustSyncOffset = (delta: number | 'reset') => {
    setSyncOffset((prev) => {
      const next =
        delta === 'reset'
          ? 0
          : Math.max(-15, Math.min(15, Math.round((prev + delta) * 10) / 10));
      try {
        const raw = localStorage.getItem('baysic_lyric_offset_v1');
        const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
        if (next === 0) {
          delete map[song.id];
        } else {
          map[song.id] = next;
        }
        localStorage.setItem('baysic_lyric_offset_v1', JSON.stringify(map));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const effectiveDuration = duration > 0 ? duration : song.duration;

  // Use exact real-time LRCLIB timestamps when available (0ms native audio match),
  // otherwise scale fallback lyrics cleanly to actual audio duration
  const syncedLyrics = useMemo(() => {
    if (exactLyrics && exactLyrics.length > 0) {
      return exactLyrics;
    }
    if (song.duration <= 0 || effectiveDuration <= 0) return song.lyrics;
    const ratio = effectiveDuration / song.duration;
    return song.lyrics.map((line) => ({
      ...line,
      time: Math.round(line.time * ratio * 100) / 100,
    }));
  }, [exactLyrics, song.lyrics, song.duration, effectiveDuration]);

  // 0ms precision active lyric line index matched directly to audio currentTime + user sync offset
  const adjustedTime = Math.max(0, currentTime + syncOffset);
  const activeLyricIndex = useMemo(() => {
    if (syncedLyrics.length === 0) return -1;
    let idx = 0;
    for (let i = 0; i < syncedLyrics.length; i++) {
      if (adjustedTime >= syncedLyrics[i].time) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [syncedLyrics, adjustedTime]);

  // Smoothly scroll ONLY inside the lyrics container so the top player never jumps
  useEffect(() => {
    const container = lyricsContainerRef.current;
    const activeEl = activeLineRef.current;
    if (!container || !activeEl) return;

    const targetTop =
      activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2;
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
  }, [activeLyricIndex]);

  const progressPct =
    effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden">
      <AnimatedThemeBackground theme={theme} />

      {/* Top Modal Bar */}
      <header className={`relative z-10 flex items-center justify-between px-4 sm:px-6 py-3 border-b ${tokens.borderSubtle} ${tokens.headerBg} shrink-0`}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pemutar penuh"
          className={`w-11 h-11 rounded-full flex items-center justify-center ${tokens.surfaceHover} ${tokens.textPrimary}`}
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        <div className="text-center min-w-0 px-2">
          <div className={`text-[11px] font-medium ${tokens.textMuted}`}>Sedang Diputar</div>
          <div className={`text-sm font-semibold truncate ${tokens.textPrimary}`}>
            {song.album}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleFavorite(song.id)}
          aria-label={isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
          className={`w-11 h-11 rounded-full flex items-center justify-center ${tokens.surfaceHover}`}
        >
          <Heart
            className={`w-5 h-5 ${isFavorite ? 'fill-rose-400 text-rose-400' : tokens.textPrimary}`}
          />
        </button>
      </header>

      {/* Single Unified Page: Top = Pemutaran Lagu, Bottom = Lirik Tersinkronisasi */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-16 sm:pb-20">
        <div className="max-w-2xl mx-auto flex flex-col gap-5">
          {/* TOP SECTION: PEMUTARAN LAGU */}
          <section
            className={`${tokens.cardRadius} ${tokens.heroBannerBg} border ${tokens.borderSubtle} p-4 sm:p-6 shadow-2xl`}
          >
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
              {/* Official Album Cover */}
              <div className="w-40 h-40 sm:w-44 sm:h-44 rounded-2xl overflow-hidden shadow-xl border border-white/15 shrink-0">
                <CoverArt song={song} />
              </div>

              {/* Song Info & Transport */}
              <div className="w-full min-w-0 flex-1 text-center sm:text-left">
                <h2
                  className={`font-display text-xl sm:text-2xl font-extrabold truncate ${tokens.textPrimary}`}
                >
                  {song.title}
                </h2>
                <div
                  className={`mt-1 flex items-center justify-center sm:justify-start gap-1.5 text-sm ${tokens.textSecondary} flex-wrap`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onOpenArtist(song.artistId);
                      onClose();
                    }}
                    className="font-semibold hover:underline"
                  >
                    {song.artistName}
                  </button>
                  {song.feat && <span>{song.feat}</span>}
                  <span aria-hidden="true">·</span>
                  <span>{song.year}</span>
                </div>

                {/* Progress Slider */}
                <div className="mt-4">
                  <input
                    type="range"
                    min={0}
                    max={effectiveDuration}
                    step={0.05}
                    value={Math.min(currentTime, effectiveDuration)}
                    onChange={(e) => onSeek(Number(e.target.value))}
                    aria-label="Geser durasi lagu"
                    className="baysic-slider w-full block"
                    style={{
                      background: `linear-gradient(to right, ${tokens.sliderFillHex} ${progressPct}%, ${tokens.sliderTrackHex} ${progressPct}%)`,
                      borderRadius: '9999px',
                      height: '6px',
                    }}
                  />
                  <div
                    className={`mt-1.5 flex items-center justify-between text-xs font-mono-nums ${tokens.textMuted}`}
                  >
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(effectiveDuration)}</span>
                  </div>
                </div>

                {/* Play/Pause & Skip Controls */}
                <div className="mt-3 flex items-center justify-between sm:justify-start sm:gap-4">
                  <button
                    type="button"
                    onClick={onToggleShuffle}
                    aria-label="Acak"
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                      shuffle ? tokens.accentText : tokens.textMuted
                    }`}
                  >
                    <Shuffle className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={onPrev}
                    aria-label="Sebelumnya"
                    className={`w-11 h-11 rounded-full flex items-center justify-center ${tokens.surfaceHover} ${tokens.textPrimary}`}
                  >
                    <SkipBack className="w-5 h-5 fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={isPlaying ? 'Jeda' : 'Putar'}
                    className={`w-14 h-14 rounded-full ${tokens.accentBg} ${tokens.accentBgHover} ${tokens.accentGlow} text-white flex items-center justify-center transition-transform active:scale-95`}
                  >
                    {isLoading ? (
                      <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : isPlaying ? (
                      <Pause className="w-6 h-6 fill-current" />
                    ) : (
                      <Play className="w-6 h-6 fill-current ml-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onNext}
                    aria-label="Berikutnya"
                    className={`w-11 h-11 rounded-full flex items-center justify-center ${tokens.surfaceHover} ${tokens.textPrimary}`}
                  >
                    <SkipForward className="w-5 h-5 fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={onToggleRepeat}
                    aria-label="Ulangi"
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                      repeat ? tokens.accentText : tokens.textMuted
                    }`}
                  >
                    <Repeat className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Clean Volume Control Row */}
            <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-3">
              <Volume2 className={`w-4 h-4 shrink-0 ${tokens.textMuted}`} />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={volume}
                onChange={(e) => onChangeVolume(Number(e.target.value))}
                aria-label="Volume"
                className="baysic-slider w-full"
                style={{
                  background: `linear-gradient(to right, ${tokens.sliderFillHex} ${volume * 100}%, ${tokens.sliderTrackHex} ${volume * 100}%)`,
                  borderRadius: '9999px',
                  height: '5px',
                }}
              />
            </div>
          </section>

          {/* BOTTOM SECTION: LIRIK TERSINKRONISASI PRESISI (DI BAWAH PEMUTARAN LAGU) */}
          <section
            className={`${tokens.cardRadius} ${tokens.surfaceBg} border ${tokens.borderSubtle} p-4 sm:p-6 shadow-2xl flex flex-col`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10 shrink-0">
              <div>
                <h3 className={`font-display text-base font-bold ${tokens.textPrimary}`}>
                  Lirik Lagu
                </h3>
                <span className={`text-[11px] ${tokens.textMuted}`}>
                  {isLoadingLyrics ? 'Menyelaraskan lirik...' : 'Ketuk baris untuk lompat'}
                </span>
              </div>

              <div
                className="flex items-center gap-1 rounded-xl bg-black/25 border border-white/10 px-1.5 py-1"
                title="Sesuaikan ketepatan lirik jika lebih cepat/lambat"
              >
                <button
                  type="button"
                  onClick={() => adjustSyncOffset(-0.5)}
                  aria-label="Perlambat lirik 0.5 detik"
                  title="Lirik terlalu cepat? Tekan untuk perlambat (-0.5d)"
                  className={`w-7 h-7 rounded-lg flex items-center justify-center ${tokens.surfaceHover} ${tokens.textSecondary}`}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustSyncOffset('reset')}
                  title="Ketuk untuk reset sinkronisasi ke 0.0d"
                  className={`px-2 text-[11px] font-mono-nums font-semibold ${
                    syncOffset === 0 ? tokens.textMuted : tokens.accentText
                  }`}
                >
                  Sync {syncOffset > 0 ? `+${syncOffset.toFixed(1)}d` : `${syncOffset.toFixed(1)}d`}
                </button>
                <button
                  type="button"
                  onClick={() => adjustSyncOffset(0.5)}
                  aria-label="Percepat lirik 0.5 detik"
                  title="Lirik terlalu lambat? Tekan untuk percepat (+0.5d)"
                  className={`w-7 h-7 rounded-lg flex items-center justify-center ${tokens.surfaceHover} ${tokens.textSecondary}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div
              ref={lyricsContainerRef}
              className="relative h-[320px] sm:h-[360px] overflow-y-auto no-scrollbar space-y-2.5 py-12"
            >
              {syncedLyrics.map((line, idx) => {
                const isActive = idx === activeLyricIndex;
                const isPast = idx < activeLyricIndex;
                const showEasy =
                  (song.category === 'JEPANG' ||
                    song.category === 'KOREA' ||
                    song.category === 'THAILAND' ||
                    song.category === 'CHINA' ||
                    song.category === 'PORTUGIS') &&
                  Boolean(line.easy);
                const showTranslation =
                  song.category !== 'INDONESIA' && Boolean(line.translation);

                return (
                  <button
                    key={`${line.time}-${idx}`}
                    ref={isActive ? activeLineRef : undefined}
                    type="button"
                    onClick={() => onSeek(line.time)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all duration-150 flex items-start gap-3 ${
                      isActive
                        ? `bg-black/30 ${tokens.activeLyricText} scale-[1.01] shadow-sm`
                        : isPast
                        ? `${tokens.textMuted} opacity-55 hover:opacity-90`
                        : `${tokens.textSecondary} opacity-80 hover:opacity-100`
                    }`}
                  >
                    <span className="font-mono-nums text-[11px] pt-1 opacity-65 shrink-0">
                      {formatTime(line.time)}
                    </span>
                    <span className="min-w-0 flex-1 flex flex-col gap-0.5">
                      <span
                        className={`font-display leading-snug ${
                          isActive ? 'text-lg sm:text-xl font-extrabold' : 'text-sm sm:text-base font-medium'
                        }`}
                      >
                        {line.text}
                      </span>
                      {showEasy && (
                        <span
                          className={`text-xs sm:text-[13px] font-semibold leading-snug ${
                            isActive ? tokens.accentText : 'opacity-80'
                          }`}
                        >
                          {line.easy}
                        </span>
                      )}
                      {showTranslation && (
                        <span
                          className={`text-[11px] sm:text-xs italic leading-snug ${
                            isActive ? tokens.textSecondary : 'opacity-70'
                          }`}
                        >
                          {line.translation}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Playful Fox / White Dog / Sea Turtle / F1 Car / Ghost roaming on the Song & Lyrics page */}
      <ThemePlayfulCritter theme={theme} hasPlayerBar={false} />
    </div>
  );
};
