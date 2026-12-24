import {Capacitor} from '@capacitor/core';
import {LocalNotifications} from '@capacitor/local-notifications';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Check,
  Ban,
  DatabaseBackup,
  Download,
  FileText,
  ShieldCheck,
  Upload,
  Disc,
  RotateCcw,
  FolderPlus,
  Gauge,
  Globe,
  Heart,
  ListMusic,
  Moon,
  Music4,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Search,
  Settings,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UploadCloud,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {AuraActionSheet, type SheetAction} from './components/aura/AuraActionSheet';
import {AuraCategoryView} from './components/aura/AuraCategoryView';
import {AuraDialog} from './components/aura/AuraDialog';
import {AuraDocModal} from './components/aura/AuraDocModal';
import {AuraQueueModal} from './components/aura/AuraQueueModal';
import {AuraSplash} from './components/aura/AuraSplash';
import {AuraInfoModal} from './components/aura/AuraInfoModal';
import {AuraNowPlaying} from './components/aura/AuraNowPlaying';
import {AuraSearchPanel} from './components/aura/AuraSearchPanel';
import {AuraTrackArt} from './components/aura/AuraTrackArt';
import {AuraTrackPickerModal} from './components/aura/AuraTrackPickerModal';
import {EqualizerPanel} from './components/EqualizerPanel';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {useAuraPlayer} from './hooks/useAuraPlayer';
import {usePWAInstall} from './hooks/usePWAInstall';
import {
  cloneFileToSolidBlob,
  isSupportedAudioFile,
  probeAudioDuration,
  readAudioTags,
} from './lib/audioTags';
import {
  clearAllTracksAndBlobs,
  deleteTrackAndBlob,
  loadAllTracksMeta,
  loadAuraSettings,
  loadFavorites,
  loadPlaylists,
  loadRecents,
  saveAuraSettings,
  saveFavorites,
  savePlaylists,
  saveRecents,
  saveTrackAndBlob,
  updateTrackMeta,
} from './lib/auraDb';
import {
  TEST_BUILD,
  areAdsRemoved,
  debugShowAd,
  initAds,
  isPrivacyOptionsRequired,
  onTrackChanged,
  openPrivacyOptions,
  setAdDebug,
} from './lib/ads';
import {purchaseRemoveAds, restoreRemoveAds} from './lib/billing';
import {buildBackup, parseBackup, restoreBackup} from './lib/backup';
import {saveTextFile} from './lib/share';
import {DEFAULT_COVER_THEME, extractCoverTheme} from './lib/colorTint';
import {formatDuration} from './lib/formatters';
import {LANG_NAMES, resolveLang, SUPPORTED_LANGS, t, tCount} from './lib/i18n';
import type {
  AuraPlaylist,
  AuraSettings,
  AuraThemePalette,
  AuraTrack,
  CategoryTab,
  CategoryType,
  LangPref,
  SortMode,
} from './types/aura';

const SPEEDS = [1, 1.25, 1.5, 2, 0.75];

const DEFAULT_COVER =
  'data:image/svg+xml;base64,' +
  'PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCA0MDAgNDAwJz48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9J2cnIHgxPScwJyB5MT0nMCcgeDI9JzEnIHkyPScxJz48c3RvcCBvZmZzZXQ9JzAnIHN0b3AtY29sb3I9JyMyNzI3MmEnLz48c3RvcCBvZmZzZXQ9JzEnIHN0b3AtY29sb3I9JyMwOTA5MGInLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0nNDAwJyBoZWlnaHQ9JzQwMCcgZmlsbD0ndXJsKCNnKScvPjxwYXRoIGQ9J00yMzAgMTEwdjEzMGEzNCAzNCAwIDEgMS0xNi0yOVYxNDBsLTcwIDE2djEwMGEzNCAzNCAwIDEgMS0xNi0yOVYxMzJ6JyBmaWxsPScjNTI1MjViJy8+PC9zdmc+';

type DialogState =
  | {
      mode: 'confirm' | 'prompt';
      title?: string;
      message?: string;
      defaultValue?: string;
      confirmLabel: string;
      danger?: boolean;
      onConfirm: (val?: string) => void;
    }
  | null;

