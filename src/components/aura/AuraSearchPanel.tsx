import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowLeft, MoreVertical} from 'lucide-react';
import {t} from '../../lib/i18n';
import type {AuraTrack, LangCode} from '../../types/aura';
import {AuraTrackArt} from './AuraTrackArt';

interface AuraSearchPanelProps {
  isOpen: boolean;
  tracks: AuraTrack[];
  currentTrackId: string | null;
  isPlaying: boolean;
  lang: LangCode;
  rtl?: boolean;
  onClose: () => void;
  onPlayTrack: (track: AuraTrack, list: AuraTrack[]) => void;
  onOpenTrackMenu: (track: AuraTrack) => void;
}

export const AuraSearchPanel: React.FC<AuraSearchPanelProps> = ({
  isOpen,
  tracks,
  currentTrackId,
  isPlaying,
  lang,
  rtl = false,
  onClose,
  onPlayTrack,
  onOpenTrackMenu,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return tracks.filter(
      (tr) =>
        !tr.hidden &&
        (tr.name.toLowerCase().includes(q) ||
          tr.artist.toLowerCase().includes(q) ||
          tr.album.toLowerCase().includes(q))
    );
  }, [query, tracks]);

  if (!isOpen) return null;

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      style={{backgroundColor: 'var(--aura-bg)', color: 'var(--aura-text)'}}
      className="aura-theme-transition fixed inset-0 z-30 flex flex-col pt-safe pb-24"
    >
      <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col min-h-0">
        <div
          style={{borderColor: 'var(--aura-border)'}}
          className="flex items-center gap-2.5 px-4 py-3 border-b"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'cancel')}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--aura-text-muted)] hover:bg-[var(--aura-surface)] hover:text-[var(--aura-text)] transition"
          >
            <ArrowLeft className={`w-5 h-5 ${rtl ? 'scale-x-[-1]' : ''}`} />
          </button>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(lang, 'searchPlaceholder')}
            style={{
              backgroundColor: 'var(--aura-surface)',
              borderColor: 'var(--aura-border)',
              color: 'var(--aura-text)',
            }}
            className="flex-1 min-h-[44px] rounded-2xl border px-4 text-sm placeholder:text-[var(--aura-text-muted)] outline-none"
          />
        </div>

        <ul className="flex-1 overflow-y-auto divide-y divide-[var(--aura-border)]">
          {results.length === 0 ? (
            <li className="p-10 text-center text-sm text-[var(--aura-text-muted)]">
              {query.trim() ? t(lang, 'noResults') : t(lang, 'searchPrompt')}
            </li>
          ) : (
            results.map((track) => {
              const active = track.id === currentTrackId;
              return (
                <li
                  key={track.id}
                  style={active ? {backgroundColor: 'var(--aura-surface-hover)'} : undefined}
                  className={`flex items-center gap-3 px-4 py-3 transition ${
                    active ? '' : 'hover:bg-[var(--aura-surface)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onPlayTrack(track, results)}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left min-h-[44px]"
                  >
                    <AuraTrackArt src={track.cover} label={track.name} className="w-11 h-11 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{track.name}</p>
                      <p className="text-xs text-[var(--aura-text-muted)] truncate mt-0.5">
                        {track.artist} · {track.album}
                      </p>
                    </div>
                  </button>

                  {active && isPlaying && (
                    <div className="flex items-end gap-0.5 h-3.5 px-1">
                      <span style={{backgroundColor: 'var(--aura-accent)'}} className="w-0.5 aura-eq-bar" />
                      <span style={{backgroundColor: 'var(--aura-accent)'}} className="w-0.5 aura-eq-bar" />
                      <span style={{backgroundColor: 'var(--aura-accent)'}} className="w-0.5 aura-eq-bar" />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenTrackMenu(track)}
                    aria-label={t(lang, 'options')}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
};
