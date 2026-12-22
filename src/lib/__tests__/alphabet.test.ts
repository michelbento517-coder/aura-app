import {describe, expect, it} from 'vitest';
import {LETTERS, collateByLetter, letterOf} from '../alphabet';

describe('letterOf', () => {
  it('ignora acentos e caixa', () => {
    expect(letterOf('éden')).toBe('E');
    expect(letterOf('Ícaro')).toBe('I');
    expect(letterOf('ürün')).toBe('U');
  });
  it('agrupa números, símbolos e outros alfabetos em #', () => {
    expect(letterOf('007')).toBe('#');
    expect(letterOf('(Intro)')).toBe('#');
    expect(letterOf('Привет')).toBe('#');
    expect(letterOf('夜空')).toBe('#');
    expect(letterOf('')).toBe('#');
  });
});

describe('collateByLetter', () => {
  it('põe # primeiro e depois A–Z', () => {
    const names = ['Zona', 'Привет', 'Amor', '7 Anos', 'Éden', 'Bossa'];
    const sorted = [...names].sort(collateByLetter);
    expect(sorted.slice(0, 2).sort()).toEqual(['7 Anos', 'Привет'].sort());
    expect(sorted.slice(2)).toEqual(['Amor', 'Bossa', 'Éden', 'Zona']);
  });
  it('a ordem das letras da lista segue o índice', () => {
    const names = ['Zona', 'Amor', '1999', 'Mar', 'Noite', 'Éden'];
    const letters = [...names].sort(collateByLetter).map(letterOf);
    const order = letters.map((l) => LETTERS.indexOf(l));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});
