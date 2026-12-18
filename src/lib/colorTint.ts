import type {AuraThemePalette} from '../types/aura';

export const DEFAULT_COVER_THEME: AuraThemePalette = {
  isLight: false,
  bg: '#0b0d12',
  bgElevated: '#151923',
  surface: 'rgba(255, 255, 255, 0.08)',
  surfaceHover: 'rgba(255, 255, 255, 0.14)',
  border: 'rgba(255, 255, 255, 0.12)',
  text: '#ffffff',
  textMuted: 'rgba(255, 255, 255, 0.66)',
  accent: '#ffffff',
  accentSoft: 'rgba(255, 255, 255, 0.55)',
  accentFg: '#0b0d12',
  tint: 'rgba(40, 50, 72, 0.42)',
  headerTop: 'rgba(11, 13, 18, 0.25)',
  headerBottom: 'rgba(11, 13, 18, 0.94)',
  rangeTrack: 'rgba(255, 255, 255, 0.22)',
};

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [
    Math.round(hue2rgb(h + 1 / 3) * 255),
    Math.round(hue2rgb(h) * 255),
    Math.round(hue2rgb(h - 1 / 3) * 255),
  ];
}

function relLuminance(r: number, g: number, b: number): number {
  const f = (c: number) => {
    const n = c / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function rgbStr(r: number, g: number, b: number): string {
  return `rgb(${r}, ${g}, ${b})`;
}

function rgbaStr(r: number, g: number, b: number, a: number): string {
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/**
 * Extracts the dominant color from the playing cover art and builds a full
 * adaptive UI palette with guaranteed contrast.
 */
export function extractCoverTheme(src: string | null): Promise<AuraThemePalette> {
  if (!src) return Promise.resolve(DEFAULT_COVER_THEME);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(DEFAULT_COVER_THEME);
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        // Quantized hue+luminance buckets (18 hue bins x 3 lum bands + neutral bucket)
        const buckets = new Map<string, {r: number; g: number; b: number; weight: number}>();
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let totalW = 0;

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const idx = (y * size + x) * 4;
            if (data[idx + 3] < 40) continue;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const [h, s, l] = rgbToHsl(r, g, b);

            // Slightly downweight extreme corners in case a user track has slight edge vignetting
            const dx = Math.abs(x / (size - 1) - 0.5) * 2;
            const dy = Math.abs(y / (size - 1) - 0.5) * 2;
            const centerBoost = 1.25 - 0.35 * Math.max(dx, dy);

            // Favor vivid/chromatic pixels while still honoring overall cover luminance
            const chromaBoost = 1 + s * 2.4;
            const wt = centerBoost * chromaBoost;

            sumR += r * centerBoost;
            sumG += g * centerBoost;
            sumB += b * centerBoost;
            totalW += centerBoost;

            const key =
              s < 0.12
                ? `gray_${l < 0.35 ? 'd' : l > 0.72 ? 'l' : 'm'}`
                : `h_${Math.floor(h * 18) % 18}_${l < 0.45 ? 'd' : 'l'}`;

            const prev = buckets.get(key) || {r: 0, g: 0, b: 0, weight: 0};
            prev.r += r * wt;
            prev.g += g * wt;
            prev.b += b * wt;
            prev.weight += wt;
            buckets.set(key, prev);
          }
        }

        if (totalW <= 0) return resolve(DEFAULT_COVER_THEME);

        let bestBucket: {r: number; g: number; b: number; weight: number} | null = null;
        for (const bucket of buckets.values()) {
          if (!bestBucket || bucket.weight > bestBucket.weight) {
            bestBucket = bucket;
          }
        }

        const domR = bestBucket ? bestBucket.r / bestBucket.weight : sumR / totalW;
        const domG = bestBucket ? bestBucket.g / bestBucket.weight : sumG / totalW;
        const domB = bestBucket ? bestBucket.b / bestBucket.weight : sumB / totalW;

        const [hue, sat, rawLum] = rgbToHsl(domR, domG, domB);
        const avgLum = relLuminance(sumR / totalW, sumG / totalW, sumB / totalW);
        const domRelLum = relLuminance(domR, domG, domB);

        // Decide light vs dark adaptive surface based on cover brightness
        const isLightCover = domRelLum > 0.46 && avgLum > 0.36;

        if (isLightCover) {
          const bgSat = Math.min(0.68, sat * 0.9);
          const bgLit = Math.max(0.78, Math.min(0.89, rawLum));
          const [bgR, bgG, bgB] = hslToRgb(hue, bgSat, bgLit);
          const [elR, elG, elB] = hslToRgb(hue, Math.min(0.72, bgSat + 0.05), Math.min(0.95, bgLit + 0.07));
          const [acR, acG, acB] = hslToRgb(hue, Math.min(0.9, Math.max(0.35, sat * 1.15)), 0.32);

          resolve({
            isLight: true,
            bg: rgbStr(bgR, bgG, bgB),
            bgElevated: rgbStr(elR, elG, elB),
            surface: 'rgba(255, 255, 255, 0.52)',
            surfaceHover: 'rgba(255, 255, 255, 0.76)',
            border: 'rgba(15, 23, 42, 0.12)',
            text: '#0d1017',
            textMuted: 'rgba(13, 16, 23, 0.68)',
            accent: rgbStr(acR, acG, acB),
            accentSoft: rgbaStr(acR, acG, acB, 0.72),
            accentFg: '#ffffff',
            tint: rgbaStr(bgR, bgG, bgB, 0.55),
            headerTop: rgbaStr(bgR, bgG, bgB, 0.28),
            headerBottom: rgbaStr(bgR, bgG, bgB, 0.95),
            rangeTrack: 'rgba(13, 16, 23, 0.2)',
          });
          return;
        }

        // Rich saturated dark-adaptive palette driven unmistakably by cover hue
        const bgSat = sat < 0.08 ? sat : Math.min(0.85, Math.max(0.45, sat * 1.12));
        const bgLit = Math.max(0.11, Math.min(0.24, rawLum * 0.65 + 0.08));
        const [bgR, bgG, bgB] = hslToRgb(hue, bgSat, bgLit);
        const [elR, elG, elB] = hslToRgb(hue, Math.min(0.82, bgSat * 0.95), Math.min(0.32, bgLit + 0.07));
        const [acR, acG, acB] = hslToRgb(hue, Math.min(0.95, Math.max(0.4, sat * 1.2)), 0.72);
        const acLum = relLuminance(acR, acG, acB);

        resolve({
          isLight: false,
          bg: rgbStr(bgR, bgG, bgB),
          bgElevated: rgbStr(elR, elG, elB),
          surface: 'rgba(255, 255, 255, 0.1)',
          surfaceHover: 'rgba(255, 255, 255, 0.17)',
          border: 'rgba(255, 255, 255, 0.14)',
          text: '#ffffff',
          textMuted: 'rgba(255, 255, 255, 0.72)',
          accent: rgbStr(acR, acG, acB),
          accentSoft: rgbaStr(acR, acG, acB, 0.65),
          accentFg: acLum > 0.45 ? '#0b0d12' : '#ffffff',
          tint: rgbaStr(elR, elG, elB, 0.75),
          headerTop: rgbaStr(bgR, bgG, bgB, 0.34),
          headerBottom: rgbaStr(bgR, bgG, bgB, 0.96),
          rangeTrack: 'rgba(255, 255, 255, 0.24)',
        });
      } catch {
        resolve(DEFAULT_COVER_THEME);
      }
    };
    img.onerror = () => resolve(DEFAULT_COVER_THEME);
    img.src = src;
  });
}
