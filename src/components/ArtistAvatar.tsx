import React, { useEffect, useState } from 'react';
import { Users, User } from 'lucide-react';
import { Artist } from '../types/music';
import { resolveArtistPhoto } from '../services/mediaResolver';

interface Props {
  artist: Artist;
  className?: string;
}

export const ArtistAvatar: React.FC<Props> = ({ artist, className = 'w-full h-full' }) => {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    setFailed(false);
    void resolveArtistPhoto(artist).then((url) => {
      if (mounted && url) setSrc(url);
    });
    return () => {
      mounted = false;
    };
  }, [artist]);

  const initials = artist.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{
        background: `linear-gradient(135deg, ${artist.accentColor}, #14171C)`,
      }}
    >
      {/* Fallback portrait / group emblem */}
      <div className="flex flex-col items-center justify-center text-white/85 select-none">
        {artist.isGroup ? (
          <Users className="w-6 h-6 mb-0.5 opacity-80" />
        ) : (
          <User className="w-6 h-6 mb-0.5 opacity-80" />
        )}
        <span className="font-display text-xs font-bold tracking-wide">{initials}</span>
      </div>

      {src && !failed && (
        <img
          src={src}
          alt={artist.isGroup ? `Foto grup ${artist.name}` : `Foto ${artist.name}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-top"
        />
      )}
    </div>
  );
};
