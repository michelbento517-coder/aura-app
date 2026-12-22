import {Capacitor} from '@capacitor/core';
import {Directory, Encoding, Filesystem} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';

/** Salva um texto como arquivo: abre o menu "Compartilhar" no app e baixa o arquivo no navegador. */
export async function saveTextFile(filename: string, text: string, mime = 'application/json'): Promise<boolean> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Filesystem.writeFile({path: filename, data: text, directory: Directory.Cache, encoding: Encoding.UTF8});
      const {uri} = await Filesystem.getUri({path: filename, directory: Directory.Cache});
      await Share.share({title: filename, url: uri, dialogTitle: filename});
      return true;
    }
    const url = URL.createObjectURL(new Blob([text], {type: mime}));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch {
    return false;
  }
}

/** Compartilha (app) ou copia (navegador) um texto. */
export async function shareOrCopyText(title: string, text: string): Promise<boolean> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Share.share({title, text});
      return true;
    }
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
