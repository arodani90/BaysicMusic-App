import React from 'react';
import { Play } from 'lucide-react';
import { Song, ThemeId } from '../types/music';
import { AlbumSummary } from '../data/catalog';
import { THEMES } from '../data/themes';
import { CoverArt } from './CoverArt';

interface AlbumsGridProps {
  albums: AlbumSummary[];
  theme: ThemeId;
  onOpenAlbum: (albumTitle: string, artistId: string) => void;
}

export const AlbumsView: React.FC<AlbumsGridProps> = ({ albums, theme, onOpenAlbum }) => {
  const tokens = THEMES[theme];

  return (
    <div className="space-y-5">
      <div>
        <h2 className={`font-display text-2xl font-extrabold ${tokens.textPrimary}`}>
          Koleksi Album
        </h2>
        <p className={`text-sm mt-1 ${tokens.textSecondary}`}>
          Jelajahi seluruh album resmi dan rilisan single dari berbagai negara
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {albums.map((alb) => (
          <button
            key={`${alb.artistId}-${alb.albumTitle}`}
            type="button"
            onClick={() => onOpenAlbum(alb.albumTitle, alb.artistId)}
            className={`p-3 rounded-2xl ${tokens.surfaceBg} border ${tokens.borderSubtle} ${tokens.surfaceHover} text-left transition-all hover:-translate-y-0.5 group`}
          >
            <div className="relative aspect-square rounded-xl overflow-hidden border border-white/10 mb-3">
              <CoverArt song={alb.songs[0]} />
              <span className={`absolute bottom-2 right-2 w-10 h-10 rounded-full ${tokens.accentBg} text-white flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-opacity`}>
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </span>
            </div>
            <div className={`font-display text-sm font-bold truncate ${tokens.textPrimary}`}>
              {alb.albumTitle}
            </div>
            <div className={`text-xs truncate mt-0.5 ${tokens.textSecondary}`}>
              {alb.artistName}
            </div>
            <div className={`text-[11px] mt-0.5 ${tokens.textMuted}`}>
              {alb.year} · {alb.songs.length} lagu
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
