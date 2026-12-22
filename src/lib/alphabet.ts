export const LETTERS = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];
const LETTER_ORDER = new Map(LETTERS.map((l, i) => [l, i]));

/** Letra do índice A–Z para um texto: sem acentos; números, símbolos e outros alfabetos viram "#". */
export function letterOf(s: string): string {
  const first = (s || '#')[0]
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  return /[A-Z]/.test(first) ? first : '#';
}

export function collate(a: string, b: string): number {
  return String(a).localeCompare(String(b), undefined, {numeric: true, sensitivity: 'base'});
}

/** Ordena por letra (# primeiro) e depois pelo nome, para o índice A–Z ficar sempre coerente. */
export function collateByLetter(a: string, b: string): number {
  return (LETTER_ORDER.get(letterOf(a)) ?? 0) - (LETTER_ORDER.get(letterOf(b)) ?? 0) || collate(a, b);
}
