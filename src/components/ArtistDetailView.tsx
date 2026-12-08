import React from 'react';
import { Play, Pause, Heart, Disc, Users, User } from 'lucide-react';
import { Artist, Song, ThemeId } from '../types/music';
import { THEMES } from '../data/themes';
import { ArtistAvatar } from './ArtistAvatar';
import { CoverArt } from './CoverArt';
import { formatTime } from './PlayerBar';

interface Props {
  artist: Artist;
  songs: Song[];
  theme: ThemeId;
  currentSongId: string | null;
  isPlaying: boolean;
  favorites: Set<string>;
  onPlaySong: (song: Song) => void;
  onToggleFavorite: (songId: string) => void;
  onOpenAlbum: (albumTitle: string, artistId: string) => void;
}

export const ArtistDetailView: React.FC<Props> = ({
  artist,
  songs,
  theme,
  currentSongId,
  isPlaying,
  favorites,
  onPlaySong,
  onToggleFavorite,
  onOpenAlbum,
}) => {
  const tokens = THEMES[theme];

  const albums = Array.from(new Set(songs.map((s) => s.album))).map((albumTitle) => {
    const first = songs.find((s) => s.album === albumTitle)!;
    return { albumTitle, sampleSong: first, count: songs.filter((s) => s.album === albumTitle).length };
  });

  return (
    <div className="space-y-8">
      {/* Artist Hero Header */}
      <div className={`rounded-3xl ${tokens.surfaceBg} border ${tokens.borderSubtle} p-5 sm:p-7 flex flex-col sm:flex-row items-center sm:items-end gap-6`}>
        <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl overflow-hidden shadow-2xl border border-white/15 shrink-0">
          <ArtistAvatar artist={artist} />
        </div>

        <div className="flex-1 text-center sm:text-left min-w-0">
          <div className={`inline-flex items-center gap-1.5 text-xs font-medium ${tokens.textMuted} mb-1`}>
            {artist.isGroup ? <Users className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
            <span>{artist.isGroup ? 'Grup / Band' : 'Solo'}</span>
            <span aria-hidden="true">·</span>
            <span>
              {artist.category.charAt(0) + artist.category.slice(1).toLowerCase()}
            </span>
          </div>
          <h2 className={`font-display text-3xl sm:text-4xl font-extrabold tracking-tight ${tokens.textPrimary}`}>
            {artist.name}
          </h2>
          <p className={`mt-2 text-sm max-w-2xl ${tokens.textSecondary}`}>{artist.bio}</p>

          <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-3">
            {songs.length > 0 && (
              <button
                type="button"
                onClick={() => onPlaySong(songs[0])}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl ${tokens.accentBg} ${tokens.accentBgHover} text-white text-sm font-semibold shadow-lg min-h-[44px]`}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Putar Semua ({songs.length} Lagu)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Song List */}
      <section>
        <h3 className={`font-display text-lg font-bold mb-3 ${tokens.textPrimary}`}>
          Daftar Lagu
        </h3>
        <div className={`rounded-3xl ${tokens.surfaceBg} border ${tokens.borderSubtle} divide-y divide-white/10 overflow-hidden`}>
          {songs.map((song, idx) => {
            const active = currentSongId === song.id;
            const fav = favorites.has(song.id);
            return (
              <div
                key={song.id}
                className={`flex items-center gap-3 sm:gap-4 px-4 py-3 transition-colors ${
                  active ? tokens.accentSoftBg : tokens.surfaceHover
                }`}
              >
                <span className={`w-6 text-center text-xs font-mono-nums ${tokens.textMuted} shrink-0`}>
                  {idx + 1}
                </span>

                <button
                  type="button"
                  onClick={() => onPlaySong(song)}
                  className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-white/10 group"
                >
                  <CoverArt song={song} />
                  <span
                    className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity ${
                      active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {active && isPlaying ? (
                      <Pause className="w-4 h-4 text-white fill-current" />
                    ) : (
                      <Play className="w-4 h-4 text-white fill-current ml-0.5" />
                    )}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onPlaySong(song)}
                  className="min-w-0 flex-1 text-left min-h-[44px] flex flex-col justify-center"
                >
                  <div className={`font-display text-sm font-semibold truncate ${active ? tokens.accentText : tokens.textPrimary}`}>
                    {song.title} {song.feat ? <span className="font-normal opacity-80">{song.feat}</span> : null}
                  </div>
                  <div className={`text-xs truncate ${tokens.textMuted}`}>
                    {song.album} · {song.year}
                  </div>
                </button>

                <span className={`text-xs font-mono-nums ${tokens.textMuted} hidden sm:inline shrink-0`}>
                  {formatTime(song.duration)}
                </span>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(song.id)}
                  aria-label={fav ? 'Hapus dari favorit' : 'Tambah ke favorit'}
                  className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-black/20 shrink-0"
                >
                  <Heart className={`w-4 h-4 ${fav ? 'fill-rose-400 text-rose-400' : tokens.textMuted}`} />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Albums by Artist */}
      <section>
        <h3 className={`font-display text-lg font-bold mb-3 ${tokens.textPrimary}`}>
          Album & Single
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {albums.map((alb) => (
            <button
              key={alb.albumTitle}
              type="button"
              onClick={() => onOpenAlbum(alb.albumTitle, artist.id)}
              className={`p-3 rounded-2xl ${tokens.surfaceBg} border ${tokens.borderSubtle} ${tokens.surfaceHover} text-left transition-colors`}
            >
              <div className="aspect-square rounded-xl overflow-hidden border border-white/10 mb-2.5">
                <CoverArt song={alb.sampleSong} />
              </div>
              <div className={`font-display text-sm font-bold truncate ${tokens.textPrimary}`}>
                {alb.albumTitle}
              </div>
              <div className={`text-xs flex items-center gap-1.5 mt-0.5 ${tokens.textMuted}`}>
                <Disc className="w-3 h-3 shrink-0" />
                <span className="truncate">{alb.sampleSong.year} · {alb.count} lagu</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
