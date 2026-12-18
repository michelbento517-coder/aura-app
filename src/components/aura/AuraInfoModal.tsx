import React from 'react';
import {formatBytes, formatDuration} from '../../lib/formatters';
import {t} from '../../lib/i18n';
import type {AuraTrack, LangCode} from '../../types/aura';

interface AuraInfoModalProps {
  mode: 'info' | 'lyrics' | null;
  track: AuraTrack | null;
  liveDuration: number;
  lang: LangCode;
  rtl?: boolean;
  onClose: () => void;
}

export const AuraInfoModal: React.FC<AuraInfoModalProps> = ({
  mode,
  track,
  liveDuration,
  lang,
  rtl = false,
  onClose,
}) => {
  if (!mode || !track) return null;

  const cleanLyrics = track.lyrics
    ? track.lyrics.replace(/\[\d+:\d+(?:[.:]\d+)?\]/g, '').trim()
    : '';

  const dur = track.duration > 0 ? track.duration : liveDuration;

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
        className="aura-theme-transition w-full max-w-md rounded-t-[26px] sm:rounded-2xl border-t sm:border p-5 pb-safe shadow-2xl"
      >
        <div
          style={{backgroundColor: 'var(--aura-border)'}}
          className="w-10 h-1 rounded-full mx-auto mb-3 sm:hidden"
        />
        <h3 className="font-display text-sm font-semibold text-center mb-3">
          {mode === 'info' ? t(lang, 'songInfo') : track.name}
        </h3>

        {mode === 'info' ? (
          <div className="max-h-[52vh] overflow-y-auto space-y-1.5 text-sm px-1">
            {[
              [t(lang, 'title'), track.name],
              [t(lang, 'artist'), track.artist],
              [t(lang, 'album'), track.album],
              [t(lang, 'folder'), track.folder || '—'],
              [t(lang, 'file'), track.fname || '—'],
              [t(lang, 'size'), track.sizeBytes > 0 ? formatBytes(track.sizeBytes) : '—'],
              [t(lang, 'duration'), dur > 0 ? formatDuration(dur) : '—'],
            ].map(([label, val]) => (
              <p key={label} className="py-1 break-words">
                <span className="text-[var(--aura-text-muted)]">{label}: </span>
                <span className="font-medium">{val}</span>
              </p>
            ))}
          </div>
        ) : (
          <div
            className={`max-h-[55vh] overflow-y-auto text-sm text-center whitespace-pre-wrap leading-relaxed px-2 ${
              cleanLyrics ? 'py-2' : 'text-[var(--aura-text-muted)] py-10'
            }`}
          >
            {cleanLyrics || t(lang, 'noLyrics')}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          style={{backgroundColor: 'var(--aura-accent)', color: 'var(--aura-accent-fg)'}}
          className="w-full mt-4 min-h-[44px] rounded-full text-sm font-semibold hover:opacity-90 transition"
        >
          {t(lang, 'ok')}
        </button>
      </div>
    </div>
  );
};
