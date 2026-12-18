export interface ParsedAudioTags {
  title?: string;
  artist?: string;
  album?: string;
  lyrics?: string;
  cover?: string | null;
}

const MIME_MAP: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  m4b: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  flac: 'audio/flac',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg',
  webm: 'audio/webm',
  weba: 'audio/webm',
  '3gp': 'audio/3gpp',
  mka: 'audio/x-matroska',
  amr: 'audio/amr',
};

export function extOf(name: string): string {
  return (String(name || '').split('.').pop() || '').toLowerCase();
}

export function isSupportedAudioFile(file: File): boolean {
  if (file.type && file.type.startsWith('audio/')) return true;
  return /\.(mp3|m4a|m4b|mp4|aac|wav|flac|ogg|oga|opus|webm|weba|3gp|mka|amr)$/i.test(file.name);
}

export function fixAudioBlob(blob: Blob, filename?: string): Blob {
  const want = MIME_MAP[extOf(filename || (blob as File).name || '')];
  if (want && blob.type !== want) {
    return new Blob([blob], {type: want});
  }
  return blob;
}

export async function cloneFileToSolidBlob(file: File): Promise<Blob> {
  const buffer = await file.arrayBuffer();
  return new Blob([buffer], {type: MIME_MAP[extOf(file.name)] || file.type || 'audio/mpeg'});
}

async function readBytes(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

function latin(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    s += String.fromCharCode(bytes[i]);
  }
  return s;
}

function decodeText(bytes: Uint8Array, enc: number): string {
  try {
    if (enc === 0) return latin(bytes);
    if (enc === 1) {
      if (bytes[0] === 0xfe && bytes[1] === 0xff) {
        return new TextDecoder('utf-16be').decode(bytes.subarray(2));
      }
      if (bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder('utf-16le').decode(bytes.subarray(2));
      }
      return new TextDecoder('utf-16le').decode(bytes);
    }
    return new TextDecoder(enc === 2 ? 'utf-16be' : 'utf-8').decode(bytes);
  } catch {
    return latin(bytes);
  }
}

function cleanStr(s: string): string {
  return s.replace(/\u0000[\s\S]*$/, '').replace(/^\uFEFF/, '').trim();
}

function sniffMime(data: Uint8Array): string {
  if (data[0] === 0x89) return 'image/png';
  if (data[0] === 0x47) return 'image/gif';
  if (data[0] === 0x52) return 'image/webp';
  return 'image/jpeg';
}

function u32(b: Uint8Array, o: number): number {
  return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
}

function synch(b: Uint8Array, o: number): number {
  return ((b[o] & 127) << 21) | ((b[o + 1] & 127) << 14) | ((b[o + 2] & 127) << 7) | (b[o + 3] & 127);
}

function bytesToDataUrl(data: Uint8Array, format: string): string {
  let bin = '';
  const chunk = 8192;
  for (let i = 0; i < data.length; i += chunk) {
    bin += String.fromCharCode(...data.subarray(i, i + chunk));
  }
  return `data:${format};base64,${btoa(bin)}`;
}

