import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Heart, ChevronUp } from 'lucide-react';
import { Song, ThemeId } from '../types/music';
import { THEMES } from '../data/themes';
import { CoverArt } from './CoverArt';

interface Props {
  song: Song;
  theme: ThemeId;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  isFavorite: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (time: number) => void;
  onToggleFavorite: (songId: string) => void;
  onOpenFullPlayer: () => void;
}

export function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const PlayerBar: React.FC<Props> = ({
  song,
  theme,
  isPlaying,
  isLoading,
  currentTime,
  duration,
  isFavorite,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleFavorite,
  onOpenFullPlayer,
}) => {
  const tokens = THEMES[theme];
  const effectiveDuration = duration > 0 ? duration : song.duration;
  const progressPct = effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-40 ${tokens.playerBarBg} border-t ${tokens.borderSubtle} shadow-2xl`}
    >
      {/* Top edge smooth seekable progress bar */}
      <div className="px-3 sm:px-6 pt-1.5">
        <input
          type="range"
          min={0}
          max={effectiveDuration}
          step={0.1}
          value={Math.min(currentTime, effectiveDuration)}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Durasi lagu"
          className="baysic-slider w-full h-3 block"
          style={{
            background: `linear-gradient(to right, ${tokens.sliderFillHex} ${progressPct}%, ${tokens.sliderTrackHex} ${progressPct}%)`,
            borderRadius: '9999px',
            height: '5px',
          }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-3">
        {/* Track info + expand trigger */}
        <button
          type="button"
          onClick={onOpenFullPlayer}
          className="flex items-center gap-3 min-w-0 flex-1 text-left group min-h-[44px]"
        >
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden shrink-0 border border-white/15 shadow-md">
            <CoverArt song={song} />
          </div>
          <div className="min-w-0 flex-1">
            <div className={`font-display text-sm font-bold truncate ${tokens.textPrimary} group-hover:underline`}>
              {song.title}
            </div>
            <div className={`text-xs truncate ${tokens.textSecondary} flex items-center gap-1.5`}>
              <span className="truncate">{song.artistName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums shrink-0">
                {formatTime(currentTime)} / {formatTime(effectiveDuration)}
              </span>
            </div>
          </div>
        </button>

        {/* Playback Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(song.id)}
            aria-label={isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
            className={`hidden sm:flex w-11 h-11 rounded-full items-center justify-center ${tokens.surfaceHover} transition-colors`}
          >
            <Heart
              className={`w-4 h-4 ${isFavorite ? 'fill-rose-400 text-rose-400' : tokens.textSecondary}`}
            />
          </button>

          <button
            type="button"
            onClick={onPrev}
            aria-label="Lagu sebelumnya"
            className={`w-11 h-11 rounded-full flex items-center justify-center ${tokens.surfaceHover} ${tokens.textPrimary} transition-colors`}
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Jeda lagu' : 'Putar lagu'}
            className={`w-11 h-11 rounded-full ${tokens.accentBg} ${tokens.accentBgHover} text-white flex items-center justify-center shadow-lg transition-transform active:scale-95`}
          >
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Lagu berikutnya"
            className={`w-11 h-11 rounded-full flex items-center justify-center ${tokens.surfaceHover} ${tokens.textPrimary} transition-colors`}
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={onOpenFullPlayer}
            aria-label="Buka pemutar layar penuh dan lirik"
            className={`w-11 h-11 rounded-full flex items-center justify-center ${tokens.surfaceHover} ${tokens.textSecondary}`}
          >
            <ChevronUp className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
