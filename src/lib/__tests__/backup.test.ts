import {describe, expect, it} from 'vitest';
import {buildBackup, parseBackup, restoreBackup} from '../backup';
import {DEFAULT_AURA_SETTINGS} from '../auraDb';
import type {AuraTrack} from '../../types/aura';

const track = (id: string, key: string): AuraTrack => ({
  id, name: key, artist: '', album: '', folder: '', fname: key, key, mimeType: 'audio/mpeg',
  sizeBytes: 1, duration: 1, cover: null, lyrics: '', added: 1,
});

describe('backup', () => {
  const before = [track('a1', 'a.mp3_10'), track('b1', 'b.mp3_20'), track('c1', 'c.mp3_30')];

  it('exporta por chave e restaura com ids novos (reinstalação)', () => {
    const file = buildBackup(
      before,
      new Set(['a1']),
      [{id: 'pl_1', name: 'Treino', tracks: ['b1', 'c1']}],
      DEFAULT_AURA_SETTINGS,
    );
    const parsed = parseBackup(JSON.stringify(file));
    expect(parsed).not.toBeNull();

    // depois de reinstalar, as faixas têm outros ids mas as mesmas chaves
    const after = [track('x9', 'a.mp3_10'), track('y9', 'b.mp3_20')];
    const r = restoreBackup(parsed!, after, new Set(), []);
    expect(r.favorites).toEqual(['x9']);
    expect(r.playlists).toHaveLength(1);
    expect(r.playlists[0].tracks).toEqual(['y9']);
    expect(r.missing).toBe(1); // c.mp3 ainda não foi adicionada
  });

  it('junta sem apagar o que já existe', () => {
    const file = buildBackup(before, new Set(), [{id: 'p', name: 'Treino', tracks: ['a1']}], DEFAULT_AURA_SETTINGS);
    const r = restoreBackup(file, before, new Set(['c1']), [{id: 'q', name: 'Treino', tracks: ['b1']}]);
    expect(r.favorites).toEqual(['c1']);
    expect(r.playlists).toHaveLength(1);
    expect(r.playlists[0].tracks.sort()).toEqual(['a1', 'b1']);
  });

  it('rejeita arquivo inválido', () => {
    expect(parseBackup('não é json')).toBeNull();
    expect(parseBackup('{"app":"outro","version":1}')).toBeNull();
    expect(parseBackup('{"app":"aura","version":2,"favorites":[],"playlists":[]}')).toBeNull();
  });
});
