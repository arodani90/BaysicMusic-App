import React from 'react';
import { Play, Pause, Heart, Award } from 'lucide-react';
import { Song, ThemeId } from '../types/music';
import { THEMES } from '../data/themes';
import { CoverArt } from './CoverArt';

interface Props {
  song: Song;
  rank: number; // 1..10
  theme: ThemeId;
  isCurrent: boolean;
  isPlaying: boolean;
  isFavorite: boolean;
  onPlay: (song: Song) => void;
  onOpenArtist: (artistId: string) => void;
  onToggleFavorite: (songId: string) => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// 10 subtle outer corner radius variations per rank (#1..#10)
const FRAME_RADIUS_BY_RANK = [
  'rounded-3xl',
  'rounded-2xl rounded-tr-[28px]',
  'rounded-2xl rounded-bl-[28px]',
  'rounded-[22px] rounded-tl-xl',
  'rounded-[22px] rounded-br-xl',
  'rounded-2xl',
  'rounded-3xl rounded-tr-xl rounded-bl-xl',
  'rounded-2xl rounded-tl-[26px] rounded-br-[26px]',
  'rounded-[20px]',
  'rounded-3xl rounded-tl-xl',
];

const DelicateCornerOrnaments: React.FC<{ theme: ThemeId; rank: number }> = ({ theme, rank }) => {
  const variant = (rank - 1) % 10;

  if (theme === 'coklat') {
    const twig = variant % 2 === 0 ? '#E8A568' : '#D48A4D';
    const leaf = variant % 2 === 0 ? '#F5C69A' : '#C87D44';
    return (
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        aria-hidden="true"
      >
        <path
          d={variant % 2 === 0 ? 'M135,5 Q172,6 192,38' : 'M130,6 Q168,8 190,46'}
          stroke={twig}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          opacity="0.85"
        />
        <ellipse cx="174" cy="14" rx="5.5" ry="2.6" transform="rotate(28 174 14)" fill={leaf} opacity="0.85" />
        <ellipse cx="188" cy="28" rx="4.8" ry="2.4" transform="rotate(56 188 28)" fill={twig} opacity="0.85" />
        <path
          d="M8,156 Q12,186 48,193"
          stroke={twig}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          opacity="0.8"
        />
        <circle cx="20" cy="186" r="1.8" fill={leaf} opacity="0.85" />
        <circle cx="30" cy="192" r="1.4" fill={twig} opacity="0.75" />
      </svg>
    );
  }

  if (theme === 'hijau') {
    const stem = variant % 2 === 0 ? '#6CE09C' : '#4BC87E';
    return (
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        aria-hidden="true"
      >
        <path
          d="M142,6 Q178,10 192,42"
          stroke={stem}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M8,162 Q14,186 44,193"
          stroke={stem}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Tiny delicate white meadow flower */}
        <g transform="translate(22,184) scale(0.72)">
          <circle cx="0" cy="-5" r="3" fill="#FFFFFF" opacity="0.92" />
          <circle cx="5" cy="0" r="3" fill="#FFFFFF" opacity="0.92" />
          <circle cx="0" cy="5" r="3" fill="#FFFFFF" opacity="0.92" />
          <circle cx="-5" cy="0" r="3" fill="#FFFFFF" opacity="0.92" />
          <circle cx="0" cy="0" r="2.2" fill="#FDE047" />
        </g>
        <circle cx="180" cy="16" r="1.8" fill="#FFFFFF" opacity="0.85" />
      </svg>
    );
  }

