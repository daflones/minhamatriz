/**
 * Minha Matriz — catálogo dos 22 Arcanos Maiores e redução numerológica.
 * Numeração obrigatória: Justiça 8, Força 11, Louco 22 (numeração do método,
 * não a convencional Rider-Waite). PROJETO-MESTRE §3.1.
 */

export const ARCANA = [
  { id: 1, name: 'O Mago', slug: 'o-mago' },
  { id: 2, name: 'A Sacerdotisa', slug: 'a-sacerdotisa' },
  { id: 3, name: 'A Imperatriz', slug: 'a-imperatriz' },
  { id: 4, name: 'O Imperador', slug: 'o-imperador' },
  { id: 5, name: 'O Hierofante', slug: 'o-hierofante', aliases: ['Sumo Sacerdote', 'Papa'] },
  { id: 6, name: 'Os Enamorados', slug: 'os-enamorados' },
  { id: 7, name: 'O Carro', slug: 'o-carro' },
  { id: 8, name: 'A Justiça', slug: 'a-justica' },
  { id: 9, name: 'O Eremita', slug: 'o-eremita' },
  { id: 10, name: 'A Roda da Fortuna', slug: 'a-roda-da-fortuna' },
  { id: 11, name: 'A Força', slug: 'a-forca' },
  { id: 12, name: 'O Enforcado', slug: 'o-enforcado' },
  { id: 13, name: 'A Morte', slug: 'a-morte' },
  { id: 14, name: 'A Temperança', slug: 'a-temperanca' },
  { id: 15, name: 'O Diabo', slug: 'o-diabo' },
  { id: 16, name: 'A Torre', slug: 'a-torre' },
  { id: 17, name: 'A Estrela', slug: 'a-estrela' },
  { id: 18, name: 'A Lua', slug: 'a-lua' },
  { id: 19, name: 'O Sol', slug: 'o-sol' },
  { id: 20, name: 'O Julgamento', slug: 'o-julgamento', aliases: ['Juízo'] },
  { id: 21, name: 'O Mundo', slug: 'o-mundo' },
  { id: 22, name: 'O Louco', slug: 'o-louco' },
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
