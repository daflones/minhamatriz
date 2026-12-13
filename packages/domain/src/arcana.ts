/**
 * Minha Matriz — catálogo dos 22 Arcanos Maiores e redução numerológica.
 * Numeração obrigatória: Justiça 8, Força 11, Louco 22 (numeração do método,
 * não a convencional Rider-Waite). PROJETO-MESTRE §3.1.
 */

export const ARCANA = [
  { id: 1, name: 'O Mago', slug: 'o-mago', essence: 'Criação e manifestação' },
  { id: 2, name: 'A Sacerdotisa', slug: 'a-sacerdotisa', essence: 'Intuição e sabedoria interior' },
  { id: 3, name: 'A Imperatriz', slug: 'a-imperatriz', essence: 'Abundância e criatividade' },
  { id: 4, name: 'O Imperador', slug: 'o-imperador', essence: 'Estrutura e liderança' },
  { id: 5, name: 'O Hierofante', slug: 'o-hierofante', aliases: ['Sumo Sacerdote', 'Papa'], essence: 'Conhecimento e valores' },
  { id: 6, name: 'Os Enamorados', slug: 'os-enamorados', essence: 'Amor e escolhas' },
  { id: 7, name: 'O Carro', slug: 'o-carro', essence: 'Direção e movimento' },
  { id: 8, name: 'A Justiça', slug: 'a-justica', essence: 'Equilíbrio e responsabilidade' },
  { id: 9, name: 'O Eremita', slug: 'o-eremita', essence: 'Autoconhecimento e sabedoria' },
  { id: 10, name: 'A Roda da Fortuna', slug: 'a-roda-da-fortuna', essence: 'Ciclos e transformação' },
  { id: 11, name: 'A Força', slug: 'a-forca', essence: 'Coragem e poder interior' },
  { id: 12, name: 'O Enforcado', slug: 'o-enforcado', essence: 'Entrega e novas perspectivas' },
  { id: 13, name: 'A Morte', slug: 'a-morte', essence: 'Encerramento e renovação' },
  { id: 14, name: 'A Temperança', slug: 'a-temperanca', essence: 'Harmonia e integração' },
  { id: 15, name: 'O Diabo', slug: 'o-diabo', essence: 'Desejo e poder material' },
  { id: 16, name: 'A Torre', slug: 'a-torre', essence: 'Ruptura e libertação' },
  { id: 17, name: 'A Estrela', slug: 'a-estrela', essence: 'Inspiração e esperança' },
  { id: 18, name: 'A Lua', slug: 'a-lua', essence: 'Inconsciente e sensibilidade' },
  { id: 19, name: 'O Sol', slug: 'o-sol', essence: 'Vitalidade e expressão' },
  { id: 20, name: 'O Julgamento', slug: 'o-julgamento', aliases: ['Juízo'], essence: 'Despertar e renascimento' },
  { id: 21, name: 'O Mundo', slug: 'o-mundo', essence: 'Realização e integração' },
  { id: 22, name: 'O Louco', slug: 'o-louco', essence: 'Liberdade e novos caminhos' },
] as const;

export type ArcanaId = number;

const ARCANA_BY_ID: Map<number, (typeof ARCANA)[number]> = new Map(
  ARCANA.map((a) => [a.id, a]),
);
const ROMAN = [
  '', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI',
  'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII',
];

export function arcanaById(id: number) {
  const arcana = ARCANA_BY_ID.get(id);
  if (!arcana) throw new Error(`INVALID_ARCANA:${id}`);
  return arcana;
}

export function arcanaRoman(id: number): string {
  if (!Number.isSafeInteger(id) || id < 1 || id > 22) throw new Error(`INVALID_ARCANA:${id}`);
  return ROMAN[id];
}

export function isArcanaId(n: number): n is ArcanaId {
  return Number.isSafeInteger(n) && n >= 1 && n <= 22;
}

/**
 * Redução: inteiro positivo > 22 é reduzido pela soma dos algarismos,
 * repetindo até 1–22. 22, 19, 11 ficam intactos.
 * Proibido módulo 22, raiz digital até 9 ou redução única sem laço.
 */
export function reduceArcana(n: number): ArcanaId {
  if (!Number.isSafeInteger(n) || n < 1) throw new Error('INVALID_POSITIVE_INTEGER');
  let v = n;
  while (v > 22) v = [...String(v)].reduce((sum, digit) => sum + Number(digit), 0);
  return v;
}
