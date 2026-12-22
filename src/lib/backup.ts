import type {AuraPlaylist, AuraSettings, AuraTrack} from '../types/aura';

/**
 * Backup das playlists, favoritos e preferências. Os arquivos de música não entram:
 * as faixas são ligadas pela chave "nome do arquivo + tamanho", que não muda ao reinstalar o app.
 */
export interface BackupFile {
  app: 'aura';
  version: 1;
  exportedAt: string;
  settings: Partial<AuraSettings>;
  favorites: string[];
  playlists: Array<{name: string; tracks: string[]}>;
}

const SETTING_KEYS = [
  'lang',
  'sortMode',
  'playbackRate',
  'eqPresetId',
  'eqGains',
  'npVisualMode',
  'shuffle',
  'repeatMode',
] as const;

export function buildBackup(
  tracks: AuraTrack[],
  favorites: Set<string>,
  playlists: AuraPlaylist[],
  settings: AuraSettings,
): BackupFile {
  const keyOf = new Map(tracks.map((tr) => [tr.id, tr.key]));
  const toKeys = (ids: string[]): string[] =>
    ids.map((id) => keyOf.get(id)).filter((k): k is string => Boolean(k));
  const picked: Partial<AuraSettings> = {};
  for (const k of SETTING_KEYS) (picked as Record<string, unknown>)[k] = settings[k];
  return {
    app: 'aura',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: picked,
    favorites: toKeys([...favorites]),
    playlists: playlists.map((pl) => ({name: pl.name, tracks: toKeys(pl.tracks)})),
  };
}

export function parseBackup(text: string): BackupFile | null {
  try {
    const data = JSON.parse(text) as Partial<BackupFile>;
    if (!data || data.app !== 'aura' || data.version !== 1) return null;
    if (!Array.isArray(data.favorites) || !Array.isArray(data.playlists)) return null;
    return {
      app: 'aura',
      version: 1,
      exportedAt: String(data.exportedAt ?? ''),
      settings: typeof data.settings === 'object' && data.settings ? data.settings : {},
      favorites: data.favorites.filter((k): k is string => typeof k === 'string'),
      playlists: data.playlists
        .filter((p) => p && typeof p.name === 'string' && Array.isArray(p.tracks))
        .map((p) => ({name: p.name, tracks: p.tracks.filter((k): k is string => typeof k === 'string')})),
    };
  } catch {
    return null;
  }
}

export interface RestoreResult {
  favorites: string[];
  playlists: AuraPlaylist[];
  settings: Partial<AuraSettings>;
  /** Itens do backup cujas músicas ainda não estão no app. */
  missing: number;
}

/** Junta o backup ao que já existe (não apaga nada). */
export function restoreBackup(
  backup: BackupFile,
  tracks: AuraTrack[],
  currentFavorites: Set<string>,
  currentPlaylists: AuraPlaylist[],
): RestoreResult {
  const idOf = new Map(tracks.map((tr) => [tr.key, tr.id]));
  let missing = 0;
  const toIds = (keys: string[]): string[] => {
    const ids: string[] = [];
    for (const k of keys) {
      const id = idOf.get(k);
      if (id) ids.push(id);
      else missing++;
    }
    return ids;
  };

  const favorites = new Set(currentFavorites);
  for (const id of toIds(backup.favorites)) favorites.add(id);

  const playlists = currentPlaylists.map((pl) => ({...pl, tracks: [...pl.tracks]}));
  backup.playlists.forEach((bp, i) => {
    const ids = toIds(bp.tracks);
    const existing = playlists.find((pl) => pl.name === bp.name);
    if (existing) {
      for (const id of ids) if (!existing.tracks.includes(id)) existing.tracks.push(id);
    } else {
      playlists.push({id: `pl_${Date.now()}_${i}`, name: bp.name, tracks: ids});
    }
  });

  const settings: Partial<AuraSettings> = {};
  for (const k of SETTING_KEYS) {
    if (backup.settings[k] !== undefined) (settings as Record<string, unknown>)[k] = backup.settings[k];
  }
  return {favorites: [...favorites], playlists, settings, missing};
}
