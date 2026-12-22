import {ArrowLeft} from 'lucide-react';
import React from 'react';
import {t} from '../../lib/i18n';
import type {LangCode} from '../../types/aura';

interface AuraDocModalProps {
  doc: {url: string; title: string} | null;
  lang: LangCode;
  rtl?: boolean;
  onClose: () => void;
}

/** Mostra uma página (termos, privacidade, licenças) dentro do app, com botão de voltar. */
export const AuraDocModal: React.FC<AuraDocModalProps> = ({doc, lang, rtl = false, onClose}) => {
  if (!doc) return null;
  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      style={{backgroundColor: 'var(--aura-bg)', color: 'var(--aura-text)'}}
      className="fixed inset-0 z-[80] flex flex-col"
    >
      <div
        style={{borderColor: 'var(--aura-border)'}}
        className="flex items-center gap-3 px-3 py-3 border-b"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t(lang, 'close')}
          className="w-10 h-10 rounded-full flex items-center justify-center hover:opacity-70 transition"
        >
          <ArrowLeft className={`w-5 h-5 ${rtl ? 'rotate-180' : ''}`} />
        </button>
        <h2 className="font-display text-base font-semibold truncate">{doc.title}</h2>
      </div>
      <iframe title={doc.title} src={doc.url} className="flex-1 w-full border-0 bg-transparent" />
    </div>
  );
};