export default function App() {
  const [tracks, setTracks] = useState<AuraTrack[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set(loadFavorites()));
  const [recents, setRecents] = useState<string[]>(() => loadRecents());
  const [playlists, setPlaylists] = useState<AuraPlaylist[]>(() => loadPlaylists());
  const [settings, setSettings] = useState<AuraSettings>(() => loadAuraSettings());
  const [isLoaded, setIsLoaded] = useState(false);

  // Navigation & overlays
  const [view, setView] = useState<'home' | 'category'>('home');
  const [category, setCategory] = useState<CategoryType>('local');
  const [activeTab, setActiveTab] = useState<CategoryTab>('musicas');
  const [openPlaylistId, setOpenPlaylistId] = useState<string | null>(null);
  const [group, setGroup] = useState<{
    field: 'artist' | 'album' | 'folder';
    value: string;
  } | null>(null);

  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isEqOpen, setIsEqOpen] = useState(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [docView, setDocView] = useState<{url: string; title: string} | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [infoModal, setInfoModal] = useState<{
    mode: 'info' | 'lyrics';
    track: AuraTrack;
  } | null>(null);
  const [pickerPlaylistId, setPickerPlaylistId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{title?: string; actions: SheetAction[]} | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [coverTheme, setCoverTheme] = useState<AuraThemePalette>(DEFAULT_COVER_THEME);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const {isIOS} = usePWAInstall();
  const lang = resolveLang(settings.lang);
  const isRtl = lang === 'ar';

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  const updateSettings = useCallback((patch: Partial<AuraSettings>) => {
    setSettings((prev) => {
      const next = {...prev, ...patch};
      saveAuraSettings(next);
      return next;
    });
  }, []);

  // Sync HTML language attribute and adaptive cover-color CSS theme variables
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.style.setProperty('--aura-bg', coverTheme.bg);
    root.style.setProperty('--aura-bg-elevated', coverTheme.bgElevated);
    root.style.setProperty('--aura-surface', coverTheme.surface);
    root.style.setProperty('--aura-surface-hover', coverTheme.surfaceHover);
    root.style.setProperty('--aura-border', coverTheme.border);
    root.style.setProperty('--aura-text', coverTheme.text);
    root.style.setProperty('--aura-text-muted', coverTheme.textMuted);
    root.style.setProperty('--aura-accent', coverTheme.accent);
    root.style.setProperty('--aura-accent-soft', coverTheme.accentSoft);
    root.style.setProperty('--aura-accent-fg', coverTheme.accentFg);
    root.style.setProperty('--aura-tint', coverTheme.tint);
    root.style.setProperty('--aura-header-top', coverTheme.headerTop);
    root.style.setProperty('--aura-header-bottom', coverTheme.headerBottom);
    root.style.setProperty('--aura-range-track', coverTheme.rangeTrack);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', coverTheme.bg);
    }
  }, [coverTheme, lang]);

  const handleTrackPlayed = useCallback((id: string) => {
    setRecents((prev) => {
      const next = [id, ...prev.filter((r) => r !== id)].slice(0, 100);
      saveRecents(next);
      return next;
    });
  }, []);

  const handleTrackUpdated = useCallback((updated: AuraTrack) => {
    setTracks((prev) => prev.map((tr) => (tr.id === updated.id ? updated : tr)));
  }, []);

  const player = useAuraPlayer({
    tracks,
    settings,
    onUpdateSettings: updateSettings,
    onTrackUpdated: handleTrackUpdated,
    onTrackPlayed: handleTrackPlayed,
    onErrorToast: toast,
  });


  // ---- Anúncios (AdMob) -------------------------------------------------
  const [adsRemoved, setAdsRemovedState] = useState<boolean>(() => areAdsRemoved());
  const [adPrivacyRequired, setAdPrivacyRequired] = useState(false);
  const isOnline = useOnlineStatus();
  const playerRef = useRef(player);
  playerRef.current = player;
  const lastAdTrackIdRef = useRef<string | null>(null);
  const isNativeApp = Capacitor.isNativePlatform() || import.meta.env.VITE_PREVIEW === '1';

  useEffect(() => {
    if (TEST_BUILD) setAdDebug((msg) => toast(`Ads: ${msg}`));
    void initAds().then(() => setAdPrivacyRequired(isPrivacyOptionsRequired()));
  }, [toast]);

  // Android 13+: sem esta permissão a notificação de mídia não aparece.
  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return;
    void LocalNotifications.requestPermissions().catch(() => {});
  }, []);

  // A cada troca de faixa (momento natural de pausa) tenta mostrar um anúncio.
  useEffect(() => {
    const id = player.currentTrackId;
    if (!id || id === lastAdTrackIdRef.current) return;
    const isFirst = lastAdTrackIdRef.current === null;
    lastAdTrackIdRef.current = id;
    if (isFirst || adsRemoved) return;
    const timer = window.setTimeout(() => {
      void onTrackChanged(
        () => playerRef.current.pauseAudio(),
        () => void playerRef.current.playAudio(),
      );
    }, 600);
    return () => window.clearTimeout(timer);
  }, [player.currentTrackId, adsRemoved]);

  const handleRemoveAds = useCallback(async () => {
    const result = await purchaseRemoveAds();
    if (result === 'ok') {
      setAdsRemovedState(true);
      toast(t(lang, 'adsRemovedMsg'));
    } else if (result === 'unavailable') {
      toast(t(lang, 'purchaseUnavailable'));
    } else if (result === 'error') {
      toast(t(lang, 'purchaseFailed'));
    }
  }, [lang, toast]);

  const handleRestorePurchase = useCallback(async () => {
    const ok = await restoreRemoveAds();
    if (ok) {
      setAdsRemovedState(true);
      toast(t(lang, 'adsRemovedMsg'));
    } else {
      toast(t(lang, 'nothingToRestore'));
    }
  }, [lang, toast]);

  // Extract full adaptive theme from the currently playing track's cover art
  useEffect(() => {
    let cancelled = false;
    extractCoverTheme(player.currentTrack?.cover || null).then((palette) => {
      if (!cancelled) setCoverTheme(palette);
    });
    return () => {
      cancelled = true;
    };
  }, [player.currentTrack?.cover]);

  // Update page title with track name
  useEffect(() => {
    document.title = player.currentTrack
      ? `${player.currentTrack.name} · Aura`
      : 'Aura — Offline Music Player';
  }, [player.currentTrack]);

  // Initialize IndexedDB library on mount
  useEffect(() => {
    let active = true;
    navigator.storage?.persist?.().catch(() => {});
    loadAllTracksMeta()
      .then((loaded) => {
        if (!active) return;
        setTracks(loaded);
        const validIds = new Set(loaded.filter((tr) => !tr.hidden).map((tr) => tr.id));

        setFavorites((prev) => {
          const filtered = [...prev].filter((id) => validIds.has(id));
          saveFavorites(filtered);
          return new Set(filtered);
        });
        setRecents((prev) => {
          const filtered = prev.filter((id) => validIds.has(id));
          saveRecents(filtered);
          return filtered;
        });
        setPlaylists((prev) => {
          const cleaned = prev.map((p) => ({
            ...p,
            tracks: p.tracks.filter((id) => validIds.has(id)),
          }));
          savePlaylists(cleaned);
          return cleaned;
        });
      })
      .catch(() => {
        if (active) toast('Erro ao abrir biblioteca local');
      })
      .finally(() => {
        if (active) setIsLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [toast]);

  // Restore last track metadata on first load without auto-playing
  const didRestoreLastRef = useRef(false);
  useEffect(() => {
    if (!isLoaded || didRestoreLastRef.current) return;
    didRestoreLastRef.current = true;
    const visible = tracks.filter((tr) => !tr.hidden);
    if (visible.length === 0) return;
    const start =
      (settings.lastTrackId && visible.find((tr) => tr.id === settings.lastTrackId)) ||
      visible[0];
    if (start) {
      void player.loadTrackById(start.id, {
        autoplay: false,
        silent: true,
        customQueue: visible.map((tr) => tr.id),
      });
    }
  }, [isLoaded, player, settings.lastTrackId, tracks]);

  // Android native back button support
  useEffect(() => {
    const win = window as unknown as {__androidBack?: () => boolean};
    win.__androidBack = () => {
      if (docView) {
        setDocView(null);
        return true;
      }
      if (dialog) {
        setDialog(null);
        return true;
      }
      if (isQueueOpen) {
        setIsQueueOpen(false);
        return true;
      }
      if (sheet) {
        setSheet(null);
        return true;
      }
      if (infoModal) {
        setInfoModal(null);
        return true;
      }
      if (pickerPlaylistId) {
        setPickerPlaylistId(null);
        return true;
      }
      if (isEqOpen) {
        setIsEqOpen(false);
        return true;
      }
      if (isNowPlayingOpen) {
        setIsNowPlayingOpen(false);
        return true;
      }
      if (isSearchOpen) {
        setIsSearchOpen(false);
        return true;
      }
      if (view === 'category') {
        if (openPlaylistId || group) {
          setOpenPlaylistId(null);
          setGroup(null);
        } else {
          setView('home');
        }
        return true;
      }
      return false;
    };
    return () => {
      delete win.__androidBack;
    };
  }, [dialog, docView, group, infoModal, isEqOpen, isQueueOpen, isNowPlayingOpen, isSearchOpen, openPlaylistId, pickerPlaylistId, sheet, view]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSheet(null);
        setDialog(null);
        setInfoModal(null);
        setIsEqOpen(false);
        setIsNowPlayingOpen(false);
        setIsSearchOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      if (e.code === 'Space') {
        e.preventDefault();
        void player.togglePlay();
      } else if (e.key === 'ArrowRight') {
        player.seekTo(player.currentTime + 5);
      } else if (e.key === 'ArrowLeft') {
        player.seekTo(Math.max(0, player.currentTime - 5));
      } else if (e.key.toLowerCase() === 'n') {
        player.playNextTrack(false);
      } else if (e.key.toLowerCase() === 'p') {
        player.playPreviousTrack();
      } else if (e.key.toLowerCase() === 'm') {
        updateSettings({isMuted: !settings.isMuted});
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player, settings.isMuted, updateSettings]);

  const visibleTracks = useMemo(() => tracks.filter((tr) => !tr.hidden), [tracks]);

  const importFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const candidates = Array.from(fileList).filter(isSupportedAudioFile);
      if (candidates.length === 0) {
        toast('Nenhum ficheiro de áudio válido');
        return;
      }

      let added = 0;
      let duplicates = 0;
      const newlyAdded: AuraTrack[] = [];

      for (let i = 0; i < candidates.length; i++) {
        const file = candidates[i];
        const key = `${file.name}_${file.size}`;
        if (tracks.some((tr) => tr.key === key) || newlyAdded.some((tr) => tr.key === key)) {
          duplicates++;
          continue;
        }
        if (candidates.length > 1) {
          toast(`A importar ${i + 1} de ${candidates.length}…`);
        }

        try {
          const [tags, solidBlob] = await Promise.all([
            readAudioTags(file),
            cloneFileToSolidBlob(file),
          ]);
          const dur = await probeAudioDuration(solidBlob);
          const relPath = (file as File & {webkitRelativePath?: string}).webkitRelativePath || '';
          const folder = relPath.split('/').slice(-2, -1)[0] || t(lang, 'file');

          const newTrack: AuraTrack = {
            id: `track_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name: tags.title || file.name.replace(/\.[^/.]+$/, ''),
            artist: tags.artist || t(lang, 'unknownArtist'),
            album: tags.album || t(lang, 'unknownAlbum'),
            folder,
            fname: file.name,
            key,
            mimeType: solidBlob.type,
            sizeBytes: solidBlob.size,
            duration: dur,
            cover: tags.cover || null,
            lyrics: tags.lyrics || '',
            added: Date.now() + i,
          };

          await saveTrackAndBlob(newTrack, solidBlob);
          newlyAdded.push(newTrack);
          added++;
        } catch (err) {
          const name = (err as Error)?.name;
          toast(
            name === 'QuotaExceededError'
              ? 'Sem espaço de armazenamento'
              : `Erro ao importar ${file.name}`
          );
        }
      }

      if (newlyAdded.length > 0) {
        const merged = [...tracks, ...newlyAdded];
        setTracks(merged);
        if (!player.currentTrackId) {
          const vis = merged.filter((tr) => !tr.hidden);
          if (vis.length > 0) {
            void player.loadTrackById(vis[0].id, {
              autoplay: false,
              customQueue: vis.map((tr) => tr.id),
            });
          }
        }
      }

      if (added > 0 || duplicates > 0) {
        toast(
          `${added} adicionada(s)` + (duplicates > 0 ? ` · ${duplicates} repetida(s)` : '')
        );
      }
    },
    [lang, player, toast, tracks]
  );


  const toggleFavorite = useCallback(
    (id: string) => {
      setFavorites((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        saveFavorites([...next]);
        return next;
      });
    },
    []
  );

  const createPlaylist = useCallback(
    (onCreated?: (pl: AuraPlaylist) => void) => {
      setDialog({
        mode: 'prompt',
        title: t(lang, 'newPlaylistPrompt'),
        confirmLabel: t(lang, 'ok'),
        onConfirm: (name) => {
          setDialog(null);
          if (!name) return;
          const newPl: AuraPlaylist = {id: `pl_${Date.now()}`, name, tracks: []};
          setPlaylists((prev) => {
            const next = [...prev, newPl];
            savePlaylists(next);
            return next;
          });
          onCreated?.(newPl);
        },
      });
    },
    [lang]
  );

  const addTrackToPlaylist = useCallback(
    (pl: AuraPlaylist, trackId: string) => {
      if (pl.tracks.includes(trackId)) {
        toast('Já está nesta lista');
        return;
      }
      setPlaylists((prev) => {
        const next = prev.map((p) =>
          p.id === pl.id ? {...p, tracks: [...p.tracks, trackId]} : p
        );
        savePlaylists(next);
        return next;
      });
      toast(`Adicionada a "${pl.name}"`);
    },
    [toast]
  );

  const openAddToPlaylistSheet = useCallback(
    (track: AuraTrack) => {
      setSheet({
        title: t(lang, 'addToPlaylist'),
        actions: [
          {
            id: 'new-pl',
            label: t(lang, 'newPlaylist'),
            icon: <Plus className="w-4 h-4" />,
            onClick: () => createPlaylist((pl) => addTrackToPlaylist(pl, track.id)),
          },
          ...playlists.map((pl) => ({
            id: pl.id,
            label: pl.name,
            icon: <ListMusic className="w-4 h-4" />,
            onClick: () => addTrackToPlaylist(pl, track.id),
          })),
        ],
      });
    },
    [addTrackToPlaylist, createPlaylist, lang, playlists]
  );

  const deleteTrack = useCallback(
    (track: AuraTrack) => {
      setDialog({
        mode: 'confirm',
        message: `${t(lang, 'deleteSong')}: "${track.name}"?`,
        confirmLabel: t(lang, 'delete'),
        danger: true,
        onConfirm: async () => {
          setDialog(null);
          try {
            await deleteTrackAndBlob(track.id);
          } catch {
            toast('Erro ao apagar');
            return;
          }
          const remaining = tracks.filter((tr) => tr.id !== track.id);
          setTracks(remaining);
          setFavorites((prev) => {
            const next = new Set(prev);
            next.delete(track.id);
            saveFavorites([...next]);
            return next;
          });
          setRecents((prev) => {
            const next = prev.filter((id) => id !== track.id);
            saveRecents(next);
            return next;
          });
          setPlaylists((prev) => {
            const next = prev.map((p) => ({
              ...p,
              tracks: p.tracks.filter((id) => id !== track.id),
            }));
            savePlaylists(next);
            return next;
          });

          if (player.currentTrackId === track.id) {
            const nextVis = remaining.filter((tr) => !tr.hidden);
            if (nextVis.length > 0) {
              void player.loadTrackById(nextVis[0].id, {autoplay: false, silent: true});
            } else {
              player.resetPlayer();
            }
          }
          toast('Faixa apagada');
        },
      });
    },
    [lang, player, toast, tracks]
  );

  const hideTrack = useCallback(
    async (track: AuraTrack) => {
      const updated = {...track, hidden: true};
      await updateTrackMeta(updated).catch(() => {});
      const remaining = tracks.map((tr) => (tr.id === track.id ? updated : tr));
      setTracks(remaining);
      if (player.currentTrackId === track.id) {
        const nextVis = remaining.filter((tr) => !tr.hidden);
        if (nextVis.length > 0) {
          void player.loadTrackById(nextVis[0].id, {autoplay: false, silent: true});
        } else {
          player.resetPlayer();
        }
      }
      toast('Música ocultada');
    },
    [player, toast, tracks]
  );

  const unhideAll = useCallback(async () => {
    const updatedList = tracks.map((tr) => (tr.hidden ? {...tr, hidden: false} : tr));
    for (const tr of updatedList) {
      if (tracks.find((orig) => orig.id === tr.id)?.hidden) {
        await updateTrackMeta(tr).catch(() => {});
      }
    }
    setTracks(updatedList);
    toast('Músicas ocultas visíveis');
  }, [toast, tracks]);

  const openTrackMenu = useCallback(
    (track: AuraTrack) => {
      const openPl =
        category === 'playlists' && openPlaylistId
          ? playlists.find((p) => p.id === openPlaylistId)
          : null;

      const actions: SheetAction[] = [
        {
          id: 'fav',
          label: favorites.has(track.id) ? t(lang, 'remFav') : t(lang, 'addFav'),
          icon: <Heart className="w-4 h-4" />,
          onClick: () => toggleFavorite(track.id),
        },
        {
          id: 'next',
          label: t(lang, 'playNext'),
          icon: <SkipForward className="w-4 h-4" />,
          onClick: () => {
            player.queuePlayNext(track.id);
            toast(t(lang, 'playNext'));
          },
        },
        {
          id: 'pl',
          label: t(lang, 'addToPlaylist'),
          icon: <ListMusic className="w-4 h-4" />,
          onClick: () => openAddToPlaylistSheet(track),
        },
        ...(openPl
          ? [
              {
                id: 'rem-pl',
                label: t(lang, 'remFromList'),
                icon: <X className="w-4 h-4" />,
                onClick: () => {
                  setPlaylists((prev) => {
                    const next = prev.map((p) =>
                      p.id === openPl.id
                        ? {...p, tracks: p.tracks.filter((id) => id !== track.id)}
                        : p
                    );
                    savePlaylists(next);
                    return next;
                  });
                },
              },
            ]
          : []),
        {
          id: 'info',
          label: t(lang, 'songInfo'),
          icon: <Music4 className="w-4 h-4" />,
          onClick: () => setInfoModal({mode: 'info', track}),
        },
        {
          id: 'hide',
          label: t(lang, 'hideSong'),
          icon: <X className="w-4 h-4" />,
          onClick: () => void hideTrack(track),
        },
        {
          id: 'del',
          label: t(lang, 'deleteSong'),
          icon: <Trash2 className="w-4 h-4" />,
          danger: true,
          onClick: () => deleteTrack(track),
        },
      ];

      setSheet({title: track.name, actions});
    },
    [
      category,
      deleteTrack,
      favorites,
      hideTrack,
      lang,
      openAddToPlaylistSheet,
      openPlaylistId,
      player,
      playlists,
      toast,
      toggleFavorite,
    ]
  );

  const openPlaylistMenu = useCallback(
    (pl: AuraPlaylist) => {
      setSheet({
        title: pl.name,
        actions: [
          {
            id: 'add',
            label: t(lang, 'addSongs'),
            icon: <Plus className="w-4 h-4" />,
            onClick: () => setPickerPlaylistId(pl.id),
          },
          {
            id: 'rename',
            label: t(lang, 'rename'),
            icon: <Pencil className="w-4 h-4" />,
            onClick: () =>
              setDialog({
                mode: 'prompt',
                title: t(lang, 'renamePrompt'),
                defaultValue: pl.name,
                confirmLabel: t(lang, 'ok'),
                onConfirm: (newName) => {
                  setDialog(null);
                  if (!newName) return;
                  setPlaylists((prev) => {
                    const next = prev.map((p) =>
                      p.id === pl.id ? {...p, name: newName} : p
                    );
                    savePlaylists(next);
                    return next;
                  });
                },
              }),
          },
          {
            id: 'del',
            label: t(lang, 'deletePlaylist'),
            icon: <Trash2 className="w-4 h-4" />,
            danger: true,
            onClick: () =>
              setDialog({
                mode: 'confirm',
                message: `${t(lang, 'deletePlaylist')}: "${pl.name}"?`,
                confirmLabel: t(lang, 'delete'),
                danger: true,
                onConfirm: () => {
                  setDialog(null);
                  setPlaylists((prev) => {
                    const next = prev.filter((p) => p.id !== pl.id);
                    savePlaylists(next);
                    return next;
                  });
                },
              }),
          },
        ],
      });
    },
    [lang]
  );

  const cycleSpeed = useCallback(() => {
    const idx = SPEEDS.indexOf(settings.playbackRate);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    updateSettings({playbackRate: next});
    toast(`${next}x`);
  }, [settings.playbackRate, toast, updateSettings]);

  const openSleepMenu = useCallback(() => {
    if (player.sleepTimerSeconds !== null) {
      player.setSleepTimerSeconds(null);
      toast(t(lang, 'cancelTimer'));
      return;
    }
    setSheet({
      title: t(lang, 'stopMusicIn'),
      actions: [15, 30, 45, 60].map((mins) => ({
        id: `sleep-${mins}`,
        label: `${mins} min`,
        icon: <Moon className="w-4 h-4" />,
        onClick: () => {
          player.setSleepTimerSeconds(mins * 60);
          toast(`${mins} min`);
        },
      })),
    });
  }, [lang, player, toast]);

  const openAddSheet = useCallback(() => {
    const actions: SheetAction[] = [
      {
        id: 'files',
        label: t(lang, 'addFiles'),
        icon: <Plus className="w-4 h-4" />,
        onClick: () => fileInputRef.current?.click(),
      },
      // Folder input (`webkitdirectory`) is unsupported on iOS WebKit; hide there to avoid confusion
      ...(!isIOS
        ? [
            {
              id: 'folder',
              label: t(lang, 'addFolder'),
              icon: <FolderPlus className="w-4 h-4" />,
              onClick: () => folderInputRef.current?.click(),
            },
          ]
        : []),
    ];
    setSheet({title: t(lang, 'add'), actions});
  }, [isIOS, lang]);

  const openLanguageMenu = useCallback(() => {
    const prefs: LangPref[] = ['auto', ...SUPPORTED_LANGS];
    setSheet({
      title: t(lang, 'language'),
      actions: prefs.map((code) => ({
        id: code,
        label: code === 'auto' ? t(lang, 'autoLang') : LANG_NAMES[code],
        icon:
          settings.lang === code ? (
            <Check className="w-4 h-4" />
          ) : (
            <Globe className="w-4 h-4" />
          ),
        onClick: () => updateSettings({lang: code}),
      })),
    });
  }, [lang, settings.lang, updateSettings]);

  const exportBackup = useCallback(async () => {
    const file = buildBackup(tracks, favorites, playlists, settings);
    const day = new Date().toISOString().slice(0, 10);
    await saveTextFile(`aura-backup-${day}.json`, JSON.stringify(file, null, 2));
  }, [favorites, playlists, settings, tracks]);

  const importBackup = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      const parsed = parseBackup(await file.text());
      if (!parsed) {
        toast(t(lang, 'backupInvalid'));
        return;
      }
      const result = restoreBackup(parsed, tracks, favorites, playlists);
      setFavorites(new Set(result.favorites));
      saveFavorites(result.favorites);
      setPlaylists(result.playlists);
      savePlaylists(result.playlists);
      updateSettings(result.settings);
      toast(
        result.missing > 0
          ? `${t(lang, 'backupRestored')} · ${result.missing} ${t(lang, 'backupMissing')}`
          : t(lang, 'backupRestored'),
      );
    },
    [favorites, lang, playlists, toast, tracks, updateSettings],
  );

  const openSettingsSheet = useCallback(() => {
    setSheet({
      title: t(lang, 'settings'),
      actions: [
        {
          id: 'eq',
          label: t(lang, 'equalizer'),
          icon: <SlidersHorizontal className="w-4 h-4" />,
          onClick: () => setIsEqOpen(true),
        },
        {
          id: 'speed',
          label: `${settings.playbackRate}x`,
          icon: <Gauge className="w-4 h-4" />,
          onClick: cycleSpeed,
        },
        {
          id: 'sleep',
          label:
            player.sleepTimerSeconds !== null
              ? t(lang, 'cancelTimer')
              : t(lang, 'sleepTimer'),
          icon: <Moon className="w-4 h-4" />,
          onClick: openSleepMenu,
        },
        ...(tracks.some((tr) => tr.hidden)
          ? [
              {
                id: 'show-hidden',
                label: t(lang, 'showHidden'),
                icon: <Check className="w-4 h-4" />,
                onClick: () => void unhideAll(),
              },
            ]
          : []),
        {
          id: 'lang',
          label: t(lang, 'language'),
          icon: <Globe className="w-4 h-4" />,
          onClick: openLanguageMenu,
        },
        ...(isNativeApp && !adsRemoved
          ? [
              {
                id: 'remove-ads',
                label: t(lang, 'removeAds'),
                icon: <Ban className="w-4 h-4" />,
                onClick: () => void handleRemoveAds(),
              },
              {
                id: 'restore-purchase',
                label: t(lang, 'restorePurchase'),
                icon: <RotateCcw className="w-4 h-4" />,
                onClick: () => void handleRestorePurchase(),
              },
            ]
          : []),
        ...(isNativeApp && TEST_BUILD
          ? [
              {
                id: 'test-ad',
                label: 'Testar anúncio agora',
                icon: <Ban className="w-4 h-4" />,
                onClick: () =>
                  void debugShowAd(
                    () => playerRef.current.pauseAudio(),
                    () => void playerRef.current.playAudio(),
                  ),
              },
            ]
          : []),
        ...(isNativeApp && adPrivacyRequired
          ? [
              {
                id: 'ad-privacy',
                label: t(lang, 'adPrivacyOptions'),
                icon: <ShieldCheck className="w-4 h-4" />,
                onClick: () => void openPrivacyOptions(),
              },
            ]
          : []),
        {
          id: 'backup',
          label: t(lang, 'backup'),
          icon: <DatabaseBackup className="w-4 h-4" />,
          onClick: () =>
            setSheet({
              title: t(lang, 'backup'),
              actions: [
                {
                  id: 'backup-export',
                  label: t(lang, 'backupExport'),
                  icon: <Download className="w-4 h-4" />,
                  onClick: () => void exportBackup(),
                },
                {
                  id: 'backup-import',
                  label: t(lang, 'backupImport'),
                  icon: <Upload className="w-4 h-4" />,
                  onClick: () => backupInputRef.current?.click(),
                },
              ],
            }),
        },
        {
          id: 'privacy',
          label: t(lang, 'privacyPolicy'),
          icon: <ShieldCheck className="w-4 h-4" />,
          onClick: () => {
            setDocView({url: '/politica-de-privacidade.html', title: t(lang, 'privacyPolicy')});
          },
        },
        {
          id: 'terms',
          label: t(lang, 'termsOfUse'),
          icon: <FileText className="w-4 h-4" />,
          onClick: () => {
            setDocView({url: '/termos-de-uso.html', title: t(lang, 'termsOfUse')});
          },
        },
        {
          id: 'clear',
          label: t(lang, 'clearLibrary'),
          icon: <Trash2 className="w-4 h-4" />,
          danger: true,
          onClick: () =>
            setDialog({
              mode: 'confirm',
              message: t(lang, 'clearLibraryConfirm'),
              confirmLabel: t(lang, 'delete'),
              danger: true,
              onConfirm: async () => {
                setDialog(null);
                await clearAllTracksAndBlobs().catch(() => {});
                setTracks([]);
                setFavorites(new Set());
                setRecents([]);
                setPlaylists([]);
                saveFavorites([]);
                saveRecents([]);
                savePlaylists([]);
                player.resetPlayer();
                toast(t(lang, 'clearLibrary'));
              },
            }),
        },
      ],
    });
  }, [
    adPrivacyRequired,
    adsRemoved,
    exportBackup,
    handleRemoveAds,
    handleRestorePurchase,
    isNativeApp,
    cycleSpeed,
    lang,
    openLanguageMenu,
    openSleepMenu,
    player,
    settings.playbackRate,
    toast,
    tracks,
    unhideAll,
  ]);

  const queueUpcoming = useMemo(() => {
    const idx = player.currentTrackId ? player.queue.indexOf(player.currentTrackId) : -1;
    return player.queue
      .slice(idx + 1)
      .map((id) => visibleTracks.find((tr) => tr.id === id))
      .filter((tr): tr is AuraTrack => Boolean(tr));
  }, [player.currentTrackId, player.queue, visibleTracks]);

  const openQueueSheet = useCallback(() => {
    if (queueUpcoming.length === 0) {
      toast(t(lang, 'noMoreQueue'));
      return;
    }
    setIsQueueOpen(true);
  }, [lang, queueUpcoming.length, toast]);

  const queueRemove = useCallback(
    (id: string) => player.setQueue((q) => q.filter((x) => x !== id)),
    [player],
  );

  const queueMove = useCallback(
    (id: string, direction: -1 | 1) => {
      const pos = queueUpcoming.findIndex((tr) => tr.id === id);
      const neighbor = queueUpcoming[pos + direction];
      if (!neighbor) return;
      player.setQueue((q) => {
        const next = [...q];
        const a1 = next.indexOf(id);
        const b1 = next.indexOf(neighbor.id);
        if (a1 < 0 || b1 < 0) return q;
        [next[a1], next[b1]] = [next[b1], next[a1]];
        return next;
      });
    },
    [player, queueUpcoming],
  );

  const recentTracks = useMemo(
    () =>
      recents
        .map((id) => visibleTracks.find((tr) => tr.id === id))
        .filter((tr): tr is AuraTrack => Boolean(tr))
        .slice(0, 5),
    [recents, visibleTracks]
  );

  const pickerPlaylist = playlists.find((p) => p.id === pickerPlaylistId) ?? null;
  const pickerAvailableTracks = useMemo(() => {
    if (!pickerPlaylist) return [];
    return visibleTracks.filter((tr) => !pickerPlaylist.tracks.includes(tr.id));
  }, [pickerPlaylist, visibleTracks]);

  const currentCover = player.currentTrack?.cover || DEFAULT_COVER;
  const progressPct =
    player.duration > 0 ? Math.min(100, (player.currentTime / player.duration) * 100) : 0;

  const openCategory = (cat: CategoryType) => {
    setCategory(cat);
    setOpenPlaylistId(null);
    setGroup(null);
    setActiveTab('musicas');
    setView('category');
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files.length > 0) {
          void importFiles(e.dataTransfer.files);
        }
      }}
      style={{
        backgroundColor: 'var(--aura-bg)',
        color: 'var(--aura-text)',
        backgroundImage: `linear-gradient(180deg, var(--aura-tint) 0%, transparent 620px)`,
      }}
      className="aura-theme-transition min-h-screen w-full flex flex-col"
    >
      {/* Hidden File & Folder Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.m4a,.m4b,.mp4,.aac,.wav,.flac,.ogg,.oga,.opus,.webm,.weba,.3gp,.mka,.amr"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void importFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        {...({webkitdirectory: ''} as Record<string, string>)}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void importFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Drag Overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center border-2 border-dashed border-white m-4 rounded-3xl pointer-events-none text-white">
          <UploadCloud className="w-12 h-12 mb-2" />
          <p className="text-sm font-medium">{t(lang, 'dropHere')}</p>
        </div>
      )}

      {/* Main Responsive Shell */}
      <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col min-h-screen">
        {view === 'home' ? (
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className={`flex-1 flex flex-col ${player.currentTrack ? 'pb-28' : 'pb-10'}`}
          >
            {/* Aura Top Header Banner */}
            <header
              style={{'--aura-cover': `url("${currentCover}")`} as React.CSSProperties}
              className="aura-header-backdrop rounded-b-[30px] px-5 max-[399px]:px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-5 flex flex-col justify-between gap-4 min-h-[280px] sm:min-h-[310px]"
            >
              {/* Top Controls Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={openSettingsSheet}
                    aria-label={t(lang, 'settings')}
                    style={{
                      backgroundColor: 'var(--aura-surface)',
                      borderColor: 'var(--aura-border)',
                    }}
                    className="w-10 h-10 max-[399px]:w-9 max-[399px]:h-9 shrink-0 rounded-full border grid place-items-center hover:opacity-80 transition"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <h1 className="font-display text-base font-bold tracking-wider shrink-0">Aura</h1>
                  <OfflineIndicator />
                </div>

                <div className="flex items-center gap-1.5 max-[399px]:gap-1 shrink-0">
                  {!Capacitor.isNativePlatform() && <PWAInstallButton lang={lang} compact />}
                  {isNativeApp && !adsRemoved && isOnline && (
                    <button
                      type="button"
                      onClick={() => void handleRemoveAds()}
                      aria-label={t(lang, 'removeAds')}
                      style={{
                        backgroundColor: 'var(--aura-surface)',
                        borderColor: 'var(--aura-border)',
                        color: 'var(--aura-text)',
                      }}
                      className="min-h-[38px] px-3 max-[399px]:px-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1 hover:opacity-80 transition whitespace-nowrap border"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span className="max-[349px]:hidden">{t(lang, 'removeAdsShort')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openAddSheet}
                    style={{
                      backgroundColor: 'var(--aura-accent)',
                      color: 'var(--aura-accent-fg)',
                    }}
                    className="min-h-[38px] px-3.5 max-[399px]:px-3 rounded-full text-xs font-bold inline-flex items-center gap-1 hover:opacity-90 transition whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t(lang, 'add')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSearchOpen(true)}
                    aria-label={t(lang, 'searchPlaceholder')}
                    style={{
                      backgroundColor: 'var(--aura-surface)',
                      borderColor: 'var(--aura-border)',
                    }}
                    className="w-10 h-10 max-[399px]:w-9 max-[399px]:h-9 shrink-0 rounded-full border grid place-items-center hover:opacity-80 transition"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Active Track Hero Block */}
              <div className="space-y-3.5">
                <div className="flex items-center gap-4 min-w-0">
                  <button
                    type="button"
                    aria-label={t(lang, 'nowPlayingUpper')}
                    onClick={() => player.currentTrack && setIsNowPlayingOpen(true)}
                    className="shrink-0"
                  >
                    <img
                      src={currentCover}
                      alt=""
                      style={{
                        backgroundColor: 'var(--aura-surface)',
                        borderColor: 'var(--aura-border)',
                      }}
                      className="w-[78px] h-[78px] rounded-[18px] object-cover border shadow-xl"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-lg sm:text-xl font-bold truncate leading-tight">
                      {player.currentTrack
                        ? player.currentTrack.name
                        : t(lang, 'noTrackSelected')}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--aura-text-muted)] truncate mt-0.5">
                      {player.currentTrack
                        ? `${player.currentTrack.artist} · ${player.currentTrack.album}`
                        : t(lang, 'dragOrAdd')}
                    </p>
                  </div>
                </div>

                {/* Controls Row */}
                <div className="flex items-center justify-between gap-2">
                  {/* Volume (hidden on iOS where hardware buttons control volume) */}
                  {!isIOS ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateSettings({isMuted: !settings.isMuted})}
                        aria-label={t(lang, 'volume')}
                        className="p-1.5 text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]"
                      >
                        {settings.isMuted || settings.volume === 0 ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        value={settings.isMuted ? 0 : settings.volume}
                        aria-label={t(lang, 'volume')}
                        onChange={(e) =>
                          updateSettings({
                            volume: parseFloat(e.target.value),
                            isMuted: false,
                          })
                        }
                        style={{
                          background: `linear-gradient(to right, ${coverTheme.text} ${
                            (settings.isMuted ? 0 : settings.volume) * 100
                          }%, ${coverTheme.rangeTrack} ${(settings.isMuted ? 0 : settings.volume) * 100}%)`,
                        }}
                        className="aura-range w-16 sm:w-20 h-1 rounded-full"
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEqOpen(true)}
                      aria-label={t(lang, 'equalizer')}
                      style={{
                        backgroundColor: 'var(--aura-surface)',
                        borderColor: 'var(--aura-border)',
                      }}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-full border text-xs font-semibold"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>EQ</span>
                    </button>
                  )}

                  {/* Transport */}
                  <div className="flex items-center gap-1 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => updateSettings({shuffle: !settings.shuffle})}
                      aria-label={t(lang, 'shuffle')}
                      className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full transition ${
                        settings.shuffle
                          ? 'text-[var(--aura-text)] bg-[var(--aura-surface-hover)]'
                          : 'text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]'
                      }`}
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={!player.currentTrack}
                      onClick={() => player.playPreviousTrack()}
                      aria-label={t(lang, 'prevTrack')}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full disabled:opacity-40"
                    >
                      <SkipBack className="w-5 h-5 fill-current" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        visibleTracks.length === 0
                          ? fileInputRef.current?.click()
                          : void player.togglePlay()
                      }
                      aria-label={player.isPlaying ? t(lang, 'pause') : t(lang, 'play')}
                      style={{
                        backgroundColor: 'var(--aura-accent)',
                        color: 'var(--aura-accent-fg)',
                      }}
                      className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition"
                    >
                      {player.isPlaying ? (
                        <Pause className="w-6 h-6 fill-current" />
                      ) : (
                        <Play className="w-6 h-6 fill-current ml-0.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={!player.currentTrack}
                      onClick={() => player.playNextTrack(false)}
                      aria-label={t(lang, 'nextTrack')}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full disabled:opacity-40"
                    >
                      <SkipForward className="w-5 h-5 fill-current" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const next = player.cycleRepeat();
                        toast(
                          ['Repetir: desligado', 'Repetir: lista', 'Repetir: faixa'][next]
                        );
                      }}
                      aria-label={t(lang, 'repeat')}
                      className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full transition ${
                        settings.repeatMode > 0
                          ? 'text-[var(--aura-text)] bg-[var(--aura-surface-hover)]'
                          : 'text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]'
                      }`}
                    >
                      {settings.repeatMode === 2 ? (
                        <Repeat1 className="w-4 h-4" />
                      ) : (
                        <Repeat className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={!player.currentTrack}
                      onClick={() =>
                        player.currentTrack && toggleFavorite(player.currentTrack.id)
                      }
                      aria-label={t(lang, 'favorites')}
                      className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full disabled:opacity-40 transition ${
                        player.currentTrack && favorites.has(player.currentTrack.id)
                          ? 'text-red-500'
                          : 'text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          player.currentTrack && favorites.has(player.currentTrack.id)
                            ? 'fill-current'
                            : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <input
                    type="range"
                    min={0}
                    max={player.duration || 1}
                    step={0.1}
                    value={Math.min(player.currentTime, player.duration || 1)}
                    aria-label={t(lang, 'progress')}
                    onChange={(e) => player.seekTo(parseFloat(e.target.value))}
                    style={{
                      background: `linear-gradient(to right, ${coverTheme.text} ${progressPct}%, ${coverTheme.rangeTrack} ${progressPct}%)`,
                    }}
                    className="aura-range w-full h-1.5 rounded-full"
                  />
                  <div className="flex justify-between text-[10px] font-mono-tabular text-[var(--aura-text-muted)] mt-1">
                    <span>{formatDuration(player.currentTime)}</span>
                    <span>{formatDuration(player.duration)}</span>
                  </div>
                </div>
              </div>
            </header>

            {/* Responsive Home Grid: 2x2 Categories + Recently Played */}
            <div className="px-4 sm:px-6 pt-5 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* 2x2 Category Cards */}
              <main className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    id: 'local' as CategoryType,
                    title: t(lang, 'localMusic'),
                    sub: tCount(lang, 'song', visibleTracks.length),
                    icon: <Music4 className="w-5 h-5" />,
                  },
                  {
                    id: 'favorites' as CategoryType,
                    title: t(lang, 'favorites'),
                    sub: tCount(lang, 'song', favorites.size),
                    icon: <Heart className="w-5 h-5" />,
                  },
                  {
                    id: 'playlists' as CategoryType,
                    title: t(lang, 'playlists'),
                    sub: tCount(lang, 'playlist', playlists.length),
                    icon: <Disc className="w-5 h-5" />,
                  },
                  {
                    id: 'added' as CategoryType,
                    title: t(lang, 'recentlyAdded'),
                    sub: tCount(lang, 'song', Math.min(visibleTracks.length, 50)),
                    icon: <Sparkles className="w-5 h-5" />,
                  },
                ].map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => openCategory(card.id)}
                    style={{
                      backgroundColor: 'var(--aura-surface)',
                      borderColor: 'var(--aura-border)',
                    }}
                    className="flex items-center gap-3 p-3.5 rounded-[20px] border hover:bg-[var(--aura-surface-hover)] active:scale-[0.98] transition text-left min-h-[78px]"
                  >
                    <div
                      style={{
                        backgroundColor: 'var(--aura-surface-hover)',
                        color: 'var(--aura-accent)',
                      }}
                      className="w-11 h-11 rounded-[14px] grid place-items-center shrink-0"
                    >
                      {card.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold leading-tight truncate">
                        {card.title}
                      </h3>
                      <p className="text-xs text-[var(--aura-text-muted)] mt-0.5 truncate">
                        {card.sub}
                      </p>
                    </div>
                  </button>
                ))}
              </main>

              {/* Recently Played */}
              <section>
                <div className="flex items-center justify-between mb-3 px-1">
                  <h2 className="text-xs font-semibold tracking-widest uppercase text-[var(--aura-text-muted)]">
                    {t(lang, 'recentlyPlayed')}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsEqOpen(true)}
                    className="text-xs font-medium text-[var(--aura-text-muted)] hover:text-[var(--aura-text)] inline-flex items-center gap-1 transition"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{t(lang, 'equalizer')}</span>
                  </button>
                </div>

                <ul
                  style={{
                    backgroundColor: 'var(--aura-surface)',
                    borderColor: 'var(--aura-border)',
                  }}
                  className="rounded-[20px] overflow-hidden border divide-y divide-[var(--aura-border)]"
                >
                  {recentTracks.length === 0 ? (
                    <li className="flex flex-col items-center gap-2 py-8 px-4 text-center text-[var(--aura-text-muted)]">
                      <Music4 className="w-8 h-8 opacity-60" />
                      <p className="text-sm">{t(lang, 'recentEmpty')}</p>
                    </li>
                  ) : (
                    recentTracks.map((tr) => (
                      <li key={tr.id}>
                        <button
                          type="button"
                          onClick={() =>
                            void player.loadTrackById(tr.id, {
                              customQueue: recentTracks.map((r) => r.id),
                            })
                          }
                          className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-[var(--aura-surface-hover)] transition"
                        >
                          <AuraTrackArt
                            src={tr.cover}
                            label={tr.name}
                            className="w-11 h-11 rounded-xl"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold truncate">{tr.name}</p>
                            <p className="text-xs text-[var(--aura-text-muted)] truncate mt-0.5">
                              {tr.artist}
                            </p>
                          </div>
                          <Play className="w-4 h-4 text-[var(--aura-accent)] fill-current shrink-0" />
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </section>
            </div>
          </div>
        ) : (
          <AuraCategoryView
            category={category}
            activeTab={activeTab}
            sortMode={settings.sortMode}
            openPlaylistId={openPlaylistId}
            group={group}
            tracks={tracks}
            playlists={playlists}
            favorites={favorites}
            currentTrackId={player.currentTrackId}
            isPlaying={player.isPlaying}
            lang={lang}
            rtl={isRtl}
            onBack={() => {
              if (openPlaylistId || group) {
                setOpenPlaylistId(null);
                setGroup(null);
              } else {
                setView('home');
              }
            }}
            onOpenSearch={() => setIsSearchOpen(true)}
            onChangeTab={(tab) => {
              setActiveTab(tab);
              setGroup(null);
            }}
            onCycleSort={() => {
              const next = ((settings.sortMode + 1) % 4) as SortMode;
              updateSettings({sortMode: next});
            }}
            onShufflePlay={(list) => {
              if (list.length === 0) return;
              updateSettings({shuffle: true});
              const pick = list[Math.floor(Math.random() * list.length)];
              void player.loadTrackById(pick.id, {
                autoplay: true,
                customQueue: list.map((tr) => tr.id),
              });
            }}
            onPlayTrack={(tr, list) =>
              void player.loadTrackById(tr.id, {
                autoplay: true,
                customQueue: list.map((item) => item.id),
              })
            }
            onOpenTrackMenu={openTrackMenu}
            onCreatePlaylist={() => createPlaylist()}
            onOpenPlaylist={(id) => setOpenPlaylistId(id)}
            onOpenPlaylistMenu={openPlaylistMenu}
            onOpenTrackPicker={(pl) => setPickerPlaylistId(pl.id)}
            onSelectGroup={(field, value) => setGroup({field, value})}
          />
        )}
      </div>

      {/* Aura Floating Mini-Player */}
      {player.currentTrack && (
        <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 w-[calc(100%-16px)] max-w-4xl z-30 pb-safe">
          <div
            style={{
              backgroundColor: 'var(--aura-bg-elevated)',
              borderColor: 'var(--aura-border)',
              color: 'var(--aura-text)',
            }}
            className="aura-theme-transition relative rounded-[20px] border backdrop-blur-md shadow-2xl overflow-hidden px-3.5 py-2 flex items-center justify-between gap-2"
          >
            <div
              className="absolute left-0 bottom-0 h-[3px] transition-all duration-150"
              style={{width: `${progressPct}%`, backgroundColor: 'var(--aura-accent)'}}
            />

            <button
              type="button"
              onClick={() => setIsNowPlayingOpen(true)}
              className="flex-1 min-w-0 flex items-center gap-3 text-left min-h-[44px]"
            >
              <AuraTrackArt
                src={player.currentTrack.cover}
                label={player.currentTrack.name}
                className="w-11 h-11 rounded-xl"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-semibold truncate">
                  {player.currentTrack.name}
                </p>
                <p className="text-[11px] sm:text-xs text-[var(--aura-text-muted)] truncate">
                  {player.currentTrack.artist}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void player.togglePlay()}
                aria-label={player.isPlaying ? t(lang, 'pause') : t(lang, 'play')}
                style={{
                  backgroundColor: 'var(--aura-accent)',
                  color: 'var(--aura-accent-fg)',
                }}
                className="w-10 h-10 rounded-full grid place-items-center hover:scale-105 active:scale-95 transition"
              >
                {player.isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => player.playNextTrack(false)}
                aria-label={t(lang, 'nextTrack')}
                className="min-h-[44px] min-w-[44px] grid place-items-center text-[var(--aura-text-muted)] hover:text-[var(--aura-text)] transition"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search Overlay */}
      <AuraSearchPanel
        isOpen={isSearchOpen}
        tracks={tracks}
        currentTrackId={player.currentTrackId}
        isPlaying={player.isPlaying}
        lang={lang}
        rtl={isRtl}
        onClose={() => setIsSearchOpen(false)}
        onPlayTrack={(tr, list) =>
          void player.loadTrackById(tr.id, {
            autoplay: true,
            customQueue: list.map((item) => item.id),
          })
        }
        onOpenTrackMenu={openTrackMenu}
      />

      {/* Fullscreen Now Playing (Circular Cover + Spectrum + Lyrics + EQ + Sleep) */}
      <AuraNowPlaying
        isOpen={isNowPlayingOpen}
        track={player.currentTrack}
        isFavorite={
          player.currentTrack ? favorites.has(player.currentTrack.id) : false
        }
        isPlaying={player.isPlaying}
        currentTime={player.currentTime}
        duration={player.duration}
        settings={settings}
        lang={lang}
        coverTheme={coverTheme}
        sleepTimerSeconds={player.sleepTimerSeconds}
        analyser={player.analyserNode}
        onClose={() => setIsNowPlayingOpen(false)}
        onTogglePlay={() => void player.togglePlay()}
        onPrev={() => player.playPreviousTrack()}
        onNext={() => player.playNextTrack(false)}
        onSeek={player.seekTo}
        onToggleShuffle={() => updateSettings({shuffle: !settings.shuffle})}
        onCycleRepeat={() => {
          const next = player.cycleRepeat();
          toast(['Repetir: desligado', 'Repetir: lista', 'Repetir: faixa'][next]);
        }}
        onToggleFavorite={() =>
          player.currentTrack && toggleFavorite(player.currentTrack.id)
        }
        onAddToPlaylist={() =>
          player.currentTrack && openAddToPlaylistSheet(player.currentTrack)
        }
        onOpenQueue={openQueueSheet}
        onOpenLyrics={() =>
          player.currentTrack &&
          setInfoModal({mode: 'lyrics', track: player.currentTrack})
        }
        onOpenInfo={() =>
          player.currentTrack &&
          setInfoModal({mode: 'info', track: player.currentTrack})
        }
        onCycleSpeed={cycleSpeed}
        onOpenSleep={openSleepMenu}
        onOpenEq={() => setIsEqOpen(true)}
        onToggleVisualMode={() =>
          updateSettings({
            npVisualMode:
              settings.npVisualMode === 'vinyl' ? 'spectrum' : 'vinyl',
          })
        }
      />

      {/* 5-Band Equalizer */}
      <EqualizerPanel
        lang={lang}
        isOpen={isEqOpen}
        isIOS={isIOS}
        onClose={() => setIsEqOpen(false)}
        gains={settings.eqGains}
        activePresetId={settings.eqPresetId}
        onSelectPreset={(presetId, gains) =>
          updateSettings({eqPresetId: presetId, eqGains: gains})
        }
        onChangeGain={(bandIdx, val) => {
          const next = [...settings.eqGains] as [number, number, number, number, number];
          next[bandIdx] = val;
          updateSettings({eqPresetId: 'custom', eqGains: next});
        }}
      />

      <AuraSplash lang={lang} />

      <AuraQueueModal
        isOpen={isQueueOpen}
        current={player.currentTrack}
        upcoming={queueUpcoming}
        lang={lang}
        rtl={isRtl}
        onClose={() => setIsQueueOpen(false)}
        onPlay={(id) => void player.loadTrackById(id)}
        onRemove={queueRemove}
        onMove={queueMove}
      />

      <AuraDocModal doc={docView} lang={lang} rtl={isRtl} onClose={() => setDocView(null)} />

      <input
        ref={backupInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          void importBackup(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Song Info / Lyrics Modal */}
      <AuraInfoModal
        mode={infoModal?.mode ?? null}
        track={infoModal?.track ?? null}
        liveDuration={player.duration}
        lang={lang}
        rtl={isRtl}
        onClose={() => setInfoModal(null)}
      />

      {/* Playlist Track Picker */}
      <AuraTrackPickerModal
        isOpen={Boolean(pickerPlaylist)}
        playlist={pickerPlaylist}
        availableTracks={pickerAvailableTracks}
        lang={lang}
        onClose={() => setPickerPlaylistId(null)}
        onConfirm={(ids) => {
          if (!pickerPlaylist) return;
          setPlaylists((prev) => {
            const next = prev.map((p) =>
              p.id === pickerPlaylist.id
                ? {...p, tracks: [...p.tracks, ...ids]}
                : p
            );
            savePlaylists(next);
            return next;
          });
          setPickerPlaylistId(null);
          toast(`${ids.length} adicionada(s)`);
        }}
      />

      {/* Bottom Action Sheet */}
      <AuraActionSheet
        isOpen={Boolean(sheet)}
        title={sheet?.title}
        actions={sheet?.actions ?? []}
        onClose={() => setSheet(null)}
        rtl={isRtl}
      />

      {/* Custom Dialog */}
      <AuraDialog
        isOpen={Boolean(dialog)}
        mode={dialog?.mode ?? 'confirm'}
        title={dialog?.title}
        message={dialog?.message}
        defaultValue={dialog?.defaultValue}
        confirmLabel={dialog?.confirmLabel ?? t(lang, 'ok')}
        cancelLabel={t(lang, 'cancel')}
        danger={dialog?.danger}
        rtl={isRtl}
        onConfirm={(val) => dialog?.onConfirm(val)}
        onCancel={() => setDialog(null)}
      />

      {/* Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          style={{
            backgroundColor: 'var(--aura-bg-elevated)',
            color: 'var(--aura-text)',
            borderColor: 'var(--aura-border)',
          }}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[80] max-w-[86vw] text-center px-4 py-2 rounded-full border text-xs font-semibold shadow-2xl"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
