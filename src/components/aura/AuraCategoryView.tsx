import React, {useMemo, useRef} from 'react';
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

const LETTERS = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];

function letterOf(s: string): string {
  const first = (s || '#')[0]
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  return /[A-Z]/.test(first) ? first : '#';
}

function collate(a: string, b: string): number {
  return String(a).localeCompare(String(b), undefined, {numeric: true, sensitivity: 'base'});
}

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
    if (sortMode === 0) sorted.sort((a, b) => collate(a.name, b.name));
    else if (sortMode === 1) sorted.sort((a, b) => collate(b.name, a.name));
    else if (sortMode === 2) sorted.sort((a, b) => collate(a.artist, b.artist) || collate(a.name, b.name));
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
      entries: [...map.entries()].sort((a, b) => collate(a[0], b[0])),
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

  const handleLetterJump = (letter: string) => {
    if (!listRef.current) return;
    const rows = [...listRef.current.querySelectorAll<HTMLElement>('li[data-letter]')];
    const target =
      rows.find((li) => li.dataset.letter === letter) ||
      rows.find((li) => (li.dataset.letter || '') > letter);
    target?.scrollIntoView({block: 'start'});
  };

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      style={{backgroundColor: 'var(--aura-bg)', color: 'var(--aura-text)'}}
      className="aura-theme-transition flex flex-col flex-1 h-full min-h-0"
    >
      {/* Top Bar */}
      <div
        style={{
          backgroundColor: 'var(--aura-header-bottom)',
          borderColor: 'var(--aura-border)',
        }}
        className="sticky top-0 z-20 backdrop-blur-md flex items-center justify-between px-4 py-3 border-b"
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
        <div className="flex-1 overflow-y-auto no-scrollbar pb-28">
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
                        data-letter={letterOf(track.name)}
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
                          aria-label="Opções"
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

        {/* Lateral A-Z Jump Index */}
        {!(category === 'playlists' && !openPlaylistId) && activeList.length > 0 && (
          <div
            className="w-6 py-2 flex flex-col justify-between items-center text-[9px] font-bold text-[var(--aura-text-muted)] select-none touch-none"
            onPointerDown={(e) => {
              const target = document.elementFromPoint(e.clientX, e.clientY);
              if (target && target.textContent && target.textContent.length === 1) {
                handleLetterJump(target.textContent);
              }
            }}
            onPointerMove={(e) => {
              if (!e.buttons) return;
              const target = document.elementFromPoint(e.clientX, e.clientY);
              if (target && target.textContent && target.textContent.length === 1) {
                handleLetterJump(target.textContent);
              }
            }}
          >
            {LETTERS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => handleLetterJump(l)}
                className="leading-none py-0.5 hover:text-[var(--aura-text)]"
              >
                {l}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
