import React, {useEffect, useState} from 'react';
import {t} from '../../lib/i18n';
import type {LangCode} from '../../types/aura';

type Mode = 'full' | 'still';

/** Sempre a animação completa; só quem ativou "reduzir movimento" vê a versão parada. */
function pickMode(): Mode {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'still' : 'full';
}

const DURATION: Record<Mode, number> = {full: 3300, still: 900};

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
