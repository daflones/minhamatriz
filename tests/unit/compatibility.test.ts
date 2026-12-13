import { describe, it, expect } from 'vitest';
import fixtureV11 from '../fixtures/metodologia-v1.1.json';
import {
  parseBirthDate,
  computePrimary,
  computeJointMatrix,
  jointResult,
  karmicKey,
  karmicKeyString,
  reduceArcana,
  INDIVIDUAL_KARMIC_PROGRAMS,
  JOINT_KARMIC_PROGRAMS,
  findIndividualProgram,
  findJointProgram,
  isSexualContentAllowed,
} from '@domain/index';

const ex = fixtureV11.compatibility_example;
const p1 = computePrimary(parseBirthDate(ex.birth_dates[0])); // 1990-03-15
const p2 = computePrimary(parseBirthDate(ex.birth_dates[1])); // 1988-11-08

describe('matrizes individuais do exemplo conjunto', () => {
  it('primárias conferem a fixture', () => {
    expect(p1).toEqual(ex.primary_person_1);
    expect(p2).toEqual(ex.primary_person_2);
  });
});

describe('matriz conjunta — joint-nine-recalculate-v1', () => {
  const joint = computeJointMatrix(p1, p2);

  it('as 32 posições conferem a fixture', () => {
    expect(Object.keys(joint)).toHaveLength(32);
    for (const [code, expected] of Object.entries(ex.joint_positions)) {
      expect(joint[code as keyof typeof joint], `casa conjunta ${code}`).toBe(expected);
    }
  });

  it('E conjunta = 20 (soma dos centros), não 11', () => {
    expect(joint.E).toBe(20);
    // variante errada documentada: recalcular E pelos vértices daria 11
    const wrongCenter = reduceArcana(joint.A + joint.B + joint.C + reduceArcana(joint.A + joint.B + joint.C));
    expect(wrongCenter).toBe(ex.alternative_center_not_used);
  });

  it('B conjunta pode exceder 12 (não é mês)', () => {
    expect(joint.B).toBe(14);
  });

  it('simetria: trocar as pessoas produz matriz idêntica', () => {
    expect(computeJointMatrix(p2, p1)).toEqual(joint);
  });

  it('cauda kármica conjunta 12-4-19', () => {
    expect(karmicKey(joint)).toEqual([12, 4, 19]);
    expect(karmicKeyString(karmicKey(joint))).toBe('12-4-19');
  });

  it('resultado carrega identificador do algoritmo', () => {
    expect(jointResult(p1, p2).algorithmId).toBe('joint-nine-recalculate-v1');
  });
});

describe('catálogo kármico', () => {
  it('26 códigos individuais na ordem J–S–D', () => {
    expect(INDIVIDUAL_KARMIC_PROGRAMS).toHaveLength(26);
    const codes = INDIVIDUAL_KARMIC_PROGRAMS.map((p) => p.code);
    expect(codes).toEqual(fixtureV11.individual_karmic_codes as unknown as number[][]);
  });

  it('35 códigos conjuntos: 26 individuais + 9 exclusivos', () => {
    expect(JOINT_KARMIC_PROGRAMS).toHaveLength(35);
    const extras = JOINT_KARMIC_PROGRAMS.filter((p) => !p.alsoIndividual).map((p) => p.code);
    const fixtureExtras = fixtureV11.joint_karmic_codes
      .filter((c) => !c.also_individual)
      .map((c) => c.code);
    expect(extras).toEqual(fixtureExtras as unknown as number[][]);
    expect(extras).toEqual([
      [3, 16, 13], [3, 19, 16], [6, 11, 5], [9, 6, 15], [9, 21, 12],
      [12, 4, 19], [12, 7, 22], [18, 21, 3], [21, 7, 4],
    ]);
  });

  it('lookup exato pela chave ordenada', () => {
    expect(findIndividualProgram([15, 20, 5])?.title).toBe('O rebelde');
    expect(findIndividualProgram([20, 15, 5])).toBeUndefined(); // nunca ordenar
    expect(findJointProgram([12, 4, 19])?.editorialStatus).toBe('pending_title');
    expect(findJointProgram([1, 2, 3])).toBeUndefined();
  });

  it('códigos sem correspondência não produzem programa inventado', () => {
    expect(findIndividualProgram([1, 1, 1])).toBeUndefined();
  });
});

describe('contexto relacional', () => {
  it('sexualidade não é exibida em vínculos familiares', () => {
    expect(isSexualContentAllowed('parent_child')).toBe(false);
    expect(isSexualContentAllowed('family')).toBe(false);
    expect(isSexualContentAllowed('romantic')).toBe(true);
    expect(isSexualContentAllowed('friendship')).toBe(false);
    expect(isSexualContentAllowed('professional')).toBe(false);
  });
});
