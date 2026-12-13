import { describe, it, expect } from 'vitest';
import fixture from '../fixtures/matriz-1987.json';
import {
  parseBirthDate,
  assertNotFuture,
  computeMatrix,
  computeNatalMatrix,
  assertValidPositions,
  karmicKey,
  karmicKeyString,
  wheelEnergyAtAge,
  HOUSE_CODES,
} from '@domain/index';
import { isArcanaId } from '@domain/arcana';

const birth1987 = parseBirthDate('1987-10-06');

describe('parseBirthDate', () => {
  it('aceita data ISO válida', () => {
    expect(parseBirthDate('1987-10-06')).toEqual({ year: 1987, month: 10, day: 6 });
    expect(parseBirthDate('2000-02-29')).toEqual({ year: 2000, month: 2, day: 29 });
  });

  it('rejeita datas inexistentes e formatos errados', () => {
    for (const bad of [
      '1987-02-30', '2023-02-29', '1987-13-01', '1987-00-10', '1987-10-32',
      '06/10/1987', '1987-10-6', '87-10-06', '', 'abc', '1987-10-06T00:00:00',
    ]) {
      expect(() => parseBirthDate(bad)).toThrow('INVALID_DATE');
    }
  });
});

describe('assertNotFuture', () => {
  it('recusa data futura para nascimento pessoal', () => {
    const ref = new Date('2026-12-12T00:00:00Z');
    expect(() => assertNotFuture({ year: 2027, month: 1, day: 1 }, ref)).toThrow('future');
    expect(() => assertNotFuture({ year: 2026, month: 12, day: 11 }, ref)).not.toThrow();
    expect(() => assertNotFuture({ year: 2026, month: 12, day: 12 }, ref)).not.toThrow();
  });
});

describe('computeMatrix — fixture 06/10/1987', () => {
  const positions = computeMatrix(birth1987);

  it('produz exatamente 32 posições válidas', () => {
    assertValidPositions(positions);
    expect(Object.keys(positions)).toHaveLength(32);
    for (const code of HOUSE_CODES) expect(positions).toHaveProperty(code);
    for (const v of Object.values(positions)) expect(isArcanaId(v)).toBe(true);
  });

  it('cada posição confere com a fixture', () => {
    for (const [code, expected] of Object.entries(fixture.positions)) {
      expect(positions[code as keyof typeof positions], `casa ${code}`).toBe(expected);
    }
  });

  it('valores de referência do adendo: T=6, W=3, C1=8, C2=3, E=10', () => {
    expect(positions.T).toBe(6);
    expect(positions.W).toBe(3);
    expect(positions.C1).toBe(8);
    expect(positions.C2).toBe(3);
    expect(positions.E).toBe(10);
  });

  it('chave kármica ordenada J–S–D = 15-20-5', () => {
    expect(karmicKey(positions)).toEqual([15, 20, 5]);
    expect(karmicKeyString(karmicKey(positions))).toBe('15-20-5');
  });
});

describe('propósitos 06/10/1987', () => {
  const { purposes } = computeNatalMatrix(birth1987);
  it('confere fixture: pessoal 10, social 20, universal 3', () => {
    expect(purposes.sky).toBe(15);
    expect(purposes.earth).toBe(13);
    expect(purposes.personal).toBe(10);
    expect(purposes.maleLine).toBe(10);
    expect(purposes.femaleLine).toBe(10);
    expect(purposes.social).toBe(20);
    expect(purposes.universal).toBe(3);
  });
});

