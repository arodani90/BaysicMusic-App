import { Song } from '../types/music';
import {
  getCachedCoverUrl,
  resolveDirectAudioStream,
  resolveSongCover,
  resolveYouTubeCandidates,
  YouTubeCandidate,
} from './mediaResolver';

interface YTPlayer {
  loadVideoById: (options: { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  setVolume: (volume: number) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    elementId: string,
    options: {
      height: string | number;
      width: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
    webkitAudioContext?: typeof AudioContext;
  }
}

export type TimeUpdateCallback = (currentTime: number) => void;
export type DurationUpdateCallback = (duration: number) => void;
export type TrackEndedCallback = () => void;
export type PlayStateCallback = (isPlaying: boolean) => void;
export type LoadingStateCallback = (isLoading: boolean) => void;

function createSilentWavDataUrl(): string {
  // 1-second 8kHz 8-bit unsigned mono PCM silence (sample value 128 = 0 amplitude)
  const sampleRate = 8000;
  const numSamples = 8000;
  const buffer = new ArrayBuffer(44 + numSamples);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples, true);
  new Uint8Array(buffer, 44).fill(128);

  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

const SILENT_WAV_URL = typeof window !== 'undefined' ? createSilentWavDataUrl() : '';

class BaysicAudioEngine {
  private ytPlayer: YTPlayer | null = null;
  private ytReady = false;
  private ytLoadingPromise: Promise<void> | null = null;
  private currentSong: Song | null = null;
  private candidates: YouTubeCandidate[] = [];
  private candidateIndex = 0;
  private isPlaying = false;
  private volume = 0.8;
  private rafId: number | null = null;
  private bgIntervalId: number | null = null;
  private resumeRetryTimers: number[] = [];
  private playRequestSeq = 0;
  private loadingNewTrack = false;

  private onTimeUpdate: TimeUpdateCallback | null = null;
  private onDurationUpdate: DurationUpdateCallback | null = null;
  private onTrackEnded: TrackEndedCallback | null = null;
  private onPlayStateChange: PlayStateCallback | null = null;
  private onLoadingChange: LoadingStateCallback | null = null;
  private onNextHandler: (() => void) | null = null;
  private onPrevHandler: (() => void) | null = null;

  private customAudioUrls = new Map<string, string>();
  // Single persistent HTMLAudioElement unlocked synchronously on user tap for background mobile/tablet playback
  private primaryAudio: HTMLAudioElement | null = null;
  private usingDirectAudio = false;
  private pendingStartOffset = 0;
  private lastKnownTime = 0;
  private lastDuration = 0;

  // Sub-second interpolation anchor for YouTube fallback
  private lastYtRawTime = 0;
  private lastYtRawWallMs = 0;

  // Dual keep-alive for YouTube fallback & session transition
  private keepAliveAudio: HTMLAudioElement | null = null;
  private keepAliveCtx: AudioContext | null = null;
  private keepAliveOsc: OscillatorNode | null = null;
  private keepAliveGain: GainNode | null = null;
  private userPaused = false;
  private visibilityBound = false;

  constructor() {
    this.bindVisibilitySync();
  }

  private ensurePrimaryAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.primaryAudio) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.setAttribute('playsinline', '');
      audio.setAttribute('webkit-playsinline', '');
      audio.volume = this.volume;

      audio.addEventListener('loadedmetadata', () => {
        if (!this.usingDirectAudio || !this.currentSong) return;
        if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 10) {
          this.lastDuration = audio.duration;
          this.onDurationUpdate?.(audio.duration);
        }
        if (this.pendingStartOffset > 0.5 && audio.duration > this.pendingStartOffset) {
          audio.currentTime = this.pendingStartOffset;
        }
        this.pendingStartOffset = 0;
      });

