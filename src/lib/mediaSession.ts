import {Capacitor} from '@capacitor/core';
import {MediaSession as NativeMediaSession} from '@capgo/capacitor-media-session';
import {DEFAULT_ART} from './defaultArt';

/**
 * Controles do sistema (notificação, tela de bloqueio, fones/bluetooth).
 * - App Android/iOS: usa o plugin nativo (notificação de mídia real + Now Playing do iOS).
 * - Navegador: usa a Media Session API padrão.
 */
export type SessionAction =
  | 'play'
  | 'pause'
  | 'stop'
  | 'previoustrack'
  | 'nexttrack'
  | 'seekto'
  | 'seekbackward'
  | 'seekforward';
export type SessionHandler = (details: {seekTime?: number | null}) => void;
export interface SessionArtwork {
  src: string;
  sizes?: string;
  type?: string;
}

// Android: plugin nativo (notificação de mídia). iOS: a Media Session do próprio WebKit,
// que já cuida da capa, dos botões anterior/próxima e da barra de progresso na tela de bloqueio.
const native = (): boolean => Capacitor.getPlatform() === 'android';
const web = (): boolean => typeof navigator !== 'undefined' && 'mediaSession' in navigator;
const ignore = (): void => {};

export function setMetadata(meta: {
  title: string;
  artist: string;
  album: string;
  artwork: SessionArtwork[];
}): void {
  if (native()) {
    // O plugin nativo só lê capas em data: ou http(s); blob: e caminhos locais não funcionam.
    const usable = meta.artwork.filter(
      (a) => a.src.startsWith('data:') || /^https?:\/\/(?!localhost)/.test(a.src),
    );
    const artwork = usable.length > 0 ? usable : [{src: DEFAULT_ART, sizes: '512x512', type: 'image/png'}];
    void NativeMediaSession.setMetadata({
      title: meta.title,
      artist: meta.artist,
      album: meta.album,
      artwork,
    }).catch(ignore);
    return;
  }
  if (!web()) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata(meta);
  } catch {
    /* ignora */
  }
}

export function setPlaybackState(state: 'playing' | 'paused'): void {
  if (native()) {
    void NativeMediaSession.setPlaybackState({playbackState: state}).catch(ignore);
    return;
  }
  if (!web()) return;
  try {
    navigator.mediaSession.playbackState = state;
  } catch {
    /* ignora */
  }
}

export function setPositionState(p: {duration: number; position: number; playbackRate: number}): void {
  if (native()) {
    void NativeMediaSession.setPositionState(p).catch(ignore);
    return;
  }
  if (!web() || !navigator.mediaSession.setPositionState) return;
  try {
    navigator.mediaSession.setPositionState(p);
  } catch {
    /* ignora */
  }
}

export function setActionHandler(action: SessionAction, handler: SessionHandler | null): void {
  if (native()) {
    void NativeMediaSession.setActionHandler({action}, handler).catch(ignore);
    return;
  }
  if (!web()) return;
  try {
    navigator.mediaSession.setActionHandler(
      action,
      handler ? (d) => handler({seekTime: d.seekTime}) : null,
    );
  } catch {
    /* ignora */
  }
}
