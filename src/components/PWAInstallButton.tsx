import React, {useState} from 'react';
import {Download, PlusSquare, Share, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {t} from '../lib/i18n';
import type {LangCode} from '../types/aura';

interface PWAInstallButtonProps {
  lang?: LangCode;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang = 'pt',
  compact = false,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label={t(lang, 'installApp')}
        style={{
          backgroundColor: 'var(--aura-surface)',
          color: 'var(--aura-text)',
          borderColor: 'var(--aura-border)',
        }}
        className={
          compact
            ? 'min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-full border text-xs font-semibold hover:opacity-90 transition whitespace-nowrap shrink-0'
            : 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-full border text-sm font-semibold hover:opacity-90 transition whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{t(lang, 'installApp')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          aria-label={t(lang, 'installIOS')}
          style={{
            backgroundColor: 'var(--aura-surface)',
            color: 'var(--aura-text)',
            borderColor: 'var(--aura-border)',
          }}
          className={
            compact
              ? 'min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-full border text-xs font-semibold hover:opacity-90 transition whitespace-nowrap shrink-0'
              : 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-full border text-sm font-semibold hover:opacity-90 transition whitespace-nowrap shrink-0'
          }
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{t(lang, 'installIOS')}</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: 'var(--aura-bg-elevated)',
                color: 'var(--aura-text)',
                borderColor: 'var(--aura-border)',
              }}
              className="aura-theme-transition w-full max-w-md rounded-t-[26px] sm:rounded-2xl border-t sm:border p-6 pb-safe shadow-2xl"
            >
              <div
                style={{backgroundColor: 'var(--aura-border)'}}
                className="w-10 h-1 rounded-full mx-auto mb-4 sm:hidden"
              />
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-lg font-bold">{t(lang, 'installIOS')}</h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label={t(lang, 'cancel')}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--aura-text-muted)] hover:bg-[var(--aura-surface)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="mt-2 text-sm text-[var(--aura-text-muted)] leading-relaxed">
                Adicione a <strong>Aura</strong> à tela inicial do iPhone ou iPad para abrir em tela cheia e ouvir suas músicas sem internet.
              </p>
              <div className="mt-4 space-y-2.5 text-sm">
                <div
                  style={{
                    backgroundColor: 'var(--aura-surface)',
                    borderColor: 'var(--aura-border)',
                  }}
                  className="flex items-center gap-3 p-3 rounded-2xl border"
                >
                  <Share className="w-5 h-5 shrink-0" />
                  <span>
                    1. Toque no ícone <strong>Compartilhar</strong> na barra do Safari.
                  </span>
                </div>
                <div
                  style={{
                    backgroundColor: 'var(--aura-surface)',
                    borderColor: 'var(--aura-border)',
                  }}
                  className="flex items-center gap-3 p-3 rounded-2xl border"
                >
                  <PlusSquare className="w-5 h-5 shrink-0" />
                  <span>
                    2. Escolha <strong>Adicionar à Tela de Início</strong>.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                style={{backgroundColor: 'var(--aura-accent)', color: 'var(--aura-accent-fg)'}}
                className="mt-5 w-full min-h-[44px] rounded-full text-sm font-semibold"
              >
                {t(lang, 'ok')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
