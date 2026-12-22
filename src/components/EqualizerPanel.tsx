import React from 'react';
import {RotateCcw, SlidersHorizontal, X} from 'lucide-react';
import {EQ_LABELS, EQ_PRESETS} from '../hooks/useAuraPlayer';
import {t} from '../lib/i18n';
import type {LangCode} from '../types/aura';

interface EqualizerPanelProps {
  lang: LangCode;
  isOpen: boolean;
  isIOS?: boolean;
  onClose: () => void;
  gains: [number, number, number, number, number];
  activePresetId: string;
  onSelectPreset: (presetId: string, gains: [number, number, number, number, number]) => void;
  onChangeGain: (bandIndex: number, gain: number) => void;
}

export const EqualizerPanel: React.FC<EqualizerPanelProps> = ({
  lang,
  isOpen,
  isIOS = false,
  onClose,
  gains,
  activePresetId,
  onSelectPreset,
  onChangeGain,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'var(--aura-bg-elevated)',
          color: 'var(--aura-text)',
          borderColor: 'var(--aura-border)',
        }}
        className="aura-theme-transition w-full max-w-lg rounded-t-3xl sm:rounded-2xl border p-6 shadow-2xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{backgroundColor: 'var(--aura-border)'}}
          className="w-10 h-1 rounded-full mx-auto mb-4 sm:hidden"
        />

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal style={{color: 'var(--aura-accent)'}} className="w-5 h-5" />
            <h3 className="text-lg font-semibold">Equalizador de Áudio</h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectPreset('flat', [0, 0, 0, 0, 0])}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-medium text-[var(--aura-text-muted)] hover:bg-[var(--aura-surface)] hover:text-[var(--aura-text)] transition whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Zerar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t(lang, 'close')}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--aura-text-muted)] hover:text-[var(--aura-text)] hover:bg-[var(--aura-surface)] transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {EQ_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id, preset.gains)}
                style={
                  active
                    ? {backgroundColor: 'var(--aura-accent)', color: 'var(--aura-accent-fg)'}
                    : undefined
                }
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition whitespace-nowrap ${
                  active
                    ? ''
                    : 'bg-[var(--aura-surface)] text-[var(--aura-text-muted)] hover:bg-[var(--aura-surface-hover)] hover:text-[var(--aura-text)]'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        <div className="mt-6 space-y-4">
          {EQ_LABELS.map((label, idx) => {
            const val = gains[idx] ?? 0;
            const pct = ((val + 12) / 24) * 100;
            return (
              <div key={label} className="grid grid-cols-[64px_1fr_52px] items-center gap-3">
                <span className="text-xs font-mono-tabular text-[var(--aura-text-muted)]">
                  {label}
                </span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={val}
                  aria-label={`Frequência ${label}`}
                  onChange={(e) => onChangeGain(idx, parseFloat(e.target.value))}
                  style={{
                    background: `linear-gradient(to right, var(--aura-accent) ${pct}%, var(--aura-range-track) ${pct}%)`,
                  }}
                  className="aura-range w-full h-1.5 rounded-full"
                />
                <span className="text-xs font-mono-tabular text-right">
                  {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)} dB
                </span>
              </div>
            );
          })}
        </div>
        {isIOS && (
          <p
            style={{backgroundColor: 'var(--aura-surface)', borderColor: 'var(--aura-border)'}}
            className="mt-5 rounded-xl border px-3 py-2 text-[11px] text-[var(--aura-text-muted)]"
          >
            No iOS, a saída direta do sistema é priorizada para manter a música e os controlos no ecrã bloqueado ativos sem interrupções.
          </p>
        )}
      </div>
    </div>
  );
};
