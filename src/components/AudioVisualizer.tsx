import React, {useEffect, useRef} from 'react';

interface AudioVisualizerProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  mode: 'bars' | 'wave';
  accentColor?: string;
  accentSoft?: string;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  analyser,
  isPlaying,
  mode,
  accentColor = '#ffffff',
  accentSoft = 'rgba(255,255,255,0.55)',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    const barCount = 36;
    const smoothed = new Float32Array(barCount);

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const freqLen = analyser ? analyser.frequencyBinCount : 64;
      const data = new Uint8Array(freqLen);
      if (analyser && isPlaying && !prefersReducedMotion) {
        if (mode === 'wave') {
          analyser.getByteTimeDomainData(data);
        } else {
          analyser.getByteFrequencyData(data);
        }
      }

      const tNow = performance.now() * 0.004;

      if (mode === 'wave') {
        ctx.beginPath();
        ctx.lineWidth = Math.max(2, 2.2 * dpr);
        ctx.strokeStyle = accentColor;
        const sliceW = w / freqLen;
        for (let i = 0; i < freqLen; i++) {
          let val = 1.0;
          if (isPlaying && !prefersReducedMotion) {
            if (analyser) {
              val = data[i] / 128.0;
            } else {
              val = 1.0 + Math.sin(tNow * 1.4 + i * 0.35) * 0.24 * Math.cos(tNow * 0.7 + i * 0.12);
            }
          }
          const y = (val * h) / 2;
          if (i === 0) ctx.moveTo(0, y);
          else ctx.lineTo(i * sliceW, y);
        }
        ctx.stroke();
      } else {
        const gap = Math.max(3 * dpr, w * 0.008);
        const totalGap = gap * (barCount - 1);
        const barW = Math.max(2 * dpr, (w - totalGap) / barCount);

        for (let i = 0; i < barCount; i++) {
          const binIdx = Math.min(freqLen - 1, Math.floor((i / barCount) * (freqLen * 0.72)));
          let raw = 0.06;
          if (isPlaying && !prefersReducedMotion) {
            if (analyser) {
              raw = data[binIdx] / 255;
            } else {
              const wave =
                0.38 +
                0.28 * Math.sin(tNow * 1.6 + i * 0.45) +
                0.18 * Math.cos(tNow * 2.3 - i * 0.28);
              raw = Math.max(0.12, Math.min(0.92, wave));
            }
          }
          smoothed[i] = smoothed[i] * 0.72 + raw * 0.28;
          const barH = Math.max(4 * dpr, smoothed[i] * (h * 0.88));
          const x = i * (barW + gap);
          const y = h - barH;

          const grad = ctx.createLinearGradient(0, y, 0, h);
          grad.addColorStop(0, accentColor);
          grad.addColorStop(1, accentSoft);
          ctx.fillStyle = grad;

          const radius = Math.min(barW / 2, 4 * dpr);
          ctx.beginPath();
          ctx.roundRect(x, y, barW, barH, [radius, radius, 0, 0]);
          ctx.fill();
        }
      }

      if (isPlaying && !prefersReducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [accentColor, accentSoft, analyser, isPlaying, mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Visualizador de espectro de áudio"
      className="w-full h-24 sm:h-28 block"
    />
  );
};
