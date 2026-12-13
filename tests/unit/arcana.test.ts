import { describe, it, expect } from 'vitest';
import { reduceArcana, arcanaById, arcanaRoman, ARCANA, isArcanaId } from '@domain/arcana';

describe('reduceArcana', () => {
  it('mantém valores já no domínio 1–22', () => {
    for (const n of [1, 11, 19, 22]) expect(reduceArcana(n)).toBe(n);
  });

  it('reduz por soma de algarismos até 1–22', () => {
    expect(reduceArcana(23)).toBe(5); // 2+3
    expect(reduceArcana(29)).toBe(11); // 2+9=11 permanece
    expect(reduceArcana(99)).toBe(18); // 9+9=18
    expect(reduceArcana(30)).toBe(3);
    expect(reduceArcana(56)).toBe(11); // 5+6
    expect(reduceArcana(31)).toBe(4);
    expect(reduceArcana(44)).toBe(8);
  });

  it('reduz em laço (múltiplas iterações quando necessário)', () => {
    // 999 → 27 → 9
    expect(reduceArcana(999)).toBe(9);
    // 88 → 16
    expect(reduceArcana(88)).toBe(16);
  });

  it('rejeita entradas inválidas', () => {
    for (const bad of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => reduceArcana(bad)).toThrow('INVALID_POSITIVE_INTEGER');
    }
  });

  it('não é módulo 22 nem raiz digital até 9', () => {
    expect(reduceArcana(23)).not.toBe(1); // módulo daria 1
    expect(reduceArcana(29)).not.toBe(2); // raiz digital daria 2
  });
});

describe('catálogo de arcanos', () => {
  it('tem 22 arcanos com ids 1–22', () => {
    expect(ARCANA).toHaveLength(22);
    ARCANA.forEach((a, i) => expect(a.id).toBe(i + 1));
  });

  it('numeração do método: Justiça 8, Força 11, Louco 22', () => {
    expect(arcanaById(8).name).toBe('A Justiça');
    expect(arcanaById(11).name).toBe('A Força');
    expect(arcanaById(22).name).toBe('O Louco');
    expect(arcanaById(3).name).toBe('A Imperatriz');
  });

  it('algarismos romanos', () => {
    expect(arcanaRoman(1)).toBe('I');
    expect(arcanaRoman(3)).toBe('III');
    expect(arcanaRoman(22)).toBe('XXII');
    expect(() => arcanaRoman(23)).toThrow();
  });

  it('isArcanaId', () => {
    expect(isArcanaId(22)).toBe(true);
    expect(isArcanaId(23)).toBe(false);
    expect(isArcanaId(0)).toBe(false);
    expect(isArcanaId(1.5)).toBe(false);
  });
});