      audio.addEventListener('playing', () => {
        if (!this.usingDirectAudio || !this.currentSong) return;
        this.loadingNewTrack = false;
        this.isPlaying = true;
        this.userPaused = false;
        this.onLoadingChange?.(false);
        this.onPlayStateChange?.(true);
        this.syncMediaPlaybackState(true);
        this.stopKeepAliveAudioOnly();
        this.startLoops();
      });

      audio.addEventListener('waiting', () => {
        if (!this.usingDirectAudio || !this.currentSong) return;
        this.onLoadingChange?.(true);
      });

      audio.addEventListener('canplay', () => {
        if (!this.usingDirectAudio || !this.currentSong) return;
        this.onLoadingChange?.(false);
      });

      audio.addEventListener('pause', () => {
        if (!this.usingDirectAudio || !this.currentSong) return;
        if (audio.ended) return;
        if (this.userPaused) {
          this.isPlaying = false;
          this.onPlayStateChange?.(false);
          this.syncMediaPlaybackState(false);
          this.stopLoops();
        }
      });

      audio.addEventListener('ended', () => {
        if (!this.usingDirectAudio || !this.currentSong) return;
        this.isPlaying = false;
        this.onLoadingChange?.(false);
        this.onPlayStateChange?.(false);
        this.syncMediaPlaybackState(false);
        this.stopLoops();
        this.onTrackEnded?.();
      });

      audio.addEventListener('error', () => {
        if (!this.usingDirectAudio || !this.currentSong) return;
        const song = this.currentSong;
        const resumeAt = this.lastKnownTime;
        const seq = this.playRequestSeq;
        this.usingDirectAudio = false;
        void this.playViaYouTube(song, resumeAt, seq);
      });