  if (theme === 'biru') {
    // Tema Biru: Sleek minimal curved wave arc & tiny pearl/sand dots
    return (
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        aria-hidden="true"
      >
        <path
          d="M132,6 Q178,8 193,48"
          stroke="#6ED0FF"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          opacity="0.9"
        />
        <path
          d="M150,11 Q175,14 185,36"
          stroke="#E8F7FF"
          strokeWidth="1.2"
          fill="none"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M6,154 Q10,192 56,194"
          stroke="#EED39E"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          opacity="0.88"
        />
        {[
          [14, 182, 1.8],
          [21, 189, 1.5],
          [29, 193, 2],
          [18, 175, 1.3],
        ].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 === 0 ? '#F2DBA8' : '#FFFFFF'} opacity="0.85" />
        ))}
      </svg>
    );
  }

  if (theme === 'hitam-putih') {
    // Tema Hitam Putih: Monochrome racing circuit curb arc & mini checkered corner flag
    return (
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        aria-hidden="true"
      >
        <path
          d="M132,6 Q178,8 193,48"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeDasharray="6 5"
          fill="none"
          strokeLinecap="round"
          opacity="0.9"
        />
        <path
          d="M6,154 Q10,192 56,194"
          stroke="#D4D4D8"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          opacity="0.85"
        />
        <g transform="translate(168,12)" opacity="0.9">
          <rect x="0" y="0" width="5" height="5" fill="#FFFFFF" />
          <rect x="5" y="0" width="5" height="5" fill="#18181B" />
          <rect x="10" y="0" width="5" height="5" fill="#FFFFFF" />
          <rect x="0" y="5" width="5" height="5" fill="#18181B" />
          <rect x="5" y="5" width="5" height="5" fill="#FFFFFF" />
          <rect x="10" y="5" width="5" height="5" fill="#18181B" />
        </g>
        <circle cx="16" cy="184" r="1.8" fill="#FFFFFF" opacity="0.9" />
        <circle cx="24" cy="190" r="1.5" fill="#D4D4D8" opacity="0.85" />
      </svg>
    );
  }

  // Tema Merah Hitam: Dark Blood crimson rim + mini skull & ghost accents
  return (
    <svg
      viewBox="0 0 200 200"
      className="absolute inset-0 w-full h-full pointer-events-none z-10"
      aria-hidden="true"
    >
      <path
        d="M134,6 Q178,9 193,46"
        stroke="#EF4444"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d="M6,156 Q10,191 54,194"
        stroke="#991B1B"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Mini Skull accent top-right */}
      <g transform="translate(169,11)" opacity="0.92">
        <path
          d="M9,0 C4,0 1,3.5 1,8 C1,10.5 2.5,12.5 4.5,13.5 L4.5,16.5 L13.5,16.5 L13.5,13.5 C15.5,12.5 17,10.5 17,8 C17,3.5 14,0 9,0 Z"
          fill="#FEE2E2"
          stroke="#7F1D1D"
          strokeWidth="1"
        />
        <circle cx="6.2" cy="8" r="1.7" fill="#450A0A" />
        <circle cx="11.8" cy="8" r="1.7" fill="#450A0A" />
      </g>
      {/* Mini Ghost accent bottom-left */}
      <g transform="translate(12,172)" opacity="0.88">
        <path
          d="M8,1 C4,1 2,4 2,8.5 L2,17 L5,14.5 L8,17 L11,14.5 L14,17 L14,8.5 C14,4 12,1 8,1 Z"
          fill="#FECACA"
        />
        <circle cx="6" cy="7.5" r="1.2" fill="#450A0A" />
        <circle cx="10" cy="7.5" r="1.2" fill="#450A0A" />
      </g>
    </svg>
  );
};

