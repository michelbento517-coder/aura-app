import type {BuiltInPreset} from '../types/aura';

const SAMPLE_RATE = 44100;

interface ChordProgression {
  durationSec: number;
  bpm: number;
  chords: number[][];
  bassNotes: number[];
  brightness: number;
}

const PRESETS: Record<BuiltInPreset, ChordProgression> = {
  horizon: {
    durationSec: 28,
    bpm: 78,
    // Cmaj9 -> Am9 -> Fmaj9 -> G6
    chords: [
      [130.81, 196.0, 246.94, 293.66, 329.63],
      [110.0, 164.81, 220.0, 246.94, 329.63],
      [87.31, 130.81, 174.61, 220.0, 261.63],
      [98.0, 146.83, 196.0, 246.94, 329.63],
    ],
    bassNotes: [65.41, 55.0, 43.65, 49.0],
    brightness: 0.72,
  },
  nordic: {
    durationSec: 32,
    bpm: 66,
    // Dm9 -> Bbmaj7 -> Fmaj7 -> Csus2
    chords: [
      [146.83, 220.0, 261.63, 329.63, 349.23],
      [116.54, 174.61, 220.0, 293.66, 349.23],
      [87.31, 130.81, 164.81, 220.0, 261.63],
      [130.81, 196.0, 261.63, 293.66, 392.0],
    ],
    bassNotes: [73.42, 58.27, 43.65, 65.41],
    brightness: 0.55,
  },
  glass: {
    durationSec: 24,
    bpm: 96,
    // Em9 -> Cmaj7 -> G6 -> Dsus4
    chords: [
      [164.81, 246.94, 293.66, 369.99, 392.0],
      [130.81, 196.0, 246.94, 329.63, 392.0],
      [98.0, 146.83, 196.0, 246.94, 329.63],
      [146.83, 220.0, 293.66, 329.63, 440.0],
    ],
    bassNotes: [82.41, 65.41, 49.0, 73.42],
    brightness: 0.9,
  },
};

function encodeStereoWav(left: Float32Array, right: Float32Array, sampleRate: number): Blob {
  const numSamples = left.length;
  const buffer = new ArrayBuffer(44 + numSamples * 4);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 4, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 2, true); // Stereo
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true); // Byte rate
  view.setUint16(32, 4, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeString(36, 'data');
  view.setUint32(40, numSamples * 4, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Blob([buffer], {type: 'audio/wav'});
}

const blobCache = new Map<BuiltInPreset, Blob>();

export function synthesizeBuiltInAudioBlob(presetKey: BuiltInPreset): Blob {
  const cached = blobCache.get(presetKey);
  if (cached) return cached;

  const config = PRESETS[presetKey];
  const totalSamples = config.durationSec * SAMPLE_RATE;
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const chordLen = totalSamples / config.chords.length;
  const beatDur = 60 / config.bpm;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const chordFloat = i / chordLen;
    const chordIdx = Math.min(config.chords.length - 1, Math.floor(chordFloat));
    const chordLocal = chordFloat - chordIdx;

    // Smooth crossfade envelope across chord boundaries
    const fadeIn = Math.min(1, chordLocal * 5);
    const fadeOut = Math.min(1, (1 - chordLocal) * 5);
    const chordEnv = Math.sin((Math.min(fadeIn, fadeOut) * Math.PI) / 2);

    const chord = config.chords[chordIdx];
    const bassFreq = config.bassNotes[chordIdx];

    // Warm detuned pad voices
    let padL = 0;
    let padR = 0;
    for (let v = 0; v < chord.length; v++) {
      const f = chord[v];
      const detune = (v % 2 === 0 ? 1 : -1) * 0.0022;
      const pan = 0.25 + (v / (chord.length - 1)) * 0.5;
      const voice =
        Math.sin(2 * Math.PI * f * (1 + detune) * t) * 0.65 +
        Math.sin(2 * Math.PI * f * 2 * (1 - detune) * t) * 0.18 * config.brightness;
      padL += voice * (1 - pan);
      padR += voice * pan;
    }

    // Gentle sub-bass pulse
    const beatPos = (t % (beatDur * 2)) / (beatDur * 2);
    const bassEnv = Math.exp(-beatPos * 3.2) * 0.8 + 0.2;
    const bass =
      Math.sin(2 * Math.PI * bassFreq * t) * 0.36 +
      Math.sin(2 * Math.PI * bassFreq * 2 * t) * 0.12;

    // Delicate arpeggiated bell note
    const stepDur = beatDur / 2;
    const stepIdx = Math.floor(t / stepDur);
    const stepLocal = (t % stepDur) / stepDur;
    const arpFreq = chord[stepIdx % chord.length] * 2;
    const arpEnv = Math.exp(-stepLocal * 6.5) * Math.min(1, stepLocal * 40);
    const arp = Math.sin(2 * Math.PI * arpFreq * t) * 0.16 * arpEnv * config.brightness;
    const arpPan = 0.5 + 0.35 * Math.sin(stepIdx * 1.1);

    // Master track fade in/out for seamless looping
    const masterFadeIn = Math.min(1, t / 1.2);
    const masterFadeOut = Math.min(1, (config.durationSec - t) / 1.4);
    const master = Math.min(masterFadeIn, masterFadeOut) * 0.42;

    left[i] = (padL * 0.22 * chordEnv + bass * 0.45 * bassEnv + arp * (1 - arpPan)) * master;
    right[i] = (padR * 0.22 * chordEnv + bass * 0.45 * bassEnv + arp * arpPan) * master;
  }

  const blob = encodeStereoWav(left, right, SAMPLE_RATE);
  blobCache.set(presetKey, blob);
  return blob;
}