      this.primaryAudio = audio;
    }
    return this.primaryAudio;
  }

  private clearResumeRetries() {
    for (const id of this.resumeRetryTimers) {
      window.clearTimeout(id);
    }
    this.resumeRetryTimers = [];
  }

  private enforceBackgroundPlayback() {
    if (!this.currentSong || this.userPaused || !this.isPlaying || this.loadingNewTrack) return;
    this.syncMediaPlaybackState(true);

    if (this.usingDirectAudio && this.primaryAudio) {
      if (this.primaryAudio.paused && !this.primaryAudio.ended) {
        void this.primaryAudio.play().catch(() => {});
      }
      return;
    }

    this.startBackgroundKeepAlive();
    if (this.ytPlayer && this.ytReady && window.YT) {
      try {
        const st = this.ytPlayer.getPlayerState();
        if (st !== window.YT.PlayerState.PLAYING && st !== window.YT.PlayerState.BUFFERING) {
          this.ytPlayer.playVideo();
        }
      } catch {
        // ignore
      }
    }
  }

  private bindVisibilitySync() {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;

    const handleLifecycleSwitch = () => {
      if (!this.currentSong) return;
      if (this.isPlaying && !this.userPaused) {
        this.enforceBackgroundPlayback();
        window.setTimeout(() => this.enforceBackgroundPlayback(), 150);
        window.setTimeout(() => this.enforceBackgroundPlayback(), 500);
      }
      if (!document.hidden && this.isPlaying) {
        const t = this.getCurrentTime();
        this.onTimeUpdate?.(t);
        this.syncMediaPosition(t);
      }
    };

    document.addEventListener('visibilitychange', handleLifecycleSwitch);
    window.addEventListener('pagehide', handleLifecycleSwitch);
    window.addEventListener('blur', handleLifecycleSwitch);
    window.addEventListener('focus', handleLifecycleSwitch);
  }

  private startBackgroundKeepAlive() {
    if (typeof window === 'undefined') return;

    if (!this.usingDirectAudio) {
      try {
        if (!this.keepAliveAudio && SILENT_WAV_URL) {
          const audio = new Audio(SILENT_WAV_URL);
          audio.loop = true;
          audio.preload = 'auto';
          audio.volume = 0.01;
          audio.setAttribute('playsinline', '');
          audio.setAttribute('webkit-playsinline', '');
          this.keepAliveAudio = audio;
        }
        if (this.keepAliveAudio && this.keepAliveAudio.paused) {
          void this.keepAliveAudio.play().catch(() => {});
        }
      } catch {
        // ignore
      }
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.keepAliveCtx) {
        this.keepAliveCtx = new AudioCtx();
      }
      if (this.keepAliveCtx.state === 'suspended') {
        void this.keepAliveCtx.resume();
      }
      if (!this.keepAliveOsc) {
        const osc = this.keepAliveCtx.createOscillator();
        const gain = this.keepAliveCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 20;
        gain.gain.value = 0.00001;
        osc.connect(gain);
        gain.connect(this.keepAliveCtx.destination);
        osc.start();
        this.keepAliveOsc = osc;
        this.keepAliveGain = gain;
      }
    } catch {
      // ignore
    }
  }

  private stopKeepAliveAudioOnly() {
    try {
      if (this.keepAliveAudio && !this.keepAliveAudio.paused) {
        this.keepAliveAudio.pause();
      }
    } catch {
      // ignore
    }
  }

  private stopBackgroundKeepAlive() {
    this.clearResumeRetries();
    this.stopKeepAliveAudioOnly();
    try {
      if (this.keepAliveOsc) {
        this.keepAliveOsc.stop();
        this.keepAliveOsc.disconnect();
        this.keepAliveOsc = null;
      }
      if (this.keepAliveGain) {
        this.keepAliveGain.disconnect();
        this.keepAliveGain = null;
      }
    } catch {
      // ignore
    }
  }

  private updateMediaSession(song: Song, coverUrl?: string) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const art = coverUrl || getCachedCoverUrl(song.id);
      const artwork: MediaImage[] = art
        ? [
            { src: art, sizes: '512x512', type: 'image/jpeg' },
            { src: art, sizes: '256x256', type: 'image/jpeg' },
          ]
        : [];
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song.title,
        artist: song.feat ? `${song.artistName} ${song.feat}` : song.artistName,
        album: song.album,
        artwork,
      });

      navigator.mediaSession.setActionHandler('play', () => this.resume());
      navigator.mediaSession.setActionHandler('pause', () => this.pause());
      navigator.mediaSession.setActionHandler('previoustrack', () => this.onPrevHandler?.());
      navigator.mediaSession.setActionHandler('nexttrack', () => this.onNextHandler?.());
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        const offset = details.seekOffset || 10;
        this.seek(Math.max(0, this.getCurrentTime() - offset));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        const offset = details.seekOffset || 10;
        const max = this.lastDuration > 0 ? this.lastDuration : song.duration;
        this.seek(Math.min(max, this.getCurrentTime() + offset));
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          this.seek(details.seekTime);
        }
      });
    } catch {
      // ignore
    }
  }

  private syncMediaPlaybackState(playing: boolean) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    } catch {
      // ignore
    }
  }

  private syncMediaPosition(positionSeconds: number) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const dur = this.lastDuration > 0 ? this.lastDuration : this.currentSong?.duration || 0;
      if (dur > 0 && navigator.mediaSession.setPositionState) {
        navigator.mediaSession.setPositionState({
          duration: dur,
          playbackRate: 1,
          position: Math.min(dur, Math.max(0, positionSeconds)),
        });
      }
    } catch {
      // ignore
    }
  }

  public setCallbacks(callbacks: {
    onTimeUpdate: TimeUpdateCallback;
    onDurationUpdate: DurationUpdateCallback;
    onTrackEnded: TrackEndedCallback;
    onPlayStateChange: PlayStateCallback;
    onLoadingChange: LoadingStateCallback;
    onNext?: () => void;
    onPrev?: () => void;
  }) {
    this.onTimeUpdate = callbacks.onTimeUpdate;
    this.onDurationUpdate = callbacks.onDurationUpdate;
    this.onTrackEnded = callbacks.onTrackEnded;
    this.onPlayStateChange = callbacks.onPlayStateChange;
    this.onLoadingChange = callbacks.onLoadingChange;
    this.onNextHandler = callbacks.onNext || null;
    this.onPrevHandler = callbacks.onPrev || null;
  }

  public attachCustomAudio(songId: string, objectUrl: string) {
    this.customAudioUrls.set(songId, objectUrl);
    if (this.currentSong?.id === songId) {
      const pos = this.getCurrentTime();
      void this.play(this.currentSong, pos);
    }
  }

  public hasCustomAudio(songId: string): boolean {
    return this.customAudioUrls.has(songId);
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.setVolume(Math.round(this.volume * 100));
      } catch {
        // ignore
      }
    }
    if (this.primaryAudio) {
      this.primaryAudio.volume = this.volume;
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  private ensureYouTubePlayer(): Promise<void> {
    if (this.ytReady && this.ytPlayer) {
      return Promise.resolve();
    }
    if (this.ytLoadingPromise) {
      return this.ytLoadingPromise;
    }

    this.ytLoadingPromise = new Promise<void>((resolve) => {
      const create = () => {
        const host = document.getElementById('baysic-yt-host');
        if (!host || !window.YT?.Player) {
          resolve();
          return;
        }
        this.ytPlayer = new window.YT.Player('baysic-yt-host', {
          height: '124',
          width: '220',
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            enablejsapi: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              this.ytReady = true;
              try {
                this.ytPlayer?.setVolume(Math.round(this.volume * 100));
                const iframe = document
                  .getElementById('baysic-yt-host')
                  ?.querySelector('iframe');
                if (iframe) {
                  iframe.setAttribute(
                    'allow',
                    'autoplay; encrypted-media; picture-in-picture; fullscreen'
                  );
                  iframe.setAttribute('playsinline', '1');
                }
              } catch {
                // ignore
              }
              resolve();
            },
            onStateChange: (event) => {
              if (!window.YT || this.usingDirectAudio) return;
              const st = event.data;
              if (st === window.YT.PlayerState.PLAYING) {
                this.loadingNewTrack = false;
                this.clearResumeRetries();
                this.isPlaying = true;
                this.userPaused = false;
                this.lastYtRawTime = this.ytPlayer?.getCurrentTime() || 0;
                this.lastYtRawWallMs = performance.now();
                this.onLoadingChange?.(false);
                this.onPlayStateChange?.(true);
                this.syncMediaPlaybackState(true);
                this.startBackgroundKeepAlive();
                const realDur = this.ytPlayer?.getDuration() || 0;
                if (realDur > 30) {
                  this.lastDuration = realDur;
                  this.onDurationUpdate?.(realDur);
                }
                this.startLoops();
              } else if (st === window.YT.PlayerState.PAUSED) {
                if (this.userPaused) {
                  this.isPlaying = false;
                  this.onLoadingChange?.(false);
                  this.onPlayStateChange?.(false);
                  this.syncMediaPlaybackState(false);
                  this.stopLoops();
                  this.stopBackgroundKeepAlive();
                } else if (!this.loadingNewTrack && this.currentSong) {
                  this.isPlaying = true;
                  this.syncMediaPlaybackState(true);
                  this.startBackgroundKeepAlive();
                  this.clearResumeRetries();
                  for (const delay of [60, 260, 750]) {
                    const id = window.setTimeout(() => {
                      if (!this.userPaused && !this.usingDirectAudio && this.currentSong) {
                        try {
                          this.ytPlayer?.playVideo();
                        } catch {
                          // ignore
                        }
                      }
                    }, delay);
                    this.resumeRetryTimers.push(id);
                  }
                }
              } else if (st === window.YT.PlayerState.BUFFERING) {
                this.onLoadingChange?.(true);
              } else if (st === window.YT.PlayerState.ENDED) {
                this.clearResumeRetries();
                this.isPlaying = false;
                this.onLoadingChange?.(false);
                this.onPlayStateChange?.(false);
                this.syncMediaPlaybackState(false);
                this.stopLoops();
                this.onTrackEnded?.();
              }
            },
            onError: () => {
              if (!this.usingDirectAudio) {
                this.tryNextCandidate();
              }
            },
          },
        });
      };

      if (window.YT?.Player) {
        create();
        return;
      }

      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        create();
      };

      if (!document.getElementById('youtube-iframe-api-script')) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api-script';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
    });

    return this.ytLoadingPromise;
  }

  private tryNextCandidate() {
    if (!this.currentSong || this.usingDirectAudio) return;
    this.candidateIndex++;
    if (this.candidateIndex < this.candidates.length && this.ytPlayer && this.ytReady) {
      const nextCand = this.candidates[this.candidateIndex];
      try {
        this.ytPlayer.loadVideoById({ videoId: nextCand.videoId, startSeconds: 0 });
      } catch {
        this.onLoadingChange?.(false);
      }
    } else {
      this.loadingNewTrack = false;
      this.isPlaying = false;
      this.onLoadingChange?.(false);
      this.onPlayStateChange?.(false);
      this.syncMediaPlaybackState(false);
    }
  }

  private async playViaYouTube(song: Song, startAtSeconds: number, seq: number) {
    this.usingDirectAudio = false;
    await this.ensureYouTubePlayer();
    const candidates = await resolveYouTubeCandidates(song);
    if (seq !== this.playRequestSeq) return;

    this.candidates = candidates;
    this.candidateIndex = 0;

    if (candidates.length === 0 || !this.ytPlayer || !this.ytReady) {
      this.loadingNewTrack = false;
      this.onLoadingChange?.(false);
      this.isPlaying = false;
      this.onPlayStateChange?.(false);
      this.syncMediaPlaybackState(false);
      return;
    }

    const first = candidates[0];
    if (first.durationSeconds > 30) {
      this.lastDuration = first.durationSeconds;
      this.onDurationUpdate?.(first.durationSeconds);
    }

    try {
      this.ytPlayer.setVolume(Math.round(this.volume * 100));
      this.ytPlayer.loadVideoById({
        videoId: first.videoId,
        startSeconds: startAtSeconds,
      });
      this.isPlaying = true;
      this.onPlayStateChange?.(true);
      this.syncMediaPlaybackState(true);
      this.startLoops();
    } catch {
      this.loadingNewTrack = false;
      this.tryNextCandidate();
    }
  }

  public getCurrentTime(): number {
    if (!this.currentSong) return 0;
    if (this.usingDirectAudio && this.primaryAudio) {
      const t = this.primaryAudio.currentTime || 0;
      this.lastKnownTime = t;
      return t;
    }
    if (this.ytPlayer && this.ytReady) {
      try {
        const raw = this.ytPlayer.getCurrentTime();
        if (typeof raw === 'number' && !Number.isNaN(raw)) {
          const now = performance.now();
          if (Math.abs(raw - this.lastYtRawTime) > 0.04) {
            this.lastYtRawTime = raw;
            this.lastYtRawWallMs = now;
            this.lastKnownTime = raw;
            return raw;
          }
          if (this.isPlaying && !this.userPaused && this.lastYtRawWallMs > 0) {
            const interp = raw + Math.min(0.28, (now - this.lastYtRawWallMs) / 1000);
            this.lastKnownTime = interp;
            return interp;
          }
          this.lastKnownTime = raw;
          return raw;
        }
      } catch {
        // ignore
      }
    }
    return this.lastKnownTime;
  }

  public async play(song: Song, startAtSeconds = 0) {
    const seq = ++this.playRequestSeq;
    this.userPaused = false;
    this.loadingNewTrack = true;
    this.clearResumeRetries();
    this.stopLoops();

    // Stop any previous YouTube playback cleanly
    if (this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.pauseVideo();
      } catch {
        // ignore
      }
    }

    // Gesture-unlock persistent HTMLAudioElement SYNCHRONOUSLY inside user tap (critical for iOS Safari / Android Chrome background playback)
    const audio = this.ensurePrimaryAudioElement();
    const customUrl = this.customAudioUrls.get(song.id);
    if (audio && !customUrl && SILENT_WAV_URL) {
      try {
        this.usingDirectAudio = false;
        audio.src = SILENT_WAV_URL;
        audio.loop = true;
        audio.volume = 0.01;
        void audio.play().catch(() => {});
      } catch {
        // ignore
      }
    }

    this.currentSong = song;
    this.lastKnownTime = startAtSeconds;
    this.lastYtRawTime = startAtSeconds;
    this.lastYtRawWallMs = performance.now();
    this.lastDuration = song.duration;
    this.onTimeUpdate?.(startAtSeconds);
    this.onDurationUpdate?.(song.duration);
    this.onLoadingChange?.(true);

    this.updateMediaSession(song);
    this.syncMediaPlaybackState(true);

    void resolveSongCover(song).then((url) => {
      if (url && this.currentSong?.id === song.id) {
        this.updateMediaSession(song, url);
      }
    });

    // 1. Check optional local uploaded audio override
    if (customUrl && audio) {
      this.usingDirectAudio = true;
      this.pendingStartOffset = startAtSeconds;
      audio.loop = false;
      audio.volume = this.volume;
      audio.src = customUrl;
      audio.load();
      this.isPlaying = true;
      this.onPlayStateChange?.(true);
      void audio.play().catch(() => {});
      this.startLoops();
      return;
    }

    // 2. Try verified native direct <audio> stream (Kugou / Bilibili Hi-Res / SoundCloud) — plays 100% natively in background on Mobile/Tablet/Lock-Screen!
    const direct = await resolveDirectAudioStream(song);
    if (seq !== this.playRequestSeq) return;

    if (direct?.streamUrl && audio) {
      this.usingDirectAudio = true;
      this.pendingStartOffset = startAtSeconds;
      if (direct.durationSeconds > 30) {
        this.lastDuration = direct.durationSeconds;
        this.onDurationUpdate?.(direct.durationSeconds);
      }
      audio.loop = false;
      audio.volume = this.volume;
      audio.src = direct.streamUrl;
      audio.load();
      this.isPlaying = true;
      this.onPlayStateChange?.(true);
      this.syncMediaPlaybackState(true);
      try {
        await audio.play();
        if (seq !== this.playRequestSeq) return;
        this.startLoops();
        return;
      } catch {
        if (seq !== this.playRequestSeq) return;
        // If native play rejects, fall through cleanly to YouTube player
        this.usingDirectAudio = false;
      }
    }

    // 3. Fallback to Official Studio YouTube Player
    if (audio && !audio.paused) {
      audio.pause();
    }
    this.startBackgroundKeepAlive();
    await this.playViaYouTube(song, startAtSeconds, seq);
  }

  public pause() {
    if (!this.currentSong) return;
    this.userPaused = true;
    this.loadingNewTrack = false;
    this.clearResumeRetries();
    this.isPlaying = false;
    this.onPlayStateChange?.(false);
    this.syncMediaPlaybackState(false);
    this.stopLoops();
    this.stopBackgroundKeepAlive();
    if (this.usingDirectAudio && this.primaryAudio) {
      this.primaryAudio.pause();
      return;
    }
    if (this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.pauseVideo();
      } catch {
        // ignore
      }
    }
  }

  public resume() {
    if (!this.currentSong) return;
    this.userPaused = false;
    if (this.usingDirectAudio && this.primaryAudio) {
      this.isPlaying = true;
      this.onPlayStateChange?.(true);
      this.syncMediaPlaybackState(true);
      void this.primaryAudio.play().catch(() => {});
      this.startLoops();
      return;
    }
    this.startBackgroundKeepAlive();
    if (this.ytPlayer && this.ytReady && this.candidates.length > 0) {
      try {
        this.lastYtRawTime = this.ytPlayer.getCurrentTime() || this.lastKnownTime;
        this.lastYtRawWallMs = performance.now();
        this.ytPlayer.playVideo();
        this.isPlaying = true;
        this.onPlayStateChange?.(true);
        this.syncMediaPlaybackState(true);
        this.startLoops();
      } catch {
        void this.play(this.currentSong, this.lastKnownTime);
      }
    } else {
      void this.play(this.currentSong, this.lastKnownTime);
    }
  }

  public seek(seconds: number) {
    if (!this.currentSong) return;
    this.lastKnownTime = seconds;
    this.lastYtRawTime = seconds;
    this.lastYtRawWallMs = performance.now();
    this.onTimeUpdate?.(seconds);
    this.syncMediaPosition(seconds);
    if (this.usingDirectAudio && this.primaryAudio) {
      this.primaryAudio.currentTime = seconds;
      return;
    }
    if (this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.seekTo(seconds, true);
      } catch {
        // ignore
      }
    }
  }

  public stop() {
    this.playRequestSeq++;
    this.userPaused = true;
    this.loadingNewTrack = false;
    this.usingDirectAudio = false;
    this.clearResumeRetries();
    this.isPlaying = false;
    this.onPlayStateChange?.(false);
    this.onLoadingChange?.(false);
    this.syncMediaPlaybackState(false);
    this.stopLoops();
    this.stopBackgroundKeepAlive();
    if (this.primaryAudio) {
      this.primaryAudio.pause();
      this.primaryAudio.removeAttribute('src');
      this.primaryAudio.load();
    }
    if (this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.stopVideo();
      } catch {
        // ignore
      }
    }
    this.currentSong = null;
    this.lastKnownTime = 0;
    this.lastYtRawTime = 0;
  }

  private stopLoops() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.bgIntervalId !== null) {
      window.clearInterval(this.bgIntervalId);
      this.bgIntervalId = null;
    }
  }

  private startLoops() {
    this.stopLoops();
    let mediaTick = 0;
    const tick = () => {
      if (!this.isPlaying || !this.currentSong) return;
      const t = this.getCurrentTime();
      this.onTimeUpdate?.(t);
      mediaTick++;
      if (mediaTick % 30 === 0) {
        this.syncMediaPosition(t);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);

    this.bgIntervalId = window.setInterval(() => {
      if (!this.isPlaying || !this.currentSong || this.userPaused) return;
      if (this.usingDirectAudio && this.primaryAudio) {
        if (this.primaryAudio.paused && !this.primaryAudio.ended && !this.loadingNewTrack) {
          void this.primaryAudio.play().catch(() => {});
        }
      } else {
        if (this.keepAliveAudio && this.keepAliveAudio.paused) {
          void this.keepAliveAudio.play().catch(() => {});
        }
        if (this.keepAliveCtx && this.keepAliveCtx.state === 'suspended') {
          void this.keepAliveCtx.resume().catch(() => {});
        }
        if (
          !this.loadingNewTrack &&
          this.ytPlayer &&
          this.ytReady &&
          window.YT
        ) {
          try {
            const st = this.ytPlayer.getPlayerState();
            if (st !== window.YT.PlayerState.PLAYING && st !== window.YT.PlayerState.BUFFERING) {
              this.ytPlayer.playVideo();
            }
          } catch {
            // ignore
          }
        }
      }
      if (document.hidden) {
        const t = this.getCurrentTime();
        this.onTimeUpdate?.(t);
        this.syncMediaPosition(t);
      }
    }, 850);
  }
}

export const audioEngine = new BaysicAudioEngine();