async function shrinkCover(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.width;
        const h = img.height;
        if (w < 8 || h < 8) return resolve(src);

        const probeCanvas = document.createElement('canvas');
        probeCanvas.width = w;
        probeCanvas.height = h;
        const pCtx = probeCanvas.getContext('2d');
        if (!pCtx) return resolve(src);
        pCtx.drawImage(img, 0, 0);

        const imgData = pCtx.getImageData(0, 0, w, h).data;
        const samplePx = (x: number, y: number) => {
          const i = (y * w + x) * 4;
          return [imgData[i], imgData[i + 1], imgData[i + 2]] as const;
        };

        const ref = samplePx(0, 0);
        const isUniformRow = (y: number) => {
          let diff = 0;
          const step = Math.max(1, Math.floor(w / 32));
          let count = 0;
          for (let x = 0; x < w; x += step) {
            const p = samplePx(x, y);
            diff += Math.abs(p[0] - ref[0]) + Math.abs(p[1] - ref[1]) + Math.abs(p[2] - ref[2]);
            count++;
          }
          return diff / (count * 3) < 14;
        };
        const isUniformCol = (x: number) => {
          let diff = 0;
          const step = Math.max(1, Math.floor(h / 32));
          let count = 0;
          for (let y = 0; y < h; y += step) {
            const p = samplePx(x, y);
            diff += Math.abs(p[0] - ref[0]) + Math.abs(p[1] - ref[1]) + Math.abs(p[2] - ref[2]);
            count++;
          }
          return diff / (count * 3) < 14;
        };

        const maxInsetX = Math.floor(w * 0.2);
        const maxInsetY = Math.floor(h * 0.2);
        let top = 0;
        let bottom = h - 1;
        let left = 0;
        let right = w - 1;

        while (top < maxInsetY && isUniformRow(top)) top++;
        while (bottom > h - 1 - maxInsetY && isUniformRow(bottom)) bottom--;
        while (left < maxInsetX && isUniformCol(left)) left++;
        while (right > w - 1 - maxInsetX && isUniformCol(right)) right--;

        const croppedW = Math.max(1, right - left + 1);
        const croppedH = Math.max(1, bottom - top + 1);
        const didTrim = top > 2 || left > 2 || bottom < h - 3 || right < w - 3;

        if (!didTrim && src.length < 180000) {
          resolve(src);
          return;
        }

        const side = Math.min(600, Math.max(croppedW, croppedH));
        const outCanvas = document.createElement('canvas');
        outCanvas.width = side;
        outCanvas.height = side;
        const outCtx = outCanvas.getContext('2d');
        if (outCtx) {
          // Center square-cover crop so non-square covers also fill circles edge-to-edge
          const minDim = Math.min(croppedW, croppedH);
          const sx = left + Math.floor((croppedW - minDim) / 2);
          const sy = top + Math.floor((croppedH - minDim) / 2);
          outCtx.drawImage(probeCanvas, sx, sy, minDim, minDim, 0, 0, side, side);
          resolve(outCanvas.toDataURL('image/jpeg', 0.84));
          return;
        }
      } catch {
        // Fallback to original cover
      }
      resolve(src);
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

async function parseId3v2(file: File): Promise<ParsedAudioTags | null> {
  const h = await readBytes(file.slice(0, 10));
  if (h.length < 10 || h[0] !== 0x49 || h[1] !== 0x44 || h[2] !== 0x33) return null;
  const ver = h[3];
  const flags = h[5];
  const size = synch(h, 6);
  let b = await readBytes(file.slice(10, 10 + Math.min(size, 8 * 1024 * 1024)));

  if ((flags & 0x80) !== 0 && ver < 4) {
    const out: number[] = [];
    for (let i = 0; i < b.length; i++) {
      out.push(b[i]);
      if (b[i] === 0xff && b[i + 1] === 0) i++;
    }
    b = Uint8Array.from(out);
  }

  let p = 0;
  if ((flags & 0x40) !== 0 && b.length >= 4) {
    p = ver === 4 ? synch(b, 0) : u32(b, 0) + 4;
  }

  const tags: ParsedAudioTags = {};
  const idLen = ver === 2 ? 3 : 4;
  const headerLen = ver === 2 ? 6 : 10;

  while (p + headerLen <= b.length && b[p] !== 0) {
    const id = latin(b.subarray(p, p + idLen));
    const fs =
      ver === 2
        ? (b[p + 3] << 16) | (b[p + 4] << 8) | b[p + 5]
        : ver === 4
        ? synch(b, p + 4)
        : u32(b, p + 4);
    const fl = ver > 2 ? b[p + 9] : 0;
    let d = b.subarray(p + headerLen, p + headerLen + fs);
    p += headerLen + fs;
    if (fs <= 0 || !d.length) continue;
    if (ver === 4 && (fl & 1) !== 0 && d.length > 4) d = d.subarray(4);

    const enc = d[0];
    if (id === 'TIT2' || id === 'TT2') tags.title = cleanStr(decodeText(d.subarray(1), enc));
    else if (id === 'TPE1' || id === 'TP1') tags.artist = cleanStr(decodeText(d.subarray(1), enc));
    else if (id === 'TALB' || id === 'TAL') tags.album = cleanStr(decodeText(d.subarray(1), enc));
    else if ((id === 'USLT' || id === 'ULT') && !tags.lyrics) {
      let i = 4;
      if (enc === 1 || enc === 2) {
        while (i + 1 < d.length && !(d[i] === 0 && d[i + 1] === 0)) i += 2;
        i += 2;
      } else {
        while (i < d.length && d[i] !== 0) i++;
        i++;
      }
      if (i < d.length) {
        tags.lyrics = decodeText(d.subarray(i), enc).replace(/\u0000/g, '').trim();
      }
    } else if ((id === 'APIC' || id === 'PIC') && !tags.cover) {
      let i = 4;
      if (id === 'APIC') {
        let j = 1;
        while (j < d.length && d[j] !== 0) j++;
        i = j + 1;
      }
      i++; // picture type byte
      if (enc === 1 || enc === 2) {
        while (i + 1 < d.length && !(d[i] === 0 && d[i + 1] === 0)) i += 2;
        i += 2;
      } else {
        while (i < d.length && d[i] !== 0) i++;
        i++;
      }
      const data = d.subarray(i);
      if (data.length > 100) {
        tags.cover = await shrinkCover(bytesToDataUrl(data, sniffMime(data)));
      }
    }
  }
  return tags;
}

