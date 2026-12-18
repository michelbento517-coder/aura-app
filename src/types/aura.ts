export type BuiltInPreset = 'horizon' | 'nordic' | 'glass';

export type CategoryType = 'local' | 'favorites' | 'playlists' | 'added';
export type CategoryTab = 'musicas' | 'artistas' | 'albuns' | 'pastas';
export type SortMode = 0 | 1 | 2 | 3; // 0: A-Z, 1: Z-A, 2: Artist, 3: Recent
export type RepeatMode = 0 | 1 | 2; // 0: off, 1: all, 2: one
export type LangCode = 'en' | 'pt' | 'zh' | 'hi' | 'es' | 'fr' | 'ar' | 'bn';
export type LangPref = 'auto' | LangCode;

export interface AuraThemePalette {
  isLight: boolean;
  bg: string;
  bgElevated: string;
  surface: string;
  surfaceHover: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentFg: string;
  tint: string;
  headerTop: string;
  headerBottom: string;
  rangeTrack: string;
}

export interface AuraTrack {
  id: string;
  name: string;
  artist: string;
  album: string;
  folder: string;
  fname: string;
  key: string;
  mimeType: string;
  sizeBytes: number;
  duration: number;
  cover: string | null;
  lyrics: string;
  added: number;
  hidden?: boolean;
  isBuiltIn?: boolean;
  builtInPreset?: BuiltInPreset;
}

export interface AuraPlaylist {
  id: string;
  name: string;
  tracks: string[];
}

export interface AuraSettings {
  lang: LangPref;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  sortMode: SortMode;
  playbackRate: number;
  eqPresetId: string;
  eqGains: [number, number, number, number, number];
  npVisualMode: 'vinyl' | 'spectrum';
  lastTrackId: string | null;
}
