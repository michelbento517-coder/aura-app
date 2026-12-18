import {useCallback, useEffect, useRef, useState} from 'react';
import {getTrackBlobUrl, updateTrackMeta} from '../lib/auraDb';
import type {AuraSettings, AuraTrack, RepeatMode} from '../types/aura';

export const EQ_FREQUENCIES = [60, 230, 910, 3600, 14000] as const;
export const EQ_LABELS = ['60 Hz', '230 Hz', '910 Hz', '3.6 kHz', '14 kHz'] as const;

export const EQ_PRESETS: Array<{
  id: string;
  name: string;
  gains: [number, number, number, number, number];
}> = [
  {id: 'flat', name: 'Plano', gains: [0, 0, 0, 0, 0]},
  {id: 'bass', name: 'Graves', gains: [6, 4, 0, 1, 2]},
  {id: 'vocal', name: 'Vocal', gains: [-2, 1, 4, 3, 1]},
  {id: 'electronic', name: 'Eletrônica', gains: [5, 2, -1, 3, 5]},
  {id: 'acoustic', name: 'Acústico', gains: [2, 3, 1, 2, 3]},
  {id: 'podcast', name: 'Voz', gains: [-4, 0, 5, 4, -1]},
];

interface AndroidBridge {
  update?: (title: string, artist: string, playing: boolean, pos: number, dur: number, coverB64: string) => void;
  trackChanged?: () => void;
}

interface UseAuraPlayerOptions {
  tracks: AuraTrack[];
  settings: AuraSettings;
  onUpdateSettings: (patch: Partial<AuraSettings>) => void;
  onTrackUpdated: (track: AuraTrack) => void;
  onTrackPlayed: (id: string) => void;
  onErrorToast: (msg: string) => void;
}

