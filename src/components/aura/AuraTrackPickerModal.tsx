import React, {useState} from 'react';
import {Check} from 'lucide-react';
import {t} from '../../lib/i18n';
import type {AuraPlaylist, AuraTrack, LangCode} from '../../types/aura';

interface AuraTrackPickerModalProps {
  isOpen: boolean;
  playlist: AuraPlaylist | null;
  availableTracks: AuraTrack[];
  lang: LangCode;
  onClose: () => void;
  onConfirm: (selectedIds: string[]) => void;
}

export const AuraTrackPickerModal: React.FC<AuraTrackPickerModalProps> = ({
  isOpen,
  playlist,
  availableTracks,
  lang,
  onClose,
  onConfirm,
}) => {
  const [chosen, setChosen] = useState<Set<string>>(new Set());

  if (!isOpen || !playlist) return null;

  const toggle = (id: string) => {
    setChosen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--aura-bg-elevated)',
          color: 'var(--aura-text)',
          borderColor: 'var(--aura-border)',
        }}
        className="aura-theme-transition w-full max-w-md rounded-t-[26px] sm:rounded-2xl border-t sm:border p-4 pb-safe shadow-2xl"
      >
        <div
          style={{backgroundColor: 'var(--aura-border)'}}
          className="w-10 h-1 rounded-full mx-auto mb-3 sm:hidden"
        />
        <p className="px-2 py-2 text-xs font-medium text-[var(--aura-text-muted)] truncate">
          {t(lang, 'add')} → {playlist.name}
        </p>

        <div className="max-h-[50vh] overflow-y-auto divide-y divide-[var(--aura-border)]">
          {availableTracks.map((track) => {
            const selected = chosen.has(track.id);
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => toggle(track.id)}
                className="w-full flex items-center gap-3 px-2 py-3 text-left hover:bg-[var(--aura-surface)] rounded-xl transition"
              >
                <span
                  style={
                    selected
                      ? {
                          backgroundColor: 'var(--aura-accent)',
                          borderColor: 'var(--aura-accent)',
                          color: 'var(--aura-accent-fg)',
                        }
                      : {borderColor: 'var(--aura-text-muted)'}
                  }
                  className="w-5 h-5 rounded border flex items-center justify-center shrink-0 transition"
                >
                  {selected && <Check className="w-3.5 h-3.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{track.name}</p>
                  <p className="text-xs text-[var(--aura-text-muted)] truncate">{track.artist}</p>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={chosen.size === 0}
          onClick={() => {
            const ids = Array.from(chosen);
            setChosen(new Set());
            onConfirm(ids);
          }}
          style={{backgroundColor: 'var(--aura-accent)', color: 'var(--aura-accent-fg)'}}
          className="w-full mt-3 min-h-[44px] rounded-full text-sm font-semibold disabled:opacity-40 transition"
        >
          {chosen.size > 0 ? `${t(lang, 'add')} (${chosen.size})` : t(lang, 'add')}
        </button>
      </div>
    </div>
  );
};
