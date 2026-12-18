import React from 'react';

export interface SheetAction {
  id: string;
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  onClick: () => void;
}

interface AuraActionSheetProps {
  isOpen: boolean;
  title?: string;
  actions: SheetAction[];
  onClose: () => void;
  rtl?: boolean;
}

export const AuraActionSheet: React.FC<AuraActionSheetProps> = ({
  isOpen,
  title,
  actions,
  onClose,
  rtl = false,
}) => {
  if (!isOpen) return null;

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
        className="aura-theme-transition w-full max-w-md rounded-t-[26px] sm:rounded-2xl border-t sm:border px-2 pt-4 pb-safe shadow-2xl max-h-[82vh] overflow-y-auto"
      >
        <div
          style={{backgroundColor: 'var(--aura-border)'}}
          className="w-10 h-1 rounded-full mx-auto mb-3 sm:hidden"
        />
        {title && (
          <p className="px-4 py-2.5 text-xs font-medium text-[var(--aura-text-muted)] truncate">
            {title}
          </p>
        )}
        <div className="space-y-0.5 pb-3">
          {actions.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => {
                onClose();
                act.onClick();
              }}
              className={`w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 text-sm text-left rounded-xl transition ${
                act.danger
                  ? 'text-red-400 hover:bg-red-500/15'
                  : 'text-[var(--aura-text)] hover:bg-[var(--aura-surface)]'
              }`}
            >
              {act.icon && <span className="shrink-0 opacity-85">{act.icon}</span>}
              <span className="truncate">{act.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
