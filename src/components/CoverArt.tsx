import React, { useEffect, useState } from 'react';
import { Disc3 } from 'lucide-react';
import { Song } from '../types/music';
import { resolveSongCover } from '../services/mediaResolver';

interface Props {
  song: Song;
  className?: string;
}

const PALETTES = [
  'from-amber-800/90 to-stone-900',
  'from-emerald-800/90 to-slate-900',
  'from-sky-800/90 to-slate-950',
  'from-rose-900/90 to-neutral-950',
  'from-indigo-900/90 to-slate-950',
];

function getPaletteIndex(id: string): number {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return sum % PALETTES.length;
}

export const CoverArt: React.FC<Props> = ({ song, className = 'w-full h-full' }) => {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    setFailed(false);
    void resolveSongCover(song).then((url) => {
      if (mounted && url) setSrc(url);
    });
    return () => {
      mounted = false;
    };
  }, [song]);

  const palette = PALETTES[getPaletteIndex(song.id)];

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${palette} flex items-center justify-center ${className}`}>
      {/* Styled fallback artwork */}
      <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-center select-none">
        <Disc3 className="w-7 h-7 text-white/60 mb-1" />
        <span className="text-[10px] font-semibold text-white/80 line-clamp-2 leading-tight px-1">
          {song.album}
        </span>
      </div>

      {src && !failed && (
        <img
          src={src}
          alt={`Sampul resmi ${song.title} oleh ${song.artistName}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="relative z-10 w-full h-full object-cover transition-opacity duration-300"
        />
      )}
    </div>
  );
};
