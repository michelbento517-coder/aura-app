import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowDownAZ, ArrowLeft, MoreVertical, Plus, Search, Shuffle} from 'lucide-react';
import {t, tCount} from '../../lib/i18n';
import type {
  AuraPlaylist,
  AuraTrack,
  CategoryTab,
  CategoryType,
  LangCode,
  SortMode,
} from '../../types/aura';
import {LETTERS, collate, collateByLetter, letterOf} from '../../lib/alphabet';
import {AuraTrackArt} from './AuraTrackArt';

interface AuraCategoryViewProps {
  category: CategoryType;
  activeTab: CategoryTab;
  sortMode: SortMode;
  openPlaylistId: string | null;
  group: {field: 'artist' | 'album' | 'folder'; value: string} | null;
  tracks: AuraTrack[];
  playlists: AuraPlaylist[];
  favorites: Set<string>;
  currentTrackId: string | null;
  isPlaying: boolean;
  lang: LangCode;
  rtl?: boolean;
  onBack: () => void;
  onOpenSearch: () => void;
  onChangeTab: (tab: CategoryTab) => void;
  onCycleSort: () => void;
  onShufflePlay: (list: AuraTrack[]) => void;
  onPlayTrack: (track: AuraTrack, list: AuraTrack[]) => void;
  onOpenTrackMenu: (track: AuraTrack) => void;
  onCreatePlaylist: () => void;
  onOpenPlaylist: (id: string) => void;
  onOpenPlaylistMenu: (playlist: AuraPlaylist) => void;
  onOpenTrackPicker: (playlist: AuraPlaylist) => void;
  onSelectGroup: (field: 'artist' | 'album' | 'folder', value: string) => void;
}

interface AlphabetIndexProps {
  letters: string[];
  available: Set<string>;
  onJump: (letter: string, smooth: boolean) => void;
  /** Altura da barra superior fixa: a coluna de letras começa logo abaixo dela. */
  topOffset: number;
}

