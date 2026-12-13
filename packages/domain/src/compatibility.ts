/**
 * Compatibilidade — variante aprovada `joint-nine-recalculate-v1` (adendo §6).
 *
 * Sobreposição dos nove pontos principais A–I (incluindo E) somando e
 * reduzindo posição por posição, seguida do recálculo das 23 secundárias
 * pela mesma função pura do motor natal. Não recalcular D–I a partir dos
 * vértices somados; não somar secundárias individuais diretamente.
 */
import { reduceArcana } from './arcana';
import { PRIMARY_HOUSE_CODES } from './houses';
import {
  computeSecondary,
  karmicKey,
  type KarmicKey,
  type MatrixPositions,
  type PrimaryPositions,
} from './matrix';

export const JOINT_ALGORITHM_ID = 'joint-nine-recalculate-v1';

/** Nove pontos conjuntos: joint[h] = red(p1[h] + p2[h]), h ∈ A–I. */
export function computeJointPrimary(a: PrimaryPositions, b: PrimaryPositions): PrimaryPositions {
  const joint = {} as PrimaryPositions;
  for (const h of PRIMARY_HOUSE_CODES) {
    joint[h] = reduceArcana(a[h] + b[h]);
  }
  return joint;
}

/** Matriz conjunta completa: 9 pontos somados + 23 secundárias recalculadas. */
export function computeJointMatrix(a: PrimaryPositions, b: PrimaryPositions): MatrixPositions {
  return computeSecondary(computeJointPrimary(a, b));
}

export interface JointMatrixResult {
  algorithmId: string;
  positions: MatrixPositions;
  karmicKey: KarmicKey;
}

export function jointResult(a: PrimaryPositions, b: PrimaryPositions): JointMatrixResult {
  const positions = computeJointMatrix(a, b);
  return { algorithmId: JOINT_ALGORITHM_ID, positions, karmicKey: karmicKey(positions) };
}

/**
 * Zonas interpretativas da conexão (adendo §6.4).
 * Mapeamento Gollov → Minha Matriz já consolidado; usar nomes funcionais.
 */
export const COMPATIBILITY_ZONES = [
  {
    id: 'character',
    label: 'Essência da conexão',
    gollovRef: 'E',
    houses: ['E'],
    focus: 'Caráter e dinâmica central do vínculo',
  },
  {
    id: 'portrait',
    label: 'Retrato do vínculo',
    gollovRef: 'A',
    houses: ['A'],
    focus: 'Percepção externa, comportamento em conjunto',
  },
  {
    id: 'higher_essence',
    label: 'Essência superior',
    gollovRef: 'B, R, K',
    houses: ['B', 'W', 'K'],
    focus: 'O que une, fortalece, recursos e tensões compartilhadas',
  },
  {
    id: 'karmic_tail',
    label: 'Bagagem compartilhada',
    gollovRef: 'M, T, D',
    houses: ['J', 'S', 'D'],
    focus: 'Aprendizados e padrões simbólicos compartilhados',
  },
  {
    id: 'love_channel',
    label: 'Canal relacional',
    gollovRef: null,
    houses: ['J', 'AMOR', 'R'],
    focus: 'Afeto, convivência, necessidades, conflitos e interseção material',
  },
  {
    id: 'material_channel',
    label: 'Canal material',
    gollovRef: null,
    houses: ['M', 'DINHEIRO', 'R', 'Y'],
    focus: 'Recursos, projetos, responsabilidades, geração e administração de valor',
  },
] as const;

export type RelationType =
  | 'romantic'
  | 'friendship'
  | 'parent_child'
  | 'family'
  | 'professional'
  | 'partnership'
  | 'other';

export const RELATION_TYPES: ReadonlyArray<{ id: RelationType; label: string }> = [
  { id: 'romantic', label: 'Amoroso' },
  { id: 'friendship', label: 'Amizade' },
  { id: 'parent_child', label: 'Pais e filhos' },
  { id: 'family', label: 'Familiar' },
  { id: 'professional', label: 'Profissional' },
  { id: 'partnership', label: 'Sociedade' },
  { id: 'other', label: 'Outra conexão' },
];

/**
 * Contextos em que a casa SEX não deve ser exibida (adendo §6.7):
 * relações familiares, com menores ou contextos não pertinentes.
 */
export function isSexualContentAllowed(relationType: RelationType): boolean {
  return relationType === 'romantic' || relationType === 'partnership' || relationType === 'other';
}