async function parseId3v1(file: File): Promise<ParsedAudioTags | null> {
  if (file.size < 128) return null;
  const x = await readBytes(file.slice(-128));
  if (x[0] !== 84 || x[1] !== 65 || x[2] !== 71) return null;
  const f = (a: number, z: number) => cleanStr(latin(x.subarray(a, z)));
  return {title: f(3, 33), artist: f(33, 63), album: f(63, 93)};
}

async function parseMp4Tags(file: File): Promise<ParsedAudioTags | null> {
  let pos = 0;
  let moov: Uint8Array | null = null;
  while (pos + 8 <= file.size) {
    const h = await readBytes(file.slice(pos, pos + 16));
    if (h.length < 8) break;
    let sz = u32(h, 0);
    let hs = 8;
    const ty = latin(h.subarray(4, 8));
    if (sz === 1 && h.length >= 16) {
      sz = u32(h, 12);
      hs = 16;
    }
    if (sz === 0) sz = file.size - pos;
    if (sz < hs) break;
    if (ty === 'moov') {
      if (sz > 16 * 1024 * 1024) return null;
      moov = await readBytes(file.slice(pos + hs, pos + sz));
      break;
    }
    pos += sz;
  }
  if (!moov) return null;

  const kids = (b: Uint8Array) => {
    const out: Array<[string, Uint8Array]> = [];
    for (let o = 0; o + 8 <= b.length; ) {
      const sz = u32(b, o);
      if (sz < 8) break;
      out.push([latin(b.subarray(o + 4, o + 8)), b.subarray(o + 8, Math.min(o + sz, b.length))]);
      o += sz;
    }
    return out;
  };
  const get = (b: Uint8Array, ty: string) => kids(b).find((x) => x[0] === ty)?.[1];
  const udta = get(moov, 'udta');
  const meta = udta && get(udta, 'meta');
  const ilst = meta && meta.length > 4 ? get(meta.subarray(4), 'ilst') : undefined;
  if (!ilst) return null;

  const tags: ParsedAudioTags = {};
  const map: Record<string, keyof ParsedAudioTags> = {
    '\u00A9nam': 'title',
    '\u00A9ART': 'artist',
    '\u00A9alb': 'album',
    '\u00A9lyr': 'lyrics',
  };

  for (const [ty, b] of kids(ilst)) {
    const dt = get(b, 'data');
    if (!dt || dt.length <= 8) continue;
    const pl = dt.subarray(8);
    const field = map[ty];
    if (field) {
      tags[field] = cleanStr(decodeText(pl, 3));
    } else if (ty === 'covr' && pl.length > 100 && !tags.cover) {
      tags.cover = await shrinkCover(bytesToDataUrl(pl, sniffMime(pl)));
    }
  }
  return tags;
}

