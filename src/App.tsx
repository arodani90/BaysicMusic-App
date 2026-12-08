import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, X, Play, Pause, Heart, Disc, Mountain, Flower2, Waves, Flag, Skull, Flame } from 'lucide-react';
import {
  CATEGORY_TABS,
  CategoryTab,
  LyricLine,
  NavView,
  Song,
  SongCategory,
  ThemeId,
  UserAccount,
} from './types/music';
import { THEMES } from './data/themes';
import { ARTISTS, ARTIST_MAP } from './data/artists';
import { ALL_SONGS, SONG_MAP, TRENDING_SONGS, getAllAlbums } from './data/catalog';
import { audioEngine } from './services/audioEngine';
import { resolveSyncedLyrics } from './services/mediaResolver';
import { AnimatedThemeBackground } from './components/AnimatedThemeBackground';
import { ThemePlayfulCritter } from './components/ThemePlayfulCritter';
import { BaysicHeadphoneLogo } from './components/BaysicHeadphoneLogo';
import { SplashScreen } from './components/SplashScreen';
import { LoginPage } from './components/LoginPage';
import { ThematicNavArrows } from './components/ThematicNavArrows';
import { SidebarDrawer } from './components/SidebarDrawer';
import { TrendingCard } from './components/TrendingCard';
import { ArtistAvatar } from './components/ArtistAvatar';
import { CoverArt } from './components/CoverArt';
import { PlayerBar, formatTime } from './components/PlayerBar';
import { FullPlayerModal } from './components/FullPlayerModal';
import { ArtistDetailView } from './components/ArtistDetailView';
import { AlbumsView } from './components/AlbumsView';
import { SettingsView } from './components/SettingsView';

const THEME_STORAGE_KEY = 'baysic_theme_v1';
const FAV_STORAGE_KEY = 'baysic_favorites_v1';
const RECENT_STORAGE_KEY = 'baysic_recent_v1';

const COUNTRY_LABEL: Record<SongCategory, string> = {
  INDONESIA: 'Indonesia',
  KOREA: 'Korea',
  JEPANG: 'Jepang',
  THAILAND: 'Thailand',
  CHINA: 'China',
  FILIPHINA: 'Filiphina',
  PORTUGIS: 'Portugis',
  INGGRIS: 'Inggris',
};

function loadInitialTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (
      saved === 'coklat' ||
      saved === 'hijau' ||
      saved === 'biru' ||
      saved === 'hitam-putih' ||
      saved === 'merah-hitam'
    ) {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'coklat';
}

function loadStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [stage, setStage] = useState<'splash' | 'login' | 'app'>('splash');
  const [theme, setTheme] = useState<ThemeId>(loadInitialTheme);
  const [user, setUser] = useState<UserAccount | null>(null);

  // Navigation history for circular Back / Forward arrows
  const [navHistory, setNavHistory] = useState<NavView[]>([{ type: 'home' }]);
  const [navIndex, setNavIndex] = useState(0);
  const currentView = navHistory[navIndex] || { type: 'home' };

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryTab>('SEMUA');
  const [searchQuery, setSearchQuery] = useState('');

  // Library state
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadStringArray(FAV_STORAGE_KEY));
  const [recentIds, setRecentIds] = useState<string[]>(() => loadStringArray(RECENT_STORAGE_KEY));

  // Audio playback state
  const [currentSong, setCurrentSong] = useState<Song | null>(TRENDING_SONGS[0] || ALL_SONGS[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [realDuration, setRealDuration] = useState<number>(TRENDING_SONGS[0]?.duration || 200);
  const [exactLyrics, setExactLyrics] = useState<LyricLine[] | null>(null);
  const [isLoadingLyrics, setIsLoadingLyrics] = useState(false);
  const [fullPlayerOpen, setFullPlayerOpen] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [volume, setVolume] = useState(0.8);

  const tokens = THEMES[theme];
  const favoritesSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const allAlbums = useMemo(() => getAllAlbums(), []);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }

    // Update browser tab favicon background dynamically to match active theme
    const bgByTheme: Record<ThemeId, [string, string]> = {
      coklat: ['#5A341E', '#2A160B'],
      hijau: ['#1D5438', '#0B2316'],
      biru: ['#135487', '#08243E'],
      'hitam-putih': ['#27272A', '#09090B'],
      'merah-hitam': ['#6B1218', '#1A0306'],
    };
    const [c1, c2] = bgByTheme[theme];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><defs><linearGradient id="bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient><linearGradient id="arc" x1="10" y1="12" x2="54" y2="34" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#E09356"/><stop offset="25%" stop-color="#42D483"/><stop offset="52%" stop-color="#38BDF8"/><stop offset="76%" stop-color="#F4F4F5"/><stop offset="100%" stop-color="#EF4444"/></linearGradient><linearGradient id="cl" x1="10" y1="28" x2="21" y2="50" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#E89B5E"/><stop offset="55%" stop-color="#2FA866"/><stop offset="100%" stop-color="#14532D"/></linearGradient><linearGradient id="cr" x1="43" y1="28" x2="54" y2="50" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#38BDF8"/><stop offset="55%" stop-color="#DC2626"/><stop offset="100%" stop-color="#450A0A"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#bg)"/><rect x="2" y="2" width="60" height="60" rx="14" stroke="url(#arc)" stroke-width="2" opacity="0.8"/><path d="M12.5 34.5C12.5 21.8 21.2 11.5 32 11.5C42.8 11.5 51.5 21.8 51.5 34.5" stroke="url(#arc)" stroke-width="4.6" stroke-linecap="round"/><g transform="rotate(-7 15.5 39.5)"><rect x="10" y="30" width="10.5" height="19.5" rx="5.25" fill="url(#cl)" stroke="#FFF" stroke-width="1.5"/></g><g transform="rotate(7 48.5 39.5)"><rect x="43.5" y="30" width="10.5" height="19.5" rx="5.25" fill="url(#cr)" stroke="#FFF" stroke-width="1.5"/></g><path d="M23.5 39.5C25.2 39.5 26.2 33 28 33C29.8 33 30.2 44.5 32 44.5C33.8 44.5 34.4 30.5 36.2 30.5C38 30.5 38.8 39.5 40.5 39.5" stroke="url(#arc)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (iconLink) {
      iconLink.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // ignore
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentIds));
    } catch {
      // ignore
    }
  }, [recentIds]);

  const navStateRef = useRef({
    stage,
    fullPlayerOpen,
    sidebarOpen,
    navIndex,
  });
  navStateRef.current = { stage, fullPlayerOpen, sidebarOpen, navIndex };

  useEffect(() => {
    if (stage !== 'app') return;
    const handlePopState = () => {
      const cur = navStateRef.current;
      if (cur.stage !== 'app') return;
      if (cur.fullPlayerOpen) {
        setFullPlayerOpen(false);
        return;
      }
      if (cur.sidebarOpen) {
        setSidebarOpen(false);
        return;
      }
      if (cur.navIndex > 0) {
        setNavIndex((i) => Math.max(0, i - 1));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [stage]);

  const openSidebar = useCallback(() => {
    setSidebarOpen(true);
    try {
      window.history.pushState({ baysicModal: 'sidebar' }, '');
    } catch {
      // ignore
    }
  }, []);

  const closeSidebar = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  const openFullPlayer = useCallback(() => {
    setFullPlayerOpen(true);
    try {
      window.history.pushState({ baysicModal: 'player' }, '');
    } catch {
      // ignore
    }
  }, []);

  const closeFullPlayer = useCallback(() => {
    setFullPlayerOpen(false);
    try {
      if (window.history.state?.baysicModal === 'player') {
        window.history.back();
      }
    } catch {
      // ignore
    }
  }, []);

  const navigateTo = useCallback((view: NavView) => {
    setNavHistory((prev) => {
      const sliced = prev.slice(0, navIndex + 1);
      const next = [...sliced, view];
      setNavIndex(next.length - 1);
      return next;
    });
    try {
      window.history.pushState({ baysicNav: true }, '');
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [navIndex]);

  const handleBack = useCallback(() => {
    if (navIndex > 0) {
      setNavIndex((i) => i - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [navIndex]);

  const handleForward = useCallback(() => {
    if (navIndex < navHistory.length - 1) {
      setNavIndex((i) => i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [navIndex, navHistory.length]);

  const recordRecent = useCallback((songId: string) => {
    setRecentIds((prev) => [songId, ...prev.filter((id) => id !== songId)].slice(0, 40));
  }, []);

  const playSong = useCallback(
    (song: Song) => {
      if (currentSong?.id === song.id) {
        if (isPlaying) {
          audioEngine.pause();
          setIsPlaying(false);
        } else {
          audioEngine.resume();
          setIsPlaying(true);
        }
        return;
      }
      setCurrentSong(song);
      setCurrentTime(0);
      setRealDuration(song.duration);
      setIsPlaying(true);
      recordRecent(song.id);
      void audioEngine.play(song, 0);
    },
    [currentSong, isPlaying, recordRecent]
  );

  // Active playlist queue based on current filter/view
  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_SONGS.filter((song) => {
      if (activeCategory === 'TRENDING') {
        if (typeof song.trendingRank !== 'number') return false;
      } else if (activeCategory !== 'SEMUA') {
        if (song.category !== activeCategory) return false;
      }
      if (q) {
        const matchTitle = song.title.toLowerCase().includes(q);
        const matchArtist = song.artistName.toLowerCase().includes(q);
        const matchAlbum = song.album.toLowerCase().includes(q);
        return matchTitle || matchArtist || matchAlbum;
      }
      return true;
    });
  }, [activeCategory, searchQuery]);

  const activeQueue = useMemo(() => {
    if (activeCategory === 'TRENDING' && !searchQuery.trim()) {
      return TRENDING_SONGS;
    }
    return filteredSongs.length > 0 ? filteredSongs : ALL_SONGS;
  }, [activeCategory, filteredSongs, searchQuery]);

  const handleNext = useCallback(() => {
    if (!currentSong || activeQueue.length === 0) return;
    if (repeat) {
      setCurrentTime(0);
      setIsPlaying(true);
      void audioEngine.play(currentSong, 0);
      return;
    }
    if (shuffle) {
      const randIdx = Math.floor(Math.random() * activeQueue.length);
      const nextSong = activeQueue[randIdx];
      setCurrentSong(nextSong);
      setCurrentTime(0);
      setRealDuration(nextSong.duration);
      setIsPlaying(true);
      recordRecent(nextSong.id);
      void audioEngine.play(nextSong, 0);
      return;
    }
    const idx = activeQueue.findIndex((s) => s.id === currentSong.id);
    const nextSong = activeQueue[(idx + 1) % activeQueue.length];
    setCurrentSong(nextSong);
    setCurrentTime(0);
    setRealDuration(nextSong.duration);
    setIsPlaying(true);
    recordRecent(nextSong.id);
    void audioEngine.play(nextSong, 0);
  }, [activeQueue, currentSong, recordRecent, repeat, shuffle]);

  const handlePrev = useCallback(() => {
    if (!currentSong || activeQueue.length === 0) return;
    if (currentTime > 3) {
      audioEngine.seek(0);
      setCurrentTime(0);
      return;
    }
    const idx = activeQueue.findIndex((s) => s.id === currentSong.id);
    const prevIdx = idx <= 0 ? activeQueue.length - 1 : idx - 1;
    const prevSong = activeQueue[prevIdx];
    setCurrentSong(prevSong);
    setCurrentTime(0);
    setRealDuration(prevSong.duration);
    setIsPlaying(true);
    recordRecent(prevSong.id);
    void audioEngine.play(prevSong, 0);
  }, [activeQueue, currentSong, currentTime, recordRecent]);

  const lyricsSongIdRef = useRef<string | null>(null);
  const bucketedDuration = Math.round(realDuration / 4) * 4;

  // Fetch millisecond-accurate LRC synced lyrics matching the playing song & exact audio duration
  useEffect(() => {
    if (!currentSong) {
      lyricsSongIdRef.current = null;
      setExactLyrics(null);
      return;
    }
    let cancelled = false;
    const isNewSong = lyricsSongIdRef.current !== currentSong.id;
    lyricsSongIdRef.current = currentSong.id;
    if (isNewSong) {
      setExactLyrics(null);
      setIsLoadingLyrics(true);
    }
    void resolveSyncedLyrics(currentSong, realDuration).then((lines) => {
      if (!cancelled) {
        if (lines.length > 0) {
          setExactLyrics(lines);
        } else if (isNewSong) {
          setExactLyrics(null);
        }
        setIsLoadingLyrics(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [currentSong, bucketedDuration]);

  // Wire audio engine callbacks (including background MediaSession Next/Prev)
  useEffect(() => {
    audioEngine.setCallbacks({
      onTimeUpdate: (t) => setCurrentTime(t),
      onDurationUpdate: (d) => setRealDuration(d),
      onTrackEnded: () => handleNext(),
      onPlayStateChange: (playing) => setIsPlaying(playing),
      onLoadingChange: (loading) => setIsLoadingAudio(loading),
      onNext: handleNext,
      onPrev: handlePrev,
    });
  }, [handleNext, handlePrev]);

  const togglePlay = useCallback(() => {
    if (!currentSong) return;
    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
    } else {
      if (currentTime === 0 && audioEngine.getCurrentTime() === 0) {
        void audioEngine.play(currentSong, 0);
        recordRecent(currentSong.id);
      } else {
        audioEngine.resume();
      }
      setIsPlaying(true);
    }
  }, [currentSong, currentTime, isPlaying, recordRecent]);

  const handleSeek = useCallback((sec: number) => {
    setCurrentTime(sec);
    audioEngine.seek(sec);
  }, []);

  const handleToggleFavorite = useCallback((songId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(songId) ? prev.filter((id) => id !== songId) : [songId, ...prev]
    );
  }, []);

  const handleChangeVolume = useCallback((vol: number) => {
    setVolume(vol);
    audioEngine.setVolume(vol);
  }, []);

  const filteredArtists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ARTISTS.filter((artist) => {
      if (activeCategory !== 'SEMUA' && activeCategory !== 'TRENDING') {
        if (artist.category !== activeCategory) return false;
      }
      if (q) {
        return artist.name.toLowerCase().includes(q);
      }
      return true;
    });
  }, [activeCategory, searchQuery]);

  const handleLogout = () => {
    audioEngine.stop();
    setIsPlaying(false);
    setUser(null);
    setNavHistory([{ type: 'home' }]);
    setNavIndex(0);
    setStage('login');
  };

  if (stage === 'splash') {
    return <SplashScreen theme={theme} onFinish={() => setStage('login')} />;
  }

  if (stage === 'login' || !user) {
    return (
      <LoginPage
        theme={theme}
        onChangeTheme={setTheme}
        onLoginSuccess={(account) => {
          setUser(account);
          setStage('app');
        }}
      />
    );
  }

  const favoriteSongs = favoriteIds
    .map((id) => SONG_MAP.get(id))
    .filter((s): s is Song => Boolean(s));
  const recentSongs = recentIds
    .map((id) => SONG_MAP.get(id))
    .filter((s): s is Song => Boolean(s));

  const renderSongRowList = (songs: Song[], emptyText: string) => {
    if (songs.length === 0) {
      return (
        <div className={`rounded-3xl ${tokens.surfaceBg} border ${tokens.borderSubtle} p-8 text-center text-sm ${tokens.textMuted}`}>
          {emptyText}
        </div>
      );
    }

    return (
      <div className={`rounded-3xl ${tokens.surfaceBg} border ${tokens.borderSubtle} divide-y divide-white/10 overflow-hidden`}>
        {songs.map((song, idx) => {
          const active = currentSong?.id === song.id;
          const fav = favoritesSet.has(song.id);
          return (
            <div
              key={song.id}
              className={`flex items-center gap-3 sm:gap-4 px-3.5 sm:px-5 py-3 transition-colors ${
                active ? tokens.accentSoftBg : tokens.surfaceHover
              }`}
            >
              <span className={`w-6 text-center text-xs font-mono-nums ${tokens.textMuted} shrink-0 hidden sm:inline`}>
                {idx + 1}
              </span>

              <button
                type="button"
                onClick={() => playSong(song)}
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

              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => playSong(song)}
                  className={`block w-full text-left font-display text-sm font-semibold truncate hover:underline ${
                    active ? tokens.accentText : tokens.textPrimary
                  }`}
                >
                  {song.title} {song.feat ? <span className="font-normal opacity-80">{song.feat}</span> : null}
                </button>
                <div className={`text-xs truncate flex items-center gap-1.5 mt-0.5 ${tokens.textSecondary}`}>
                  <button
                    type="button"
                    onClick={() => navigateTo({ type: 'artist', artistId: song.artistId })}
                    className="hover:underline font-medium truncate"
                  >
                    {song.artistName}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span className="truncate opacity-80">{song.album}</span>
                  <span aria-hidden="true" className="hidden md:inline">·</span>
                  <span className="hidden md:inline opacity-75">{song.category}</span>
                </div>
              </div>

              <span className={`text-xs font-mono-nums ${tokens.textMuted} shrink-0`}>
                {formatTime(song.duration)}
              </span>

              <button
                type="button"
                onClick={() => handleToggleFavorite(song.id)}
                aria-label={fav ? 'Hapus dari favorit' : 'Tambah ke favorit'}
                className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-black/20 shrink-0"
              >
                <Heart className={`w-4 h-4 ${fav ? 'fill-rose-400 text-rose-400' : tokens.textMuted}`} />
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col relative pb-28">
      {!fullPlayerOpen && <AnimatedThemeBackground theme={theme} />}

      {/* Top Sticky App Bar */}
      <header className={`sticky top-0 z-40 border-b ${tokens.borderSubtle} ${tokens.headerBg}`}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-3">
          {/* Left: Hamburger + Thematic Music Emblem & Brand Wordmark */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={openSidebar}
              aria-label="Buka menu navigasi"
              className={`w-10 h-10 rounded-xl bg-black/25 border ${tokens.borderSubtle} flex items-center justify-center ${tokens.surfaceHover} ${tokens.textPrimary} transition-colors`}
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => navigateTo({ type: 'home' })}
              className="flex items-center gap-2.5 group text-left whitespace-nowrap shrink-0"
            >
              <span
                className={`relative w-10 h-10 rounded-xl ${tokens.heroBannerBg} ${tokens.accentGlow} flex items-center justify-center border ${tokens.borderSubtle} shadow-md transition-transform group-hover:scale-105 overflow-hidden`}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 opacity-35 animate-pulse pointer-events-none"
                  style={{
                    background:
                      'conic-gradient(from 0deg, #E09356, #42D483, #38BDF8, #F4F4F5, #EF4444, #E09356)',
                    WebkitMaskImage: 'radial-gradient(circle, black 25%, transparent 72%)',
                    maskImage: 'radial-gradient(circle, black 25%, transparent 72%)',
                  }}
                />
                <BaysicHeadphoneLogo className="relative z-10 w-7 h-7" animated />
              </span>
              <span className="flex flex-col leading-tight">
                <span className={`font-display text-base sm:text-lg font-extrabold tracking-tight ${tokens.textPrimary}`}>
                  Baysic Music
                </span>
                <span className={`text-[10px] font-medium ${tokens.accentText} hidden sm:block`}>
                  {tokens.label}
                </span>
              </span>
            </button>
          </div>

          {/* Right on mobile: User Initials Avatar + First Name Badge */}
          <div className="flex items-center gap-2 md:order-3 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo({ type: 'settings' })}
              title={`${user.name} (${user.email})`}
              className={`flex items-center gap-2 pl-1 pr-1 sm:pr-3 py-1 rounded-full bg-black/25 border ${tokens.borderSubtle} ${tokens.surfaceHover} transition-colors`}
            >
              <span
                className={`w-9 h-9 rounded-full ${tokens.avatarBg} ${tokens.avatarText} flex items-center justify-center font-display font-bold text-xs shadow-md border border-white/25`}
              >
                {user.initials}
              </span>
              <span className={`hidden sm:inline text-xs font-display font-bold ${tokens.textPrimary}`}>
                {user.name.split(' ')[0]}
              </span>
            </button>
          </div>

          {/* Center: Real-time Search Bar */}
          <div className="w-full md:flex-1 md:max-w-md md:order-2">
            <div className="relative">
              <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${tokens.textMuted}`} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (currentView.type !== 'home') {
                    navigateTo({ type: 'home' });
                  }
                }}
                placeholder="Cari judul lagu, nama artis, atau album..."
                className={`w-full h-11 pl-10 pr-10 rounded-xl bg-black/25 border ${tokens.borderSubtle} text-sm ${tokens.textPrimary} placeholder:text-white/45 focus:outline-none focus:ring-2 ${tokens.accentRing}`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center ${tokens.textMuted} hover:text-white`}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Category Filter Tabs (Strictly Ordered: SEMUA, TRENDING, INDONESIA, KOREA, THAILAND, FILIPHINA, INGGRIS) */}
        {currentView.type === 'home' && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {CATEGORY_TABS.map((tab) => {
              const active = activeCategory === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveCategory(tab)}
                  className={`px-4 py-2 rounded-xl text-xs font-display font-bold tracking-wide whitespace-nowrap shrink-0 transition-all min-h-[38px] ${
                    active
                      ? `${tokens.accentBg} text-white shadow-md`
                      : `bg-black/20 border ${tokens.borderSubtle} ${tokens.textSecondary} ${tokens.surfaceHover}`
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Sidebar Hamburger Menu */}
      <SidebarDrawer
        isOpen={sidebarOpen}
        theme={theme}
        user={user}
        currentView={currentView}
        favoritesCount={favoriteSongs.length}
        recentCount={recentSongs.length}
        onClose={closeSidebar}
        onNavigate={navigateTo}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-8">
        {currentView.type === 'home' && (
          <>
            {/* Theme-Distinct Curated Welcome Hero (shown on SEMUA when not searching) */}
            {activeCategory === 'SEMUA' && !searchQuery.trim() && (
              <section
                className={`relative overflow-hidden ${tokens.cardRadius} ${tokens.heroBannerBg} border ${tokens.borderSubtle} p-5 sm:p-7`}
              >
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-2 max-w-2xl">
                    <h1 className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${tokens.textPrimary}`}>
                      Selamat mendengarkan, {user.name.split(' ')[0]}
                    </h1>
                    <p className={`text-xs sm:text-sm leading-relaxed ${tokens.textSecondary}`}>
                      Jelajahi {ALL_SONGS.length} lagu pilihan dan {ARTISTS.length} artis lintas negara dengan lirik tersinkronisasi presisi.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {TRENDING_SONGS[0] && (
                      <button
                        type="button"
                        onClick={() => playSong(TRENDING_SONGS[0])}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl ${tokens.accentBg} ${tokens.accentBgHover} ${tokens.accentGlow} text-white text-xs sm:text-sm font-display font-bold transition-transform active:scale-95 min-h-[42px]`}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Putar TRENDING #1</span>
                      </button>
                    )}
                    <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-black/30 border border-white/10">
                      {([
                        { id: 'coklat', label: 'Coklat', icon: <Mountain className="w-3.5 h-3.5" /> },
                        { id: 'hijau', label: 'Hijau', icon: <Flower2 className="w-3.5 h-3.5" /> },
                        { id: 'biru', label: 'Biru', icon: <Waves className="w-3.5 h-3.5" /> },
                        { id: 'hitam-putih', label: 'Hitam Putih', icon: <Flag className="w-3.5 h-3.5" /> },
                        { id: 'merah-hitam', label: 'Merah Hitam', icon: <Skull className="w-3.5 h-3.5" /> },
                      ] as Array<{ id: ThemeId; label: string; icon: React.ReactNode }>).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTheme(item.id)}
                          aria-label={`Aktifkan ${item.label}`}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-display font-bold transition-all min-h-[32px] ${
                            theme === item.id
                              ? `${tokens.accentBg} text-white shadow`
                              : `${tokens.textSecondary} hover:bg-white/10`
                          }`}
                        >
                          {item.icon}
                          <span className="hidden sm:inline">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* TRENDING 1-10 Section (shown on SEMUA when not searching, and always on TRENDING tab) */}
            {(activeCategory === 'TRENDING' || (activeCategory === 'SEMUA' && !searchQuery.trim())) && (
              <section>
                <div className="flex items-end justify-between gap-4 mb-4">
                  <div>
                    <div className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-display font-bold mb-1 ${tokens.accentText}`}>
                      <Flame className="w-4 h-4" />
                      <span>Peringkat Populer Terkini</span>
                    </div>
                    <h2 className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${tokens.textPrimary}`}>
                      TRENDING #1 – #10
                    </h2>
                  </div>
                  {activeCategory === 'SEMUA' && (
                    <button
                      type="button"
                      onClick={() => setActiveCategory('TRENDING')}
                      className={`text-xs font-semibold ${tokens.accentText} hover:underline whitespace-nowrap shrink-0 min-h-[36px]`}
                    >
                      Lihat Peringkat Penuh
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {TRENDING_SONGS.map((song) => (
                    <TrendingCard
                      key={song.id}
                      song={song}
                      rank={song.trendingRank!}
                      theme={theme}
                      isCurrent={currentSong?.id === song.id}
                      isPlaying={isPlaying}
                      isFavorite={favoritesSet.has(song.id)}
                      onPlay={playSong}
                      onOpenArtist={(artistId) => navigateTo({ type: 'artist', artistId })}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Artists Showcase (hidden only on TRENDING tab unless searching) */}
            {(activeCategory !== 'TRENDING' || searchQuery.trim().length > 0) &&
              filteredArtists.length > 0 && (
                <section>
                  <div className="flex items-baseline justify-between mb-4">
                    <h2 className={`font-display text-xl sm:text-2xl font-extrabold tracking-tight ${tokens.textPrimary}`}>
                      Artis & Grup Pilihan ({filteredArtists.length})
                    </h2>
                    <span className={`text-xs ${tokens.textMuted}`}>
                      Ketuk artis untuk membuka daftar lengkap
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 sm:gap-4">
                    {filteredArtists.map((artist) => (
                      <button
                        key={artist.id}
                        type="button"
                        onClick={() => navigateTo({ type: 'artist', artistId: artist.id })}
                        className={`p-2.5 rounded-2xl ${tokens.surfaceBg} border ${tokens.borderSubtle} ${tokens.surfaceHover} flex flex-col items-center text-center transition-transform hover:-translate-y-0.5`}
                      >
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border border-white/20 shadow-md mb-2">
                          <ArtistAvatar artist={artist} />
                        </div>
                        <div className={`font-display text-xs font-bold line-clamp-1 w-full ${tokens.textPrimary}`}>
                          {artist.name}
                        </div>
                        <div className={`text-[10px] mt-0.5 truncate w-full ${tokens.textMuted}`}>
                          {artist.isGroup ? 'Grup/Band' : 'Solo'} · {COUNTRY_LABEL[artist.category]}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

            {/* Songs List */}
            {activeCategory !== 'TRENDING' && (
              <section>
                <div className="flex items-baseline justify-between mb-4">
                  <h2 className={`font-display text-xl sm:text-2xl font-extrabold tracking-tight ${tokens.textPrimary}`}>
                    {searchQuery.trim()
                      ? `Hasil Pencarian (${filteredSongs.length} Lagu)`
                      : activeCategory === 'SEMUA'
                      ? `Semua Koleksi Lagu (${filteredSongs.length})`
                      : `Lagu Kategori ${activeCategory} (${filteredSongs.length})`}
                  </h2>
                </div>

                {renderSongRowList(
                  filteredSongs,
                  'Tidak ada lagu atau artis yang cocok dengan pencarian Anda.'
                )}
              </section>
            )}
          </>
        )}

        {currentView.type === 'artist' && (() => {
          const artist = ARTIST_MAP.get(currentView.artistId);
          if (!artist) {
            return <div className={tokens.textMuted}>Artis tidak ditemukan.</div>;
          }
          const artistSongs = ALL_SONGS.filter((s) => s.artistId === artist.id);
          return (
            <ArtistDetailView
              artist={artist}
              songs={artistSongs}
              theme={theme}
              currentSongId={currentSong?.id ?? null}
              isPlaying={isPlaying}
              favorites={favoritesSet}
              onPlaySong={playSong}
              onToggleFavorite={handleToggleFavorite}
              onOpenAlbum={(albumTitle, artistId) =>
                navigateTo({ type: 'album-detail', albumTitle, artistId })
              }
            />
          );
        })()}

        {currentView.type === 'albums' && (
          <AlbumsView
            albums={allAlbums}
            theme={theme}
            onOpenAlbum={(albumTitle, artistId) =>
              navigateTo({ type: 'album-detail', albumTitle, artistId })
            }
          />
        )}

        {currentView.type === 'album-detail' && (() => {
          const albumSongs = ALL_SONGS.filter(
            (s) => s.album === currentView.albumTitle && s.artistId === currentView.artistId
          );
          const first = albumSongs[0];
          if (!first) return <div className={tokens.textMuted}>Album tidak ditemukan.</div>;
          return (
            <div className="space-y-6">
              <div className={`rounded-3xl ${tokens.surfaceBg} border ${tokens.borderSubtle} p-5 sm:p-7 flex flex-col sm:flex-row items-center sm:items-end gap-6`}>
                <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl overflow-hidden shadow-2xl border border-white/15 shrink-0">
                  <CoverArt song={first} />
                </div>
                <div className="text-center sm:text-left">
                  <div className={`inline-flex items-center gap-1.5 text-xs ${tokens.textMuted} mb-1`}>
                    <Disc className="w-3.5 h-3.5" />
                    <span>Album · {first.year}</span>
                  </div>
                  <h2 className={`font-display text-3xl font-extrabold ${tokens.textPrimary}`}>
                    {first.album}
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigateTo({ type: 'artist', artistId: first.artistId })}
                    className={`mt-1 text-sm font-semibold ${tokens.accentText} hover:underline`}
                  >
                    {first.artistName}
                  </button>
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => playSong(first)}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl ${tokens.accentBg} ${tokens.accentBgHover} text-white text-sm font-semibold shadow-lg min-h-[44px]`}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Putar Album</span>
                    </button>
                  </div>
                </div>
              </div>
              {renderSongRowList(albumSongs, 'Belum ada lagu di album ini.')}
            </div>
          );
        })()}

        {currentView.type === 'favorites' && (
          <div className="space-y-5">
            <div>
              <h2 className={`font-display text-2xl font-extrabold ${tokens.textPrimary}`}>
                Lagu Favorit
              </h2>
              <p className={`text-sm mt-1 ${tokens.textSecondary}`}>
                Daftar lagu pilihan yang Anda tandai dengan hati
              </p>
            </div>
            {renderSongRowList(
              favoriteSongs,
              'Belum ada lagu favorit. Ketuk ikon hati pada lagu mana pun untuk menyimpannya di sini.'
            )}
          </div>
        )}

        {currentView.type === 'recent' && (
          <div className="space-y-5">
            <div>
              <h2 className={`font-display text-2xl font-extrabold ${tokens.textPrimary}`}>
                Terakhir Diputar
              </h2>
              <p className={`text-sm mt-1 ${tokens.textSecondary}`}>
                Riwayat lagu yang baru saja Anda dengarkan
              </p>
            </div>
            {renderSongRowList(
              recentSongs,
              'Belum ada riwayat pemutaran. Putar salah satu lagu untuk melihatnya di sini.'
            )}
          </div>
        )}

        {currentView.type === 'settings' && (
          <SettingsView theme={theme} user={user} onChangeTheme={setTheme} onLogout={handleLogout} />
        )}

        {/* Clean footer with clickable blue web link */}
        <footer className="pt-6 pb-4 border-t border-white/10 text-center text-xs space-y-1">
          <div className={tokens.textMuted}>
            Baysic Music — Pemutar Musik Web Responsif
          </div>
          <div>
            <a
              href="https://baysicmusic.web.app/index.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 underline font-medium"
            >
              https://baysicmusic.web.app/index.html
            </a>
          </div>
        </footer>
      </main>

      {/* Persistent Bottom-Right Floating Thematic Navigation Arrows above PlayerBar */}
      <div
        className={`fixed right-3 sm:right-6 z-30 transition-all ${
          currentSong ? 'bottom-[88px] sm:bottom-[94px]' : 'bottom-4'
        }`}
      >
        <div className="p-1.5 rounded-full bg-black/35 backdrop-blur-md border border-white/10 shadow-xl">
          <ThematicNavArrows
            theme={theme}
            canGoBack={navIndex > 0}
            canGoForward={navIndex < navHistory.length - 1}
            onBack={handleBack}
            onForward={handleForward}
          />
        </div>
      </div>

      {/* Playful Foreground Animal Walking / Crawling / Jumping on top of PlayerBar */}
      <ThemePlayfulCritter theme={theme} hasPlayerBar={Boolean(currentSong)} />

      {/* Persistent Bottom Mini-Player */}
      {currentSong && (
        <PlayerBar
          song={currentSong}
          theme={theme}
          isPlaying={isPlaying}
          isLoading={isLoadingAudio}
          currentTime={currentTime}
          duration={realDuration}
          isFavorite={favoritesSet.has(currentSong.id)}
          onTogglePlay={togglePlay}
          onNext={handleNext}
          onPrev={handlePrev}
          onSeek={handleSeek}
          onToggleFavorite={handleToggleFavorite}
          onOpenFullPlayer={openFullPlayer}
        />
      )}

      {/* Official Audio Player DOM Host (non-zero non-negative z footprint for mobile/tablet background audio compatibility) */}
      <div
        aria-hidden="true"
        className="fixed bottom-24 right-2 w-[200px] h-[112px] opacity-[0.02] pointer-events-none z-0 overflow-hidden"
      >
        <div id="baysic-yt-host" />
      </div>

      {/* Full Screen Player & 0ms Synced Lyrics (1 unified page) */}
      {fullPlayerOpen && currentSong && (
        <FullPlayerModal
          song={currentSong}
          theme={theme}
          isPlaying={isPlaying}
          isLoading={isLoadingAudio}
          currentTime={currentTime}
          duration={realDuration}
          exactLyrics={exactLyrics}
          isLoadingLyrics={isLoadingLyrics}
          isFavorite={favoritesSet.has(currentSong.id)}
          shuffle={shuffle}
          repeat={repeat}
          volume={volume}
          onClose={closeFullPlayer}
          onTogglePlay={togglePlay}
          onNext={handleNext}
          onPrev={handlePrev}
          onSeek={handleSeek}
          onToggleFavorite={handleToggleFavorite}
          onToggleShuffle={() => setShuffle((s) => !s)}
          onToggleRepeat={() => setRepeat((r) => !r)}
          onChangeVolume={handleChangeVolume}
          onOpenArtist={(artistId) => {
            setFullPlayerOpen(false);
            navigateTo({ type: 'artist', artistId });
          }}
        />
      )}
    </div>
  );
}
