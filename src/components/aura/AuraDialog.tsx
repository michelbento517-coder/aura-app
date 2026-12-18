import React, {useEffect, useRef, useState} from 'react';

interface AuraDialogProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  mode: 'confirm' | 'prompt';
  defaultValue?: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  rtl?: boolean;
  onConfirm: (value?: string) => void;
  onCancel: () => void;
}

export const AuraDialog: React.FC<AuraDialogProps> = ({
  isOpen,
  title,
  message,
  mode,
  defaultValue = '',
  confirmLabel,
  cancelLabel,
  danger = false,
  rtl = false,
  onConfirm,
  onCancel,
}) => {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setValue(defaultValue);
      if (mode === 'prompt') {
        window.setTimeout(() => {
          inputRef.current?.focus();
          inputRef.current?.select();
        }, 40);
      }
    }
  }, [defaultValue, isOpen, mode]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'prompt') {
      const trimmed = value.trim();
      if (!trimmed) return;
      onConfirm(trimmed);
    } else {
      onConfirm();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[70] flex items-center justify-center p-6 bg-black/70 backdrop-blur-xs"
      onClick={onCancel}
    >
      <form
        dir={rtl ? 'rtl' : 'ltr'}
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--aura-bg-elevated)',
          color: 'var(--aura-text)',
          borderColor: 'var(--aura-border)',
        }}
        className="aura-theme-transition w-full max-w-[340px] rounded-3xl border p-5 shadow-2xl"
      >
        {title && <h3 className="font-display text-base font-bold mb-2.5">{title}</h3>}
        {message && (
          <p className="text-sm text-[var(--aura-text-muted)] leading-relaxed mb-4 break-words">
            {message}
          </p>
        )}
        {mode === 'prompt' && (
          <input
            ref={inputRef}
            type="text"
            maxLength={80}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label={title || ''}
            style={{
              backgroundColor: 'var(--aura-surface)',
              borderColor: 'var(--aura-border)',
              color: 'var(--aura-text)',
            }}
            className="w-full min-h-[44px] rounded-xl border px-3.5 py-2 text-sm outline-none mb-4"
          />
        )}
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] px-4 rounded-full text-sm font-semibold bg-[var(--aura-surface)] text-[var(--aura-text)] hover:bg-[var(--aura-surface-hover)] transition"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            style={
              danger
                ? undefined
                : {backgroundColor: 'var(--aura-accent)', color: 'var(--aura-accent-fg)'}
            }
            className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition ${
              danger ? 'bg-red-600 text-white hover:bg-red-500' : 'hover:opacity-90'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
};
