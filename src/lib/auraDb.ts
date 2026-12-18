import type {AuraPlaylist, AuraSettings, AuraTrack} from '../types/aura';
import {fixAudioBlob} from './audioTags';
import {synthesizeBuiltInAudioBlob} from './synthAudio';

const DB_NAME = 'ProMusicPlayerDB';
const DB_VERSION = 2;
const STORE_TRACKS = 'tracks';
const STORE_BLOBS = 'blobs';

const SETTINGS_KEY = 'aura-settings-v2';

export const DEFAULT_AURA_SETTINGS: AuraSettings = {
  lang: 'auto',
  volume: 1,
  isMuted: false,
  shuffle: false,
  repeatMode: 0,
  sortMode: 0,
  playbackRate: 1,
  eqPresetId: 'flat',
  eqGains: [0, 0, 0, 0, 0],
  npVisualMode: 'vinyl',
  lastTrackId: null,
};

export const DEMO_TRACKS: AuraTrack[] = [
  {
    id: 'aura-demo-horizon',
    name: 'Horizonte Noturno',
    artist: 'Estúdio Aura',
    album: 'Atmosferas Offline',
    folder: 'Demo',
    fname: 'Horizonte Noturno.wav',
    key: 'aura-demo-horizon',
    mimeType: 'audio/wav',
    sizeBytes: 4939244,
    duration: 28,
    cover: '/src/assets/images/cover_midnight_horizon_1797515398539.jpg',
    lyrics: '',
    added: 1765000000000,
    isBuiltIn: true,
    builtInPreset: 'horizon',
  },
  {
    id: 'aura-demo-nordic',
    name: 'Ecos do Norte',
    artist: 'Estúdio Aura',
    album: 'Paisagens Acústicas',
    folder: 'Demo',
    fname: 'Ecos do Norte.wav',
    key: 'aura-demo-nordic',
    mimeType: 'audio/wav',
    sizeBytes: 5644844,
    duration: 32,
    cover: '/src/assets/images/cover_nordic_echoes_1797515400153.jpg',
    lyrics: '',
    added: 1765000001000,
    isBuiltIn: true,
    builtInPreset: 'nordic',
  },
  {
    id: 'aura-demo-glass',
    name: 'Pulso de Cristal',
    artist: 'Estúdio Aura',
    album: 'Síntese Pura',
    folder: 'Demo',
    fname: 'Pulso de Cristal.wav',
    key: 'aura-demo-glass',
    mimeType: 'audio/wav',
    sizeBytes: 4233644,
    duration: 24,
    cover: '/src/assets/images/cover_glass_pulse_1797515400100.jpg',
    lyrics: '',
    added: 1765000002000,
    isBuiltIn: true,
    builtInPreset: 'glass',
  },
];

function openAuraDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_TRACKS)) {
        db.createObjectStore(STORE_TRACKS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function reqPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Loads lightweight track metadata only (NO giant audio blobs into RAM!).
 * Seamlessly migrates legacy v1 records (where `blob` was stored inside `tracks`).
 */
export async function loadAllTracksMeta(): Promise<AuraTrack[]> {
  const db = await openAuraDb();
  const tx = db.transaction([STORE_TRACKS], 'readonly');
  const rawList = await reqPromise(
    tx.objectStore(STORE_TRACKS).getAll() as IDBRequest<Array<AuraTrack & {blob?: Blob}>>
  );

  const migratedMeta: AuraTrack[] = [];
  const legacyToMigrate: Array<{meta: AuraTrack; blob: Blob}> = [];

  for (const raw of rawList) {
    const {blob, ...rest} = raw;
    const meta: AuraTrack = {
      ...rest,
      folder: rest.folder || 'Ficheiros',
      fname: rest.fname || rest.name,
      key: rest.key || `${rest.fname || rest.name}_${rest.sizeBytes || 0}`,
      mimeType: rest.mimeType || (blob ? blob.type : 'audio/mpeg'),
      sizeBytes: rest.sizeBytes || (blob ? blob.size : 0),
      duration: rest.duration || 0,
      cover: rest.cover || null,
      lyrics: rest.lyrics || '',
      added: rest.added || Date.now(),
    };
    migratedMeta.push(meta);
    if (blob instanceof Blob) {
      legacyToMigrate.push({meta, blob});
    }
  }

  // Background migration of v1 records to split stores
  if (legacyToMigrate.length > 0) {
    try {
      const mTx = db.transaction([STORE_TRACKS, STORE_BLOBS], 'readwrite');
      const trackStore = mTx.objectStore(STORE_TRACKS);
      const blobStore = mTx.objectStore(STORE_BLOBS);
      for (const item of legacyToMigrate) {
        trackStore.put(item.meta);
        blobStore.put(item.blob, item.meta.id);
      }
    } catch {
      // Non-fatal if background migration fails
    }
  }

  return migratedMeta;
}

export async function saveTrackAndBlob(track: AuraTrack, blob?: Blob): Promise<void> {
  const db = await openAuraDb();
  const stores = blob ? [STORE_TRACKS, STORE_BLOBS] : [STORE_TRACKS];
  const tx = db.transaction(stores, 'readwrite');
  tx.objectStore(STORE_TRACKS).put(track);
  if (blob) {
    tx.objectStore(STORE_BLOBS).put(blob, track.id);
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function updateTrackMeta(track: AuraTrack): Promise<void> {
  await saveTrackAndBlob(track);
}

export async function deleteTrackAndBlob(id: string): Promise<void> {
  const db = await openAuraDb();
  const tx = db.transaction([STORE_TRACKS, STORE_BLOBS], 'readwrite');
  tx.objectStore(STORE_TRACKS).delete(id);
  tx.objectStore(STORE_BLOBS).delete(id);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllTracksAndBlobs(): Promise<void> {
  const db = await openAuraDb();
  const tx = db.transaction([STORE_TRACKS, STORE_BLOBS], 'readwrite');
  tx.objectStore(STORE_TRACKS).clear();
  tx.objectStore(STORE_BLOBS).clear();
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Fetches ONLY the requested track's Blob on demand so RAM usage stays minimal!
 */
export async function getTrackBlobUrl(track: AuraTrack): Promise<string | null> {
  if (track.isBuiltIn && track.builtInPreset) {
    const blob = synthesizeBuiltInAudioBlob(track.builtInPreset);
    return URL.createObjectURL(blob);
  }
  const db = await openAuraDb();
  const tx = db.transaction([STORE_BLOBS], 'readonly');
  const blob = await reqPromise(
    tx.objectStore(STORE_BLOBS).get(track.id) as IDBRequest<Blob | undefined>
  );
  if (!blob) return null;
  return URL.createObjectURL(fixAudioBlob(blob, track.fname));
}

export function loadFavorites(): string[] {
  try {
    return JSON.parse(localStorage.getItem('favorites') || '[]');
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem('favorites', JSON.stringify(ids));
  } catch {}
}

export function loadRecents(): string[] {
  try {
    return JSON.parse(localStorage.getItem('recents') || '[]');
  } catch {
    return [];
  }
}

export function saveRecents(ids: string[]): void {
  try {
    localStorage.setItem('recents', JSON.stringify(ids));
  } catch {}
}

export function loadPlaylists(): AuraPlaylist[] {
  try {
    return JSON.parse(localStorage.getItem('playlists') || '[]');
  } catch {
    return [];
  }
}

export function savePlaylists(playlists: AuraPlaylist[]): void {
  try {
    localStorage.setItem('playlists', JSON.stringify(playlists));
  } catch {}
}

export function loadAuraSettings(): AuraSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      // Preserve legacy Aura preferences if upgrading from v1
      const legacyLang = localStorage.getItem('lang') as AuraSettings['lang'] | null;
      const legacyShuffle = localStorage.getItem('shuffle') === '1';
      const legacyRepeat = (Number(localStorage.getItem('repeat') || 0) % 3) as AuraSettings['repeatMode'];
      const legacySort = (Number(localStorage.getItem('sort') || 0) % 4) as AuraSettings['sortMode'];
      const lastTrackId = localStorage.getItem('lastTrack');
      return {
        ...DEFAULT_AURA_SETTINGS,
        lang: legacyLang || 'auto',
        shuffle: legacyShuffle,
        repeatMode: legacyRepeat,
        sortMode: legacySort,
        lastTrackId,
      };
    }
    return {...DEFAULT_AURA_SETTINGS, ...JSON.parse(raw)};
  } catch {
    return DEFAULT_AURA_SETTINGS;
  }
}

export function saveAuraSettings(settings: AuraSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    localStorage.setItem('lang', settings.lang);
    if (settings.lastTrackId) {
      localStorage.setItem('lastTrack', settings.lastTrackId);
    }
  } catch {}
}
