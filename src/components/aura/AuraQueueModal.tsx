import {ArrowDown, ArrowUp, Music4, X} from 'lucide-react';
import React from 'react';
import {t} from '../../lib/i18n';
import type {AuraTrack, LangCode} from '../../types/aura';

interface AuraQueueModalProps {
  isOpen: boolean;
  current: AuraTrack | null;
  upcoming: AuraTrack[];
  lang: LangCode;
  rtl?: boolean;
  onClose: () => void;
  onPlay: (id: string) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
}

export const AuraQueueModal: React.FC<AuraQueueModalProps> = ({
  isOpen,
  current,
  upcoming,
  lang,
  rtl = false,
  onClose,
  onPlay,
  onRemove,
  onMove,
}) => {
  if (!isOpen) return null;
  const iconBtn =
    'w-9 h-9 rounded-full flex items-center justify-center hover:opacity-70 active:scale-90 transition disabled:opacity-25';
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        dir={rtl ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--aura-bg-elevated)',
          color: 'var(--aura-text)',
          borderColor: 'var(--aura-border)',
        }}
        className="aura-theme-transition w-full max-w-md rounded-t-[26px] sm:rounded-2xl border-t sm:border p-4 pb-safe shadow-2xl"
      >
        <div className="flex items-center justify-between mb-2 px-1">
          <h3 className="font-display text-sm font-semibold">{t(lang, 'upNext')}</h3>
          <button type="button" onClick={onClose} aria-label={t(lang, 'close')} className={iconBtn}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {current && (
          <p className="px-1 pb-2 text-xs text-[var(--aura-text-muted)] truncate">
            ▶ {current.name} · {current.artist}
          </p>
        )}

        {upcoming.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--aura-text-muted)]">{t(lang, 'noMoreQueue')}</p>
        ) : (
          <ul className="max-h-[55vh] overflow-y-auto">
            {upcoming.map((tr, i) => (
              <li
                key={tr.id}
                style={{borderColor: 'var(--aura-border)'}}
                className="flex items-center gap-1 py-1 border-t first:border-t-0"
              >
                <button
                  type="button"
                  onClick={() => onPlay(tr.id)}
                  className="flex-1 min-w-0 flex items-center gap-3 text-start py-1.5 px-1 rounded-lg hover:opacity-80 transition"
                >
                  <Music4 className="w-4 h-4 shrink-0 text-[var(--aura-text-muted)]" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium truncate">{tr.name}</span>
                    <span className="block text-xs text-[var(--aura-text-muted)] truncate">{tr.artist}</span>
                  </span>
                </button>
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => onMove(tr.id, -1)}
                  aria-label={t(lang, 'moveUp')}
                  className={iconBtn}
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={i === upcoming.length - 1}
                  onClick={() => onMove(tr.id, 1)}
                  aria-label={t(lang, 'moveDown')}
                  className={iconBtn}
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(tr.id)}
                  aria-label={t(lang, 'remFromList')}
                  className={iconBtn}
                >
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