export function useAuraPlayer({
  tracks,
  settings,
  onUpdateSettings,
  onTrackUpdated,
  onTrackPlayed,
  onErrorToast,
}: UseAuraPlayerOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeUrlRef = useRef<string | null>(null);
  const loadTokenRef = useRef(0);
  const wantPlayRef = useRef(false);
  const errRunRef = useRef(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const eqFiltersRef = useRef<BiquadFilterNode[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const isSwitchingTrackRef = useRef(false);
  const prefetchedBlobRef = useRef<{id: string; url: string} | null>(null);

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [queue, setQueue] = useState<string[]>([]);
  const [playHistory, setPlayHistory] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [sleepTimerSeconds, setSleepTimerSeconds] = useState<number | null>(null);

  const currentTrack = tracks.find((t) => t.id === currentTrackId) ?? null;

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.setAttribute('playsinline', '');
      audio.setAttribute('webkit-playsinline', '');
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const ensureWebAudio = useCallback(() => {
    const audio = ensureAudio();
    const isIOSDevice =
      typeof navigator !== 'undefined' &&
      (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

    // On iOS Safari/PWA, attaching createMediaElementSource routes audio into an AudioContext
    // that WebKit suspends as soon as the screen locks. Keep native HTMLAudioElement on iOS so
    // lock-screen & background playback continue uninterrupted.
    if (isIOSDevice) return;

    if (audioCtxRef.current) {
      if ((audioCtxRef.current.state as string) !== 'running') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return;
    }
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!Ctx) return;

      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(audio);
      const filters = EQ_FREQUENCIES.map((freq, idx) => {
        const f = ctx.createBiquadFilter();
        f.type = idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
        f.frequency.value = freq;
        f.Q.value = 1.0;
        f.gain.value = settings.eqGains[idx] ?? 0;
        return f;
      });
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;

      let prev: AudioNode = source;
      for (const f of filters) {
        prev.connect(f);
        prev = f;
      }
      prev.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      eqFiltersRef.current = filters;
      analyserRef.current = analyser;
    } catch {
      // Graceful fallback if AudioContext is blocked
    }
  }, [ensureAudio, settings.eqGains]);

  useEffect(() => {
    eqFiltersRef.current.forEach((f, idx) => {
      if (audioCtxRef.current) {
        f.gain.setTargetAtTime(settings.eqGains[idx] ?? 0, audioCtxRef.current.currentTime, 0.02);
      } else {
        f.gain.value = settings.eqGains[idx] ?? 0;
      }
    });
  }, [settings.eqGains]);

  useEffect(() => {
    const audio = ensureAudio();
    audio.volume = settings.isMuted ? 0 : settings.volume;
    audio.defaultPlaybackRate = settings.playbackRate;
    audio.playbackRate = settings.playbackRate;
  }, [ensureAudio, settings.isMuted, settings.playbackRate, settings.volume]);

  const syncMediaPosition = useCallback(
    (pos?: number, dur?: number) => {
      if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return;
      const audio = audioRef.current;
      const resolvedDur =
        dur ??
        (audio && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration);
      if (!Number.isFinite(resolvedDur) || resolvedDur <= 0) return;
      const resolvedPos = pos ?? (audio ? audio.currentTime : 0);
      try {
        navigator.mediaSession.setPositionState({
          duration: resolvedDur,
          playbackRate: settings.playbackRate,
          position: Math.max(0, Math.min(resolvedPos, resolvedDur)),
        });
      } catch {}
    },
    [duration, settings.playbackRate]
  );

  const loadTrackById = useCallback(
    async (
      id: string,
      opts: {autoplay?: boolean; silent?: boolean; customQueue?: string[]} = {}
    ) => {
      const {autoplay = true, silent = false, customQueue} = opts;
      const track = tracks.find((t) => t.id === id);
      if (!track) return;

      const token = ++loadTokenRef.current;

      if (autoplay) {
        ensureWebAudio();
      }

      if (customQueue) {
        setQueue(customQueue);
      } else if (!queue.includes(id)) {
        const visibleIds = tracks.filter((t) => !t.hidden).map((t) => t.id);
        setQueue(visibleIds.length ? visibleIds : [id]);
      }

      const audio = ensureAudio();
      if (!autoplay) {
        audio.pause();
      }

      if (autoplay && !audio.getAttribute('src')) {
        // Bind iOS WebKit user activation gesture before async IndexedDB read
        try {
          audio.load();
        } catch {}
      }

      // Use pre-fetched blob URL synchronously when available so iOS/Android lock-screen
      // auto-advance & next-track controls never stall across an async gap.
      let blobUrl: string | null = null;
      if (prefetchedBlobRef.current?.id === track.id) {
        blobUrl = prefetchedBlobRef.current.url;
        prefetchedBlobRef.current = null;
      } else {
        blobUrl = await getTrackBlobUrl(track);
      }

      // Guard against stale async resolution if user clicked another track quickly
      if (token !== loadTokenRef.current) {
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        return;
      }

      if (!blobUrl) {
        onErrorToast('Erro ao ler esta faixa');
        return;
      }

      const prevUrl = activeUrlRef.current;
      activeUrlRef.current = blobUrl;

      setCurrentTrackId(id);
      setCurrentTime(0);
      setDuration(track.duration || 0);

      if (!silent) {
        onTrackPlayed(id);
      }
      onUpdateSettings({lastTrackId: id});

      isSwitchingTrackRef.current = true;
      audio.src = blobUrl;
      audio.volume = settings.isMuted ? 0 : settings.volume;
      audio.defaultPlaybackRate = settings.playbackRate;
      audio.playbackRate = settings.playbackRate;
      if (prevUrl) {
        URL.revokeObjectURL(prevUrl);
      }

      const bridge = (window as unknown as {AndroidApp?: AndroidBridge}).AndroidApp;
      if (bridge?.trackChanged) {
        try {
          bridge.trackChanged();
        } catch {}
      }

      if (autoplay) {
        ensureWebAudio();
        wantPlayRef.current = true;
        try {
          if ('mediaSession' in navigator) {
            navigator.mediaSession.playbackState = 'playing';
          }
        } catch {}
        try {
          await audio.play();
          setIsPlaying(true);
        } catch (err) {
          if ((err as Error)?.name !== 'AbortError') {
            setIsPlaying(false);
          }
        } finally {
          isSwitchingTrackRef.current = false;
        }
      } else {
        wantPlayRef.current = false;
        setIsPlaying(false);
        isSwitchingTrackRef.current = false;
      }
    },
    [
      ensureAudio,
      ensureWebAudio,
      onErrorToast,
      onTrackPlayed,
      onUpdateSettings,
      queue,
      settings.isMuted,
      settings.playbackRate,
      settings.volume,
      tracks,
    ]
  );

  const playAudio = useCallback(async () => {
    const audio = ensureAudio();
    if (!audio.getAttribute('src')) return;
    ensureWebAudio();
    wantPlayRef.current = true;
    try {
      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        onErrorToast('Não foi possível reproduzir');
      }
    }
  }, [ensureAudio, ensureWebAudio, onErrorToast]);

  const pauseAudio = useCallback(() => {
    wantPlayRef.current = false;
    ensureAudio().pause();
    setIsPlaying(false);
  }, [ensureAudio]);

  const togglePlay = useCallback(async () => {
    const audio = ensureAudio();
    if (!currentTrack) {
      const visible = tracks.filter((t) => !t.hidden);
      if (visible.length > 0) {
        await loadTrackById(visible[0].id, {
          autoplay: true,
          customQueue: visible.map((t) => t.id),
        });
      }
      return;
    }
    if (audio.paused) {
      await playAudio();
    } else {
      pauseAudio();
    }
  }, [currentTrack, ensureAudio, loadTrackById, pauseAudio, playAudio, tracks]);

  const seekTo = useCallback(
    (time: number) => {
      const audio = ensureAudio();
      if (!Number.isFinite(time)) return;
      const maxDur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration;
      const clamped = Math.max(0, Math.min(maxDur, time));
      audio.currentTime = clamped;
      setCurrentTime(clamped);
      syncMediaPosition(clamped, maxDur);
    },
    [duration, ensureAudio, syncMediaPosition]
  );

  const playNextTrack = useCallback(
    (auto = false) => {
      const activeQueue = queue.filter((id) => tracks.some((t) => t.id === id && !t.hidden));
      const fallback = tracks.filter((t) => !t.hidden).map((t) => t.id);
      const pool = activeQueue.length > 0 ? activeQueue : fallback;
      if (pool.length === 0) return;

      if (auto && settings.repeatMode === 2 && currentTrackId) {
        seekTo(0);
        void playAudio();
        return;
      }

      if (settings.shuffle) {
        if (currentTrackId) {
          setPlayHistory((prev) => [...prev.slice(-199), currentTrackId]);
        }
        const candidates = pool.length > 1 ? pool.filter((id) => id !== currentTrackId) : pool;
        const nextId = candidates[Math.floor(Math.random() * candidates.length)];
        void loadTrackById(nextId, {autoplay: true, customQueue: pool});
        return;
      }

      const idx = currentTrackId ? pool.indexOf(currentTrackId) : -1;
      if (idx + 1 < pool.length) {
        void loadTrackById(pool[idx + 1], {autoplay: true, customQueue: pool});
      } else if (settings.repeatMode === 1 || !auto) {
        void loadTrackById(pool[0], {autoplay: true, customQueue: pool});
      } else {
        void loadTrackById(pool[0], {autoplay: false, silent: true, customQueue: pool});
      }
    },
    [currentTrackId, loadTrackById, playAudio, queue, seekTo, settings.repeatMode, settings.shuffle, tracks]
  );

  const playPreviousTrack = useCallback(() => {
    const audio = ensureAudio();
    if (audio.currentTime > 3) {
      seekTo(0);
      return;
    }
    if (settings.shuffle && playHistory.length > 0) {
      const prevId = playHistory[playHistory.length - 1];
      setPlayHistory((prev) => prev.slice(0, -1));
      if (tracks.some((t) => t.id === prevId && !t.hidden)) {
        void loadTrackById(prevId);
        return;
      }
    }
    const activeQueue = queue.filter((id) => tracks.some((t) => t.id === id && !t.hidden));
    const fallback = tracks.filter((t) => !t.hidden).map((t) => t.id);
    const pool = activeQueue.length > 0 ? activeQueue : fallback;
    if (pool.length === 0) return;

    const idx = currentTrackId ? pool.indexOf(currentTrackId) : 0;
    const prevIdx = idx > 0 ? idx - 1 : pool.length - 1;
    void loadTrackById(pool[prevIdx], {autoplay: true, customQueue: pool});
  }, [currentTrackId, ensureAudio, loadTrackById, playHistory, queue, seekTo, settings.shuffle, tracks]);

  const resetPlayer = useCallback(() => {
    const audio = ensureAudio();
    wantPlayRef.current = false;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
    setCurrentTrackId(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [ensureAudio]);

  // Native audio events
  useEffect(() => {
    const audio = ensureAudio();

    const onPlay = () => {
      setIsPlaying(true);
      try {
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
      } catch {}
      syncMediaPosition(audio.currentTime || 0);
    };
    const onPause = () => {
      // Avoid flickering OS Lock Screen / Notification Bar to paused state during track swaps
      if (isSwitchingTrackRef.current || audio.ended) return;
      setIsPlaying(false);
      try {
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
      } catch {}
      syncMediaPosition(audio.currentTime || 0);
    };
    const onPlaying = () => {
      errRunRef.current = 0;
    };
    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };
    const onLoadedMetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      setDuration(dur);
      audio.playbackRate = settings.playbackRate;
      syncMediaPosition(audio.currentTime || 0, dur);
      if (currentTrack && dur > 0 && Math.abs((currentTrack.duration || 0) - dur) > 1) {
        const updated = {...currentTrack, duration: dur};
        onTrackUpdated(updated);
        updateTrackMeta(updated).catch(() => {});
      }
    };
    const onEnded = () => {
      playNextTrack(true);
    };
    const onError = () => {
      if (!audio.getAttribute('src')) return;
      onErrorToast('Erro ao ler esta faixa');
      if (wantPlayRef.current && queue.length > 1 && ++errRunRef.current < queue.length) {
        window.setTimeout(() => playNextTrack(true), 600);
      }
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [
    currentTrack,
    ensureAudio,
    onErrorToast,
    onTrackUpdated,
    playNextTrack,
    queue.length,
    settings.playbackRate,
    syncMediaPosition,
  ]);

  // Media Session API for real Android notification bar & iOS/Android lock-screen controls
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;

    const resolveArtworkSrc = (src: string) => {
      if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('http')) {
        return src;
      }
      try {
        return new URL(src, window.location.origin).href;
      } catch {
        return src;
      }
    };

    const detectImageMime = (src: string) => {
      if (src.startsWith('data:image/png') || /\.png(\?|$)/i.test(src)) return 'image/png';
      if (src.startsWith('data:image/webp') || /\.webp(\?|$)/i.test(src)) return 'image/webp';
      if (src.startsWith('data:image/svg') || /\.svg(\?|$)/i.test(src)) return 'image/svg+xml';
      return 'image/jpeg';
    };

    const resolvedCover = currentTrack.cover ? resolveArtworkSrc(currentTrack.cover) : null;
    const artwork: MediaImage[] = resolvedCover
      ? [
          {
            src: resolvedCover,
            sizes: '512x512',
            type: detectImageMime(resolvedCover),
          },
        ]
      : [
          {
            src: resolveArtworkSrc('/pwa-192x192.png'),
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: resolveArtworkSrc('/pwa-512x512.png'),
            sizes: '512x512',
            type: 'image/png',
          },
        ];

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.name,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork,
      });
    } catch {}

    const setHandler = (action: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
      try {
        navigator.mediaSession.setActionHandler(action, fn);
      } catch {}
    };

    setHandler('play', () => void playAudio());
    setHandler('pause', () => pauseAudio());
    setHandler('stop', () => pauseAudio());
    setHandler('previoustrack', () => playPreviousTrack());
    setHandler('nexttrack', () => playNextTrack(false));
    setHandler('seekto', (d) => {
      if (d && typeof d.seekTime === 'number') seekTo(d.seekTime);
    });
    // Explicitly unset podcast-style seekbackward/seekforward so iOS shows Previous/Next track buttons
    setHandler('seekbackward', null);
    setHandler('seekforward', null);
  }, [currentTrack, pauseAudio, playAudio, playNextTrack, playPreviousTrack, seekTo]);

  useEffect(() => {
    if (!currentTrack || !Number.isFinite(duration) || duration <= 0) return;
    syncMediaPosition();
  }, [currentTrack, duration, settings.playbackRate, syncMediaPosition]);

  // Pre-fetch the next track's blob URL so lock-screen & notification bar transitions are instant
  useEffect(() => {
    if (!currentTrackId || settings.shuffle) return;
    const activeQueue = queue.filter((id) => tracks.some((t) => t.id === id && !t.hidden));
    const fallback = tracks.filter((t) => !t.hidden).map((t) => t.id);
    const pool = activeQueue.length > 0 ? activeQueue : fallback;
    if (pool.length <= 1) return;
    const idx = pool.indexOf(currentTrackId);
    const nextId = pool[(idx + 1) % pool.length];
    if (!nextId || prefetchedBlobRef.current?.id === nextId) return;
    const nextTrack = tracks.find((t) => t.id === nextId);
    if (!nextTrack) return;

    let cancelled = false;
    void getTrackBlobUrl(nextTrack).then((url) => {
      if (!url) return;
      if (cancelled) {
        URL.revokeObjectURL(url);
        return;
      }
      if (prefetchedBlobRef.current && prefetchedBlobRef.current.url !== activeUrlRef.current) {
        URL.revokeObjectURL(prefetchedBlobRef.current.url);
      }
      prefetchedBlobRef.current = {id: nextId, url};
    });

    return () => {
      cancelled = true;
    };
  }, [currentTrackId, queue, settings.shuffle, tracks]);

  // Android WebView Native Bridge support (`window.__mediaCmd` & status push)
  useEffect(() => {
    const win = window as unknown as {
      __mediaCmd?: (cmd: string) => void;
      __adOpen?: () => void;
      __adClosed?: () => void;
      AndroidApp?: AndroidBridge;
    };
    let interrupted = false;
    let adHold = false;

    win.__mediaCmd = (cmd: string) => {
      if (cmd === 'toggle') void togglePlay();
      else if (cmd === 'play') void playAudio();
      else if (cmd === 'pause') pauseAudio();
      else if (cmd === 'interrupt') {
        if (isPlaying) {
          interrupted = true;
          pauseAudio();
        }
      } else if (cmd === 'resume') {
        if (interrupted) {
          interrupted = false;
          void playAudio();
        }
      } else if (cmd === 'next') playNextTrack(false);
      else if (cmd === 'prev') playPreviousTrack();
      else if (cmd.startsWith('seek:')) {
        const tVal = parseFloat(cmd.slice(5));
        if (Number.isFinite(tVal) && duration > 0 && tVal < duration - 1) {
          seekTo(tVal);
        }
      }
    };

    win.__adOpen = () => {
      if (isPlaying) {
        adHold = true;
        pauseAudio();
      }
    };
    win.__adClosed = () => {
      if (adHold) {
        adHold = false;
        void playAudio();
      }
    };

    return () => {
      delete win.__mediaCmd;
      delete win.__adOpen;
      delete win.__adClosed;
    };
  }, [duration, isPlaying, pauseAudio, playAudio, playNextTrack, playPreviousTrack, seekTo, togglePlay]);

  // Push live state to Android native bridge (Notification Bar, Lock Screen & Home Widget)
  const lastAndroidSyncRef = useRef(0);
  useEffect(() => {
    const win = window as unknown as {AndroidApp?: AndroidBridge};
    if (!win.AndroidApp?.update || !currentTrack) return;
    const now = Date.now();
    if (isPlaying && now - lastAndroidSyncRef.current < 900) return;
    lastAndroidSyncRef.current = now;
    try {
      win.AndroidApp.update(
        currentTrack.name,
        currentTrack.artist,
        isPlaying,
        Math.floor(currentTime),
        Math.floor(duration),
        currentTrack.cover || ''
      );
    } catch {}
  }, [currentTime, currentTrack, duration, isPlaying]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepTimerSeconds === null) return;
    if (sleepTimerSeconds <= 0) {
      pauseAudio();
      setSleepTimerSeconds(null);
      onErrorToast('Temporizador terminou');
      return;
    }
    const id = window.setInterval(() => {
      setSleepTimerSeconds((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => window.clearInterval(id);
  }, [onErrorToast, pauseAudio, sleepTimerSeconds]);

  // Resume iOS WebKit AudioContext when returning from background/lockscreen
  useEffect(() => {
    const onVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        audioCtxRef.current &&
        (audioCtxRef.current.state as string) !== 'running' &&
        wantPlayRef.current
      ) {
        audioCtxRef.current.resume().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) URL.revokeObjectURL(activeUrlRef.current);
      if (prefetchedBlobRef.current) URL.revokeObjectURL(prefetchedBlobRef.current.url);
    };
  }, []);

  const cycleRepeat = useCallback(() => {
    const next = ((settings.repeatMode + 1) % 3) as RepeatMode;
    onUpdateSettings({repeatMode: next});
    return next;
  }, [onUpdateSettings, settings.repeatMode]);

  const queuePlayNext = useCallback(
    (id: string) => {
      setQueue((prev) => {
        const filtered = prev.filter((qId) => qId !== id);
        const idx = currentTrackId ? filtered.indexOf(currentTrackId) : -1;
        filtered.splice(idx + 1, 0, id);
        return filtered;
      });
    },
    [currentTrackId]
  );

  return {
    analyserNode: analyserRef.current,
    currentTrack,
    currentTrackId,
    queue,
    setQueue,
    isPlaying,
    currentTime,
    duration,
    sleepTimerSeconds,
    setSleepTimerSeconds,
    loadTrackById,
    togglePlay,
    playAudio,
    pauseAudio,
    seekTo,
    playNextTrack,
    playPreviousTrack,
    resetPlayer,
    cycleRepeat,
    queuePlayNext,
  };
}