async function parseFlacTags(file: File): Promise<ParsedAudioTags | null> {
  if (latin(await readBytes(file.slice(0, 4))) !== 'fLaC') return null;
  let pos = 4;
  const tags: ParsedAudioTags = {};

  while (pos < file.size) {
    const bh = await readBytes(file.slice(pos, pos + 4));
    if (bh.length < 4) break;
    const last = (bh[0] & 128) !== 0;
    const ty = bh[0] & 127;
    const len = (bh[1] << 16) | (bh[2] << 8) | bh[3];
    pos += 4;
    if ((ty === 4 || ty === 6) && len < 12 * 1024 * 1024) {
      const b = await readBytes(file.slice(pos, pos + len));
      const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
      if (ty === 4 && b.length >= 8) {
        let o = 4 + dv.getUint32(0, true);
        if (o + 4 <= b.length) {
          const n = dv.getUint32(o, true);
          o += 4;
          for (let i = 0; i < n && o + 4 <= b.length; i++) {
            const l = dv.getUint32(o, true);
            o += 4;
            if (o + l > b.length) break;
            const s = decodeText(b.subarray(o, o + l), 3);
            o += l;
            const k = s.indexOf('=');
            if (k < 0) continue;
            const key = s.slice(0, k).toUpperCase();
            const val = s.slice(k + 1);
            if (key === 'TITLE') tags.title = val;
            else if (key === 'ARTIST') tags.artist = val;
            else if (key === 'ALBUM') tags.album = val;
            else if (key === 'LYRICS' || key === 'UNSYNCEDLYRICS') tags.lyrics = val;
          }
        }
      } else if (ty === 6 && !tags.cover && b.length >= 32) {
        let o = 4;
        o += 4 + dv.getUint32(o);
        o += 4 + dv.getUint32(o) + 16;
        if (o + 4 <= b.length) {
          const pl = dv.getUint32(o);
          o += 4;
          const data = b.subarray(o, o + pl);
          if (data.length > 100) {
            tags.cover = await shrinkCover(bytesToDataUrl(data, sniffMime(data)));
          }
        }
      }
    }
    pos += len;
    if (last) break;
  }
  return tags;
}

export async function readAudioTags(file: File): Promise<ParsedAudioTags> {
  try {
    const head = await readBytes(file.slice(0, 12));
    let parsed: ParsedAudioTags | null = null;
    if (head.length >= 8 && latin(head.subarray(4, 8)) === 'ftyp') {
      parsed = await parseMp4Tags(file);
    } else if (head.length >= 4 && latin(head.subarray(0, 4)) === 'fLaC') {
      parsed = await parseFlacTags(file);
    } else {
      parsed = await parseId3v2(file);
    }
    const v1 = await parseId3v1(file).catch(() => null);
    const merged: ParsedAudioTags = {...(v1 || {})};
    if (parsed) {
      if (parsed.title) merged.title = parsed.title;
      if (parsed.artist) merged.artist = parsed.artist;
      if (parsed.album) merged.album = parsed.album;
      if (parsed.lyrics) merged.lyrics = parsed.lyrics;
      if (parsed.cover) merged.cover = parsed.cover;
    }
    return merged;
  } catch {
    return {};
  }
}

export async function probeAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = url;
    let done = false;
    const finish = (dur: number) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(url);
      audio.removeAttribute('src');
      audio.load();
      resolve(Number.isFinite(dur) && dur > 0 ? dur : 0);
    };
    const timer = window.setTimeout(() => finish(0), 3000);
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      finish(audio.duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      finish(0);
    };
  });
}
