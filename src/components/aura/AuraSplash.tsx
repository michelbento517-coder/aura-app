import React, {useEffect, useState} from 'react';
import {t} from '../../lib/i18n';
import type {LangCode} from '../../types/aura';

const SEEN_KEY = 'aura.splashDay';

type Mode = 'full' | 'short' | 'still';

function pickMode(): Mode {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'still';
  const today = new Date().toISOString().slice(0, 10);
  try {
    if (localStorage.getItem(SEEN_KEY) === today) return 'short';
    localStorage.setItem(SEEN_KEY, today);
  } catch {
    /* sem armazenamento: mostra a versão completa */
  }
  return 'full';
}

const DURATION: Record<Mode, number> = {full: 3300, short: 1300, still: 900};

/** Abertura do app: anéis → barras de equalizador → nome. Toque para pular. */
export const AuraSplash: React.FC<{lang: LangCode}> = ({lang}) => {
  const [mode] = useState<Mode>(pickMode);
  const [phase, setPhase] = useState<'run' | 'out' | 'done'>('run');

  useEffect(() => {
    if (phase === 'done') return;
    const delay = phase === 'run' ? DURATION[mode] : 400;
    const id = window.setTimeout(() => setPhase(phase === 'run' ? 'out' : 'done'), delay);
    return () => window.clearTimeout(id);
  }, [mode, phase]);

  if (phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className={`as-root as-${mode} ${phase === 'out' ? 'as-out' : ''}`}
      onPointerDown={() => setPhase('out')}
    >
      <div className="as-ring" />
      <div className="as-ring as-r2" />
      <div className="as-ring as-r3" />
      <div className="as-dot" />
      <div className="as-bars">
        {[0.55, 0.85, 1, 0.7, 0.45].map((h, i) => (
          <i key={i} style={{['--i' as string]: i, ['--h' as string]: h}} />
        ))}
      </div>
      <div className="as-title">Aura</div>
      <div className="as-tag">{t(lang, 'splashTagline')}</div>
    </div>
  );
};