export const TrendingCard: React.FC<Props> = ({
  song,
  rank,
  theme,
  isCurrent,
  isPlaying,
  isFavorite,
  onPlay,
  onOpenArtist,
  onToggleFavorite,
}) => {
  const tokens = THEMES[theme];
  const frameRadius = FRAME_RADIUS_BY_RANK[(rank - 1) % FRAME_RADIUS_BY_RANK.length];

  const outerCardClass =
    theme === 'coklat'
      ? 'border border-[#DF9B62]/45 bg-[#2D1A10]/85 hover:border-[#F0B886]/75'
      : theme === 'hijau'
      ? 'border border-[#6CE09C]/45 bg-[#112F20]/85 hover:border-[#9AF5BE]/75'
      : theme === 'biru'
      ? 'border border-[#62C8F8]/45 bg-[#0C2F4E]/85 hover:border-[#8EE0FF]/75'
      : theme === 'hitam-putih'
      ? 'border border-white/35 bg-[#121216]/90 hover:border-white/75'
      : 'border border-[#EF4444]/40 bg-[#1B0509]/90 hover:border-[#FCA5A5]/75';

  const innerFrameBorderClass =
    theme === 'coklat'
      ? 'border border-[#E5A369]/55'
      : theme === 'hijau'
      ? 'border border-[#6FE3A0]/55'
      : theme === 'biru'
      ? 'border border-[#66CEFC]/60'
      : theme === 'hitam-putih'
      ? 'border border-white/55'
      : 'border border-[#EF4444]/55';

  const badgeClass =
    theme === 'coklat'
      ? 'bg-[#E39A5B] text-[#231208]'
      : theme === 'hijau'
      ? 'bg-[#5CE094] text-[#092114]'
      : theme === 'biru'
      ? 'bg-[#58C8FA] text-[#072036]'
      : theme === 'hitam-putih'
      ? 'bg-white text-[#09090B]'
      : 'bg-gradient-to-r from-[#DC2626] to-[#991B1B] text-[#FEF2F2] ring-1 ring-white/25';

  return (
    <div
      className={`relative isolate z-0 p-2.5 sm:p-3 transition-all duration-200 hover:-translate-y-0.5 shadow-lg ${frameRadius} ${outerCardClass}`}
    >
      {/* Artwork container with thin thematic outline + floating TREN badge + bottom-right Play */}
      <div className="relative pt-1.5">
        {/* Floating compact TREN #rank badge perched cleanly on top-left corner */}
        <div
          className={`absolute top-0 left-2 z-20 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-display font-extrabold tracking-wide shadow-md ${badgeClass}`}
        >
          <Award className="w-3 h-3 shrink-0" />
          <span className="font-mono-nums">TREN #{rank}</span>
        </div>

        {/* Cover square with thin inner border & delicate corner accents */}
        <div
          onClick={() => onPlay(song)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onPlay(song);
            }
          }}
          className={`relative z-10 aspect-square w-full rounded-2xl overflow-hidden cursor-pointer group ${innerFrameBorderClass}`}
        >
          <CoverArt song={song} />
          <DelicateCornerOrnaments theme={theme} rank={rank} />

          {/* Bottom-right Play / Pause floating circular button */}
          <span
            className={`absolute bottom-2.5 right-2.5 z-20 w-10 h-10 rounded-full ${badgeClass} flex items-center justify-center shadow-xl transition-transform group-hover:scale-105`}
          >
            {isCurrent && isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </span>
        </div>
      </div>

      {/* Bottom Track Metadata & Heart aligned neatly */}
      <div className="relative z-20 mt-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onPlay(song)}
            className={`block w-full text-left font-display font-bold text-sm truncate hover:underline ${tokens.textPrimary}`}
          >
            {song.title}
          </button>
          <div className={`mt-0.5 flex items-center gap-1 text-[11px] ${tokens.textSecondary} truncate`}>
            <button
              type="button"
              onClick={() => onOpenArtist(song.artistId)}
              className="hover:underline truncate font-medium"
            >
              {song.artistName}
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums shrink-0">{formatDuration(song.duration)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleFavorite(song.id)}
          aria-label={isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
          className="w-8 h-8 rounded-full hover:bg-black/25 flex items-center justify-center transition-colors shrink-0"
        >
          <Heart
            className={`w-4 h-4 ${isFavorite ? 'fill-rose-400 text-rose-400' : tokens.textSecondary}`}
          />
        </button>
      </div>
    </div>
  );
};