const AlphabetIndex: React.FC<AlphabetIndexProps> = ({letters, available, onJump, topOffset}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lastRef = useRef<string | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const [height, setHeight] = useState(0);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const update = () => setHeight(el.clientHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      window.clearTimeout(hideTimer.current);
    };
  }, []);

  // Pouco espaço: mostra só algumas letras (as outras viram pontos) em vez de sobrepor tudo.
  const slot = height > 0 ? height / letters.length : 14;
  const step = slot >= 11 ? 1 : slot >= 7 ? 2 : 3;

  const letterAt = (clientY: number): string => {
    const rect = trackRef.current!.getBoundingClientRect();
    const i = Math.floor(((clientY - rect.top) / rect.height) * letters.length);
    return letters[Math.min(letters.length - 1, Math.max(0, i))];
  };

  const fire = (letter: string, smooth: boolean) => {
    window.clearTimeout(hideTimer.current);
    setActive(letter);
    onJump(letter, smooth);
  };

  return (
    <div
      role="group"
      aria-label="A–Z"
      style={{
        position: 'sticky',
        top: topOffset,
        height: `calc(100vh - ${topOffset}px)`,
        alignSelf: 'flex-start',
      }}
      className="w-7 pt-2 pb-24 flex flex-col select-none touch-none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        const l = letterAt(e.clientY);
        lastRef.current = l;
        fire(l, true);
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const l = letterAt(e.clientY);
        if (l !== lastRef.current) {
          lastRef.current = l;
          fire(l, false);
        }
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        lastRef.current = null;
        hideTimer.current = window.setTimeout(() => setActive(null), 650);
      }}
      onPointerCancel={() => {
        lastRef.current = null;
        hideTimer.current = window.setTimeout(() => setActive(null), 250);
      }}
    >
      <div ref={trackRef} className="relative flex-1 min-h-0 flex flex-col">
        {active && (
          <div
            key={active}
            aria-hidden="true"
            style={{
              backgroundColor: 'var(--aura-bg-elevated)',
              borderColor: 'var(--aura-border)',
              color: 'var(--aura-text)',
            }}
            className="aura-letter-pop absolute right-full mr-3 top-1/2 w-14 h-14 rounded-2xl border shadow-xl flex items-center justify-center text-2xl font-extrabold pointer-events-none z-30"
          >
            {active}
          </div>
        )}
        {letters.map((l, i) => {
          const isActive = active === l;
          const has = available.has(l);
          const show = i % step === 0 || isActive;
          return (
            <div
              key={l}
              aria-hidden="true"
              className="flex-1 min-h-0 flex items-center justify-center text-[10px] leading-none font-bold"
            >
              <span
                style={{
                  transform: isActive ? 'scale(1.9)' : 'scale(1)',
                  color: isActive ? 'var(--aura-text)' : 'var(--aura-text-muted)',
                  opacity: isActive ? 1 : has ? 1 : 0.35,
                }}
                className="transition-transform duration-150 ease-out"
              >
                {show ? l : '·'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AuraCategoryView: React.FC<AuraCategoryViewProps> = ({
  category,
  activeTab,
  sortMode,
  openPlaylistId,
  group,
  tracks,
  playlists,
  favorites,
  currentTrackId,
  isPlaying,
  lang,
  rtl = false,
  onBack,
  onOpenSearch,
  onChangeTab,
  onCycleSort,
  onShufflePlay,
  onPlayTrack,
  onOpenTrackMenu,
  onCreatePlaylist,
  onOpenPlaylist,
  onOpenPlaylistMenu,
  onOpenTrackPicker,
  onSelectGroup,
}) => {
  const listRef = useRef<HTMLUListElement | null>(null);
  const topBarRef = useRef<HTMLDivElement | null>(null);
  const jumpTokenRef = useRef(0);
  const [topOffset, setTopOffset] = useState(56);

  useEffect(() => {
    const el = topBarRef.current;
    if (!el) return;
    const update = () => setTopOffset(el.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const visibleTracks = useMemo(() => tracks.filter((tr) => !tr.hidden), [tracks]);

  const activeList = useMemo(() => {
    let base: AuraTrack[] = [];
    if (category === 'favorites') {
      base = visibleTracks.filter((tr) => favorites.has(tr.id));
    } else if (category === 'added') {
      return [...visibleTracks].sort((a, b) => b.added - a.added).slice(0, 50);
    } else if (category === 'playlists') {
      const pl = playlists.find((p) => p.id === openPlaylistId);
      base = pl
        ? pl.tracks
            .map((id) => visibleTracks.find((tr) => tr.id === id))
            .filter((tr): tr is AuraTrack => Boolean(tr))
        : [];
    } else {
      base = visibleTracks;
    }

    if (group) {
      base = base.filter((tr) => tr[group.field] === group.value);
    }

    const sorted = [...base];
    if (sortMode === 0) sorted.sort((a, b) => collateByLetter(a.name, b.name));
    else if (sortMode === 1) sorted.sort((a, b) => collateByLetter(b.name, a.name));
    else if (sortMode === 2) sorted.sort((a, b) => collateByLetter(a.artist, b.artist) || collate(a.name, b.name));
    else sorted.sort((a, b) => b.added - a.added);
    return sorted;
  }, [category, favorites, group, openPlaylistId, playlists, sortMode, visibleTracks]);

  const groupedItems = useMemo(() => {
    if (category === 'playlists' || group || activeTab === 'musicas') return null;
    const field =
      activeTab === 'artistas' ? 'artist' : activeTab === 'albuns' ? 'album' : 'folder';
    const map = new Map<string, {count: number; cover: string | null}>();
    for (const tr of activeList) {
      const val = tr[field] || '—';
      const entry = map.get(val) || {count: 0, cover: null};
      entry.count++;
      if (!entry.cover && tr.cover) entry.cover = tr.cover;
      map.set(val, entry);
    }
    return {
      field: field as 'artist' | 'album' | 'folder',
      entries: [...map.entries()].sort((a, b) => collateByLetter(a[0], b[0])),
    };
  }, [activeList, activeTab, category, group]);

  const openPl = category === 'playlists' ? playlists.find((p) => p.id === openPlaylistId) ?? null : null;

  const headerTitle = openPl
    ? openPl.name
    : group
    ? group.value
    : category === 'favorites'
    ? t(lang, 'favorites')
    : category === 'playlists'
    ? t(lang, 'playlistsFull')
    : category === 'added'
    ? t(lang, 'recentlyAdded')
    : t(lang, 'localMusic');

  const sortLabels = ['A-Z', 'Z-A', t(lang, 'artist'), t(lang, 'recentSort')];

  const indexEnabled =
    !(category === 'playlists' && !openPlaylistId) &&
    category !== 'added' &&
    activeList.length > 0 &&
    (Boolean(groupedItems) || sortMode !== 3);
  const descending = !groupedItems && sortMode === 1;
  const indexLetters = useMemo(() => (descending ? [...LETTERS].reverse() : LETTERS), [descending]);
  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    if (groupedItems) {
      for (const [name] of groupedItems.entries) set.add(letterOf(name));
    } else {
      for (const tr of activeList) set.add(letterOf(sortMode === 2 ? tr.artist : tr.name));
    }
    return set;
  }, [activeList, groupedItems, sortMode]);

  const handleLetterJump = (letter: string, smooth: boolean) => {
    const list = listRef.current;
    if (!list) return;
    const rows = [...list.querySelectorAll<HTMLElement>('li[data-letter]')];
    // Letra sem músicas: vai para a próxima letra que tenha; depois da última, vai ao fim.
    let target: HTMLElement | undefined;
    for (let i = Math.max(0, indexLetters.indexOf(letter)); i < indexLetters.length && !target; i++) {
      target = rows.find((li) => li.dataset.letter === indexLetters[i]);
    }
    if (!target) target = rows[rows.length - 1];
    if (!target) return;
    const place = (behavior: ScrollBehavior) => {
      const top = target.getBoundingClientRect().top + window.scrollY - topOffset;
      window.scrollTo({top: Math.max(0, top), behavior});
    };
    place(smooth ? 'smooth' : 'auto');
    // As linhas fora da tela têm altura estimada; ao aparecerem podem deslocar o destino
    // alguns pixels. Depois do salto, corrige a posição (só se nenhum outro salto começou).
    const token = ++jumpTokenRef.current;
    window.setTimeout(
      () => {
        if (jumpTokenRef.current !== token || !target.isConnected) return;
        const off = target.getBoundingClientRect().top - topOffset;
        if (Math.abs(off) > 2) place('auto');
      },
      smooth ? 800 : 250,
    );
    // Animação simples: a linha de destino pisca.
    target.classList.remove('aura-row-flash');
    void target.offsetWidth;
    target.classList.add('aura-row-flash');
  };

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      style={{backgroundColor: 'var(--aura-bg)', color: 'var(--aura-text)'}}
      className="aura-theme-transition flex flex-col flex-1 h-full min-h-0"
    >
      {/* Top Bar */}
      <div
        ref={topBarRef}
        style={{
          backgroundColor: 'var(--aura-header-bottom)',
          borderColor: 'var(--aura-border)',
          paddingTop: 'calc(0.75rem + env(safe-area-inset-top, 0px))',
        }}
        className="sticky top-0 z-20 backdrop-blur-md flex items-center justify-between px-4 pb-3 border-b"
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label={t(lang, 'cancel')}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--aura-text-muted)] hover:text-[var(--aura-text)] hover:bg-[var(--aura-surface)] transition shrink-0"
          >
            <ArrowLeft className={`w-5 h-5 ${rtl ? 'scale-x-[-1]' : ''}`} />
          </button>
          <h2 className="font-display text-lg font-bold tracking-wide truncate">{headerTitle}</h2>
        </div>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label={t(lang, 'searchPlaceholder')}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--aura-text-muted)] hover:text-[var(--aura-text)] hover:bg-[var(--aura-surface)] transition shrink-0"
        >
          <Search className="w-5 h-5" />
        </button>
      </div>

      {/* Category Tabs */}
      {category !== 'playlists' && (
        <div
          style={{borderColor: 'var(--aura-border)'}}
          className="flex items-center justify-between px-4 border-b text-sm"
        >
          {(
            [
              ['musicas', t(lang, 'songs')],
              ['artistas', t(lang, 'artists')],
              ['albuns', t(lang, 'albums')],
              ['pastas', t(lang, 'folders')],
            ] as Array<[CategoryTab, string]>
          ).map(([tabId, label]) => {
            const active = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => onChangeTab(tabId)}
                className={`relative py-3 px-2 min-h-[44px] transition whitespace-nowrap ${
                  active
                    ? 'text-[var(--aura-text)] font-semibold'
                    : 'text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]'
                }`}
              >
                <span>{label}</span>
                {active && (
                  <span
                    style={{backgroundColor: 'var(--aura-accent)'}}
                    className="absolute left-[14%] right-[14%] bottom-0 h-[3px] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Quick Actions */}
      {!(category === 'playlists' && !openPlaylistId) && (
        <div
          style={{borderColor: 'var(--aura-border)'}}
          className="flex items-center justify-between px-4 py-2.5 text-xs border-b"
        >
          <button
            type="button"
            onClick={() => onShufflePlay(activeList)}
            className="min-h-[40px] flex items-center gap-2 font-medium text-sm text-[var(--aura-text)] hover:opacity-80 transition"
          >
            <Shuffle className="w-4 h-4 text-[var(--aura-accent)]" />
            <span>{t(lang, 'shuffle')}</span>
          </button>

          <button
            type="button"
            onClick={onCycleSort}
            className="min-h-[40px] flex items-center gap-1.5 px-2.5 rounded-xl text-[var(--aura-text-muted)] hover:text-[var(--aura-text)] transition"
          >
            <ArrowDownAZ className="w-4 h-4" />
            <span>{sortLabels[sortMode]}</span>
          </button>
        </div>
      )}

      {/* Scrollable List + A-Z Index */}
      <div className="relative flex-1 flex min-h-0">
        <div className="flex-1 min-w-0 pb-28">
          <ul ref={listRef} className="divide-y divide-[var(--aura-border)]">
            {category === 'playlists' && !openPlaylistId ? (
              <>
                <li>
                  <button
                    type="button"
                    onClick={onCreatePlaylist}
                    className="w-full min-h-[52px] flex items-center gap-3 px-4 py-3 text-sm font-semibold hover:bg-[var(--aura-surface)] transition"
                  >
                    <Plus className="w-5 h-5" />
                    <span>{t(lang, 'newPlaylist')}</span>
                  </button>
                </li>
                {playlists.map((pl) => (
                  <li
                    key={pl.id}
                    className="flex items-center justify-between px-4 py-2.5 hover:bg-[var(--aura-surface)] transition"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenPlaylist(pl.id)}
                      className="flex-1 min-w-0 text-left min-h-[44px]"
                    >
                      <p className="text-sm font-semibold truncate">{pl.name}</p>
                      <p className="text-xs text-[var(--aura-text-muted)] mt-0.5">
                        {tCount(lang, 'song', pl.tracks.length)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPlaylistMenu(pl)}
                      aria-label={pl.name}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </>
            ) : (
              <>
                {openPl && (
                  <li>
                    <button
                      type="button"
                      onClick={() => onOpenTrackPicker(openPl)}
                      className="w-full min-h-[52px] flex items-center gap-3 px-4 py-3 text-sm font-semibold hover:bg-[var(--aura-surface)] transition"
                    >
                      <Plus className="w-5 h-5" />
                      <span>{t(lang, 'addSongs')}</span>
                    </button>
                  </li>
                )}

                {activeList.length === 0 ? (
                  <li className="p-10 text-center text-sm text-[var(--aura-text-muted)]">
                    {category === 'playlists'
                      ? t(lang, 'emptyPlaylist')
                      : t(lang, 'emptyCategory')}
                  </li>
                ) : groupedItems ? (
                  groupedItems.entries.map(([name, info]) => (
                    <li
                      key={name}
                      data-letter={letterOf(name)}
                      className="hover:bg-[var(--aura-surface)] transition scroll-mt-14"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectGroup(groupedItems.field, name)}
                        className="w-full flex items-center gap-3.5 px-4 py-2.5 text-left min-h-[60px]"
                      >
                        <AuraTrackArt
                          src={info.cover}
                          label={name}
                          className="w-11 h-11 rounded-xl"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold truncate">{name}</p>
                          <p className="text-xs text-[var(--aura-text-muted)] mt-0.5">
                            {tCount(lang, 'song', info.count)}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))
                ) : (
                  activeList.map((track) => {
                    const active = track.id === currentTrackId;
                    return (
                      <li
                        key={track.id}
                        data-letter={letterOf(sortMode === 2 ? track.artist : track.name)}
                        style={active ? {backgroundColor: 'var(--aura-surface-hover)'} : undefined}
                        className={`flex items-center gap-3 px-4 py-2.5 transition scroll-mt-14 ${
                          active ? '' : 'hover:bg-[var(--aura-surface)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onPlayTrack(track, activeList)}
                          className="flex-1 min-w-0 flex items-center gap-3 text-left min-h-[44px]"
                        >
                          <AuraTrackArt
                            src={track.cover}
                            label={track.name}
                            className="w-11 h-11 rounded-xl"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm truncate ${
                                active ? 'font-bold' : 'font-semibold'
                              }`}
                            >
                              {track.name}
                            </p>
                            <p className="text-xs text-[var(--aura-text-muted)] truncate mt-0.5">
                              {track.artist} · {track.album}
                            </p>
                          </div>
                        </button>

                        {active && isPlaying && (
                          <div className="flex items-end gap-0.5 h-3.5 px-1 shrink-0">
                            <span style={{backgroundColor: 'var(--aura-accent)'}} className="w-0.5 aura-eq-bar" />
                            <span style={{backgroundColor: 'var(--aura-accent)'}} className="w-0.5 aura-eq-bar" />
                            <span style={{backgroundColor: 'var(--aura-accent)'}} className="w-0.5 aura-eq-bar" />
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => onOpenTrackMenu(track)}
                          aria-label={t(lang, 'options')}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--aura-text-muted)] hover:text-[var(--aura-text)] shrink-0"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </li>
                    );
                  })
                )}
              </>
            )}
          </ul>
        </div>

        {/* Índice lateral A–Z */}
        {indexEnabled && (
          <AlphabetIndex
            letters={indexLetters}
            available={availableLetters}
            onJump={handleLetterJump}
            topOffset={topOffset}
          />
        )}
      </div>
    </div>
  );
};
