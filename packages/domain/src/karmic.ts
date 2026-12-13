/**
 * Catálogo dos programas kármicos — 26 individuais + 35 conjuntos.
 * Fonte dos 26: catálogo editorial do PROJETO-MESTRE §8.
 * Os 9 adicionais conjuntos: adendo §6.5 (registro, sem títulos tradicionais
 * inventados — títulos autorais aguardam aprovação editorial).
 * Chave sempre ordenada J–S–D; nunca ordenar/inverter nem buscar aproximações.
 */
import type { KarmicKey } from './matrix';
import { arcanaById } from './arcana';

export interface KarmicProgram {
  /** Chave ordenada J–S–D */
  code: KarmicKey;
  codeString: string;
  /** Título editorial de referência (26 individuais); vazio nos 9 conjuntos novos */
  title: string;
  scope: 'individual' | 'joint';
  /** Se também existe como código individual */
  alsoIndividual: boolean;
  editorialStatus: 'reference' | 'pending_title';
}

const INDIVIDUAL_TITLES: Record<string, string> = {
  '9-12-3': 'Isolamento',
  '3-13-10': 'Valorização da vida',
  '3-22-19': 'A criança não nascida',
  '3-7-22': 'O prisioneiro',
  '6-14-8': 'O ditador',
  '6-17-11': 'Talento não realizado',
  '6-20-14': 'A vítima',
  '6-5-17': 'Orgulho',
  '6-8-20': 'Afastamento da família',
  '9-15-6': 'O libertino',
  '9-3-21': 'O supervisor opressor',
  '12-16-4': 'O soberano',
  '12-19-7': 'O guerreiro',
  '15-20-5': 'O rebelde',
  '15-5-8': 'A santa inquisição',
  '15-8-11': 'Violência',
  '18-6-6': 'Assuntos do coração',
  '18-9-9': 'Conhecimento mágico',
  '9-9-18': 'O mago secreto',
  '9-18-9': 'Aprisionamento mágico',
  '18-3-12': 'Empatia',
  '18-6-15': 'Questões sombrias',
  '21-10-7': 'O cruzado',
  '21-4-10': 'A alma oprimida',
  '21-7-13': 'O castigador',
  '21-10-16': 'O servidor do culto',
};

/** Os 9 códigos exclusivos de compatibilidade (adendo §6.5) */
const JOINT_EXTRA_CODES: ReadonlyArray<KarmicKey> = [
  [3, 16, 13],
  [3, 19, 16],
  [6, 11, 5],
  [9, 6, 15],
  [9, 21, 12],
  [12, 4, 19],
  [12, 7, 22],
  [18, 21, 3],
  [21, 7, 4],
];

function toKey(code: KarmicKey): string {
  return `${code[0]}-${code[1]}-${code[2]}`;
}

const sortKey = (a: KarmicKey, b: KarmicKey) =>
  a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

const individualCodes: KarmicKey[] = Object.keys(INDIVIDUAL_TITLES)
  .map((k): KarmicKey => {
    const [j, s, d] = k.split('-').map(Number);
    return [j, s, d];
  })
  .sort(sortKey);

export const INDIVIDUAL_KARMIC_PROGRAMS: readonly KarmicProgram[] = individualCodes.map((code) => ({
  code,
  codeString: toKey(code),
  title: INDIVIDUAL_TITLES[toKey(code)],
  scope: 'individual' as const,
  alsoIndividual: true,
  editorialStatus: 'reference' as const,
}));

const jointSet = new Map<string, KarmicKey>();
for (const c of [...individualCodes, ...JOINT_EXTRA_CODES]) jointSet.set(toKey(c), c);

export const JOINT_KARMIC_PROGRAMS: readonly KarmicProgram[] = [...jointSet.values()]
  .sort(sortKey)
  .map((code) => {
    const key = toKey(code);
    const isIndividual = key in INDIVIDUAL_TITLES;
    return {
      code,
      codeString: key,
      title: isIndividual ? INDIVIDUAL_TITLES[key] : '',
      scope: 'joint' as const,
      alsoIndividual: isIndividual,
      editorialStatus: isIndividual ? ('reference' as const) : ('pending_title' as const),
    };
  });

const individualIndex = new Map(INDIVIDUAL_KARMIC_PROGRAMS.map((p) => [p.codeString, p]));
const jointIndex = new Map(JOINT_KARMIC_PROGRAMS.map((p) => [p.codeString, p]));

export function findIndividualProgram(key: KarmicKey): KarmicProgram | undefined {
  return individualIndex.get(toKey(key));
}

export function findJointProgram(key: KarmicKey): KarmicProgram | undefined {
  return jointIndex.get(toKey(key));
}

/** Nomes dos arcanos da tríade, para apresentação */
export function karmicArcanaNames(key: KarmicKey): [string, string, string] {
  return [arcanaById(key[0]).name, arcanaById(key[1]).name, arcanaById(key[2]).name];
}
