import {Capacitor} from '@capacitor/core';
import {Directory, Filesystem} from '@capacitor/filesystem';

/**
 * No app (Android/iOS) os arquivos de música ficam numa pasta do app, e não dentro do
 * banco do navegador. Assim não ocupam o dobro de espaço, são tocados direto do disco
 * (sem carregar tudo na memória) e o sistema não os apaga por falta de espaço.
 * No navegador (ou se a gravação falhar) continua usando o IndexedDB.
 */
const DIR = 'aura-media';
const CHUNK = 3 * 1024 * 1024; // múltiplo de 3 para o base64 não "quebrar" entre pedaços

export interface FsMarker {
  fsPath: string;
}

export const isFsMarker = (v: unknown): v is FsMarker =>
  typeof v === 'object' && v !== null && typeof (v as FsMarker).fsPath === 'string';

const canUseFs = (): boolean => Capacitor.isNativePlatform();

function extOf(name: string): string {
  const m = /\.([A-Za-z0-9]{1,5})$/.exec(name || '');
  return m ? `.${m[1].toLowerCase()}` : '';
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(',')[1] ?? '');
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });
}

/** Grava o arquivo em pedaços. Devolve null se não for possível (aí usa-se o IndexedDB). */
export async function writeMedia(id: string, blob: Blob, fname: string): Promise<FsMarker | null> {
  if (!canUseFs()) return null;
  const path = `${DIR}/${id}${extOf(fname)}`;
  try {
    let offset = 0;
    do {
      const data = await toBase64(blob.slice(offset, offset + CHUNK));
      if (offset === 0) {
        await Filesystem.writeFile({path, data, directory: Directory.Data, recursive: true});
      } else {
        await Filesystem.appendFile({path, data, directory: Directory.Data});
      }
      offset += CHUNK;
    } while (offset < blob.size);
    return {fsPath: path};
  } catch {
    try {
      await Filesystem.deleteFile({path, directory: Directory.Data});
    } catch {
      /* nada a apagar */
    }
    return null;
  }
}

export async function mediaUrl(marker: FsMarker): Promise<string | null> {
  try {
    const {uri} = await Filesystem.getUri({path: marker.fsPath, directory: Directory.Data});
    return Capacitor.convertFileSrc(uri);
  } catch {
    return null;
  }
}

export async function removeMedia(marker: FsMarker): Promise<void> {
  try {
    await Filesystem.deleteFile({path: marker.fsPath, directory: Directory.Data});
  } catch {
    /* já não existe */
  }
}

export async function removeAllMedia(): Promise<void> {
  if (!canUseFs()) return;
  try {
    await Filesystem.rmdir({path: DIR, directory: Directory.Data, recursive: true});
  } catch {
    /* pasta inexistente */
  }
}
