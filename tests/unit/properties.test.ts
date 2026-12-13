import { describe, it, expect } from 'vitest';
import {
  computeMatrix,
  computeNatalMatrix,
  parseBirthDate,
  assertValidPositions,
} from '@domain/index';
import { isArcanaId } from '@domain/arcana';
import fixtureV11 from '../fixtures/metodologia-v1.1.json';

function isLeap(y: number) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

/** Datas válidas determinísticas pseudo-aleatórias no domínio 1900–2100 */
function* validDates(count: number) {
  let seed = 42;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < count; i++) {
    const year = 1900 + Math.floor(rand() * 201);
    const month = 1 + Math.floor(rand() * 12);
    const dim = [31, isLeap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
    const day = 1 + Math.floor(rand() * dim);
    yield { year, month, day };
  }
}

describe('propriedades do motor', () => {
  it('resultado determinístico e domínio 1–22 em 500 datas', () => {
    for (const birth of validDates(500)) {
      const p1 = computeMatrix(birth);
      const p2 = computeMatrix(birth);
      expect(p1).toEqual(p2);
      assertValidPositions(p1);
      for (const v of Object.values(p1)) expect(isArcanaId(v)).toBe(true);
    }
  });

  it('roda de qualquer data tem âncoras A,F,B,G,C,H,D,I,A', () => {
    for (const birth of validDates(50)) {
      const { positions, wheel } = computeNatalMatrix(birth);
      const anchors = ['A', 'F', 'B', 'G', 'C', 'H', 'D', 'I', 'A'] as const;
      wheel.forEach((seg, i) => {
        expect(seg.values[0]).toBe(positions[anchors[i]]);
        expect(seg.values[8]).toBe(positions[anchors[i + 1]]);
      });
    }
  });

  it('E está sempre no conjunto alcançável documentado', () => {
    const reachableE = new Set(fixtureV11.domain_audit.coverage_by_house.E);
    for (const birth of validDates(500)) {
      expect(reachableE.has(computeMatrix(birth).E)).toBe(true);
    }
  });

  it('cobertura documentada: pares casa×energia 1900–2100 = 602', () => {
    // Auditoria pesada (73k datas) roda offline; aqui validamos a estrutura
    // da fixture gerada pelo script de referência.
    const audit = fixtureV11.domain_audit;
    expect(audit.individual_reachable_pairs).toBe(602);
    expect(audit.broad_years_1_to_9999_pairs).toBe(604);
    expect(audit.valid_calendar_dates).toBe(73414);
    // B só alcança 1–12 no domínio natal
    expect(audit.coverage_by_house.B).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    // E nunca alcança os valores ausentes documentados
    expect(audit.coverage_by_house.E).toEqual(
      [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22],
    );
  });

  it('29/02 em ano bissexto produz matriz válida; em ano comum é rejeitado', () => {
    expect(() => parseBirthDate('2000-02-29')).not.toThrow();
    expect(() => parseBirthDate('1900-02-29')).toThrow();
    expect(() => parseBirthDate('2024-02-29')).not.toThrow();
    assertValidPositions(computeMatrix(parseBirthDate('2000-02-29')));
  });
});