describe('chakras 06/10/1987 (correção sacral do adendo)', () => {
  const { chakras } = computeNatalMatrix(birth1987);
  const byName = Object.fromEntries(chakras.rows.map((r) => [r.name, r]));

  it('sete linhas com três colunas', () => {
    expect(chakras.rows).toHaveLength(7);
    for (const [name, expected] of Object.entries(fixture.chakra_rows)) {
      const row = byName[name];
      expect([row.psychic, row.energetic, row.emotional], `chakra ${name}`).toEqual(expected);
    }
  });

  it('linha sacral corrigida: 17/15/5 (não 20)', () => {
    const sacral = byName.sacral;
    expect([sacral.psychic, sacral.energetic, sacral.emotional]).toEqual([17, 15, 5]);
  });

  it('agregados conferem: 14/12/8', () => {
    expect(chakras.totals).toEqual({ psychic: 14, energetic: 12, emotional: 8 });
  });
});

describe('roda da vida', () => {
  const { wheel, chapters, wheelIntervals } = computeNatalMatrix(birth1987);

  it('8 segmentos com 9 valores cada, conferindo fixture', () => {
    expect(wheel).toHaveLength(8);
    wheel.forEach((seg, i) => {
      const expected = fixture.wheel_segments[i];
      expect(seg.ageStart).toBe(expected.age_start);
      expect(seg.ageEnd).toBe(expected.age_end);
      expect([...seg.values]).toEqual(expected.values);
    });
  });

  it('16 capítulos de 5 cartas com âncoras compartilhadas', () => {
    expect(chapters).toHaveLength(16);
    chapters.forEach((ch, i) => {
      const expected = fixture.life_chapters[i];
      expect(ch.chapterIndex).toBe(expected.chapter);
      expect(ch.ageStart).toBe(expected.age_start);
      expect(ch.ageEnd).toBe(expected.age_end);
      expect([...ch.values]).toEqual(expected.values);
    });
    // continuidade: âncora m é compartilhada entre capítulos do mesmo trecho;
    // âncora b é compartilhada com o primeiro capítulo do trecho seguinte
    for (let i = 0; i < 8; i++) {
      expect(chapters[i * 2].values[4]).toBe(chapters[i * 2 + 1].values[0]);
      if (i < 7) expect(chapters[i * 2 + 1].values[4]).toBe(chapters[i * 2 + 2].values[0]);
    }
  });

  it('intervalos homologados: marcos cobrem lacunas do primeiro trecho', () => {
    const first = wheelIntervals.filter((iv) => iv.segmentIndex === 0);
    expect(first.map((iv) => [iv.ageStart, iv.ageEnd])).toEqual([
      [0, 1], [1, 2.5], [2.5, 3.5], [3.5, 4], [4, 6], [6, 7.5], [7.5, 8.5], [8.5, 9], [9, 11],
    ]);
    // energias do exemplo do PDF/adendo
    expect(first.map((iv) => iv.arcanaId)).toEqual([6, 16, 10, 5, 22, 6, 11, 9, 16]);
  });

  it('intervalos semiabertos: idade 2,5 seleciona o intervalo iniciado em 2,5', () => {
    const at = (age: number) =>
      wheelIntervals.find((iv) => age >= iv.ageStart && age < iv.ageEnd);
    expect(at(0)?.arcanaId).toBe(6);
    expect(at(2.5)?.arcanaId).toBe(10);
    expect(at(4)?.arcanaId).toBe(22); // marco 5 cobre 4–6
    expect(at(6)?.arcanaId).toBe(6);
    expect(at(9)?.arcanaId).toBe(16); // marco 10 cobre 9–11
    expect(at(10.5)?.arcanaId).toBe(16);
    expect(at(79.9)?.arcanaId).toBe(6); // marco 80 cobre 79–81
    expect(at(80)?.arcanaId).toBe(6); // marco 80 é exibido
  });

  it('energia diária não é prometida em idade ≥80 (pendência documentada)', () => {
    const { positions } = computeNatalMatrix(birth1987);
    expect(wheelEnergyAtAge(positions, 80)).toBeNull();
    expect(wheelEnergyAtAge(positions, 40)).not.toBeNull();
    expect(wheelEnergyAtAge(positions, -1)).toBeNull();
  });
});
