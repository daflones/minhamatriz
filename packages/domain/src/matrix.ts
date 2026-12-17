/**
 * Motor natal — 32 posições, propósitos, chakras, roda e mesas.
 * Determinístico, puro, sem DOM/Node/LLM. PROJETO-MESTRE §3 + ADENDO v1.1.
 */
import { reduceArcana, type ArcanaId } from './arcana';
import {
  SECONDARY_DEPENDENCIES,
  type HouseCode,
  type PrimaryHouseCode,
} from './houses';

export type MatrixPositions = Record<HouseCode, ArcanaId>;
export type PrimaryPositions = Record<PrimaryHouseCode, ArcanaId>;

export interface BirthDate {
  year: number;
  month: number;
  day: number;
}

/** Versão metodológica ativa (adendo v1.1) */
export const METHODOLOGY_VERSION = 'mm-1.1';

/** Converte 'YYYY-MM-DD' ISO em BirthDate validando calendário real. */
export function parseBirthDate(iso: string): BirthDate {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error('INVALID_DATE');
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12) throw new Error('INVALID_DATE');
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    throw new Error('INVALID_DATE');
  }
  return { year, month, day };
}

/** Data de nascimento futura é proibida no produto (domínio de auditoria é outro). */
export function assertNotFuture(birth: BirthDate, reference: Date = new Date()): void {
  const d = Date.UTC(birth.year, birth.month - 1, birth.day);
  const today = Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth(), reference.getUTCDate());
  if (d > today) throw new Error('INVALID_DATE:future');
}

function sumDigits(n: number): number {
  return [...String(Math.abs(n))].reduce((s, c) => s + Number(c), 0);
}

/** Posições primárias A–I a partir da data de nascimento. */
export function computePrimary(birth: BirthDate): PrimaryPositions {
  const a = reduceArcana(birth.day);
  const b = birth.month; // mês 1–12, já no domínio
  const c = reduceArcana(sumDigits(birth.year)); // ano usa primeiro a soma explícita dos dígitos
  const d = reduceArcana(a + b + c);
  const e = reduceArcana(a + b + c + d);
  return {
    A: a,
    B: b,
    C: c,
    D: d,
    E: e,
    F: reduceArcana(a + b),
    G: reduceArcana(b + c),
    H: reduceArcana(c + d),
    I: reduceArcana(d + a),
  };
}

/**
 * Secundárias a partir dos nove pontos primários — função pura
 * compartilhada entre motor natal e motor conjunto (adendo §6.2).
 */
export function computeSecondary(primary: PrimaryPositions): MatrixPositions {
  const positions = { ...primary } as MatrixPositions;
  for (const [code, deps] of SECONDARY_DEPENDENCIES) {
    const sum = deps.reduce((s, dep) => s + positions[dep], 0);
    positions[code] = reduceArcana(sum);
  }
  return positions;
}

/** As 32 posições da matriz natal. */
export function computeMatrix(birth: BirthDate): MatrixPositions {
  return computeSecondary(computePrimary(birth));
}

/* ------------------------------ Propósitos ------------------------------ */
/* Céu = red(B+D); Terra = red(A+C); pessoal = red(Céu+Terra).
   Social: masculina = red(F+H); feminina = red(G+I); social = red(masc+fem).
   Universal = red(pessoal+social). Fases: pessoal 0–20/20–40, social 40–60,
   universal vitalício (adendo §3.1 — convenção aprovada M01). */

export interface Purposes {
  sky: ArcanaId;
  earth: ArcanaId;
  personal: ArcanaId;
  maleLine: ArcanaId;
  femaleLine: ArcanaId;
  social: ArcanaId;
  universal: ArcanaId;
}

export const PURPOSE_PHASES = {
  personal: { formation: 'infância a 20', focus: '20–40' },
  social: { focus: '40–60' },
  universal: { focus: 'toda a existência' },
} as const;

export function computePurposes(p: MatrixPositions): Purposes {
  const sky = reduceArcana(p.B + p.D);
  const earth = reduceArcana(p.A + p.C);
  const personal = reduceArcana(sky + earth);
  const maleLine = reduceArcana(p.F + p.H);
  const femaleLine = reduceArcana(p.G + p.I);
  const social = reduceArcana(maleLine + femaleLine);
  const universal = reduceArcana(personal + social);
  return { sky, earth, personal, maleLine, femaleLine, social, universal };
}

/* -------------------------------- Chakras ------------------------------- */
/* Tabela 7×3 (adendo §3.2 — correção aritmética aprovada M03).
   Emocional = red(psíquico+energético). Agregado = red(soma dos 7 valores). */

export type ChakraName =
  | 'coronario' | 'frontal' | 'laringeo' | 'cardiaco' | 'plexo' | 'sacral' | 'raiz';

export const CHAKRA_ROWS: ReadonlyArray<{
  name: ChakraName;
  label: string;
  psychic: HouseCode;
  energetic: HouseCode;
}> = [
  { name: 'coronario', label: 'Coronário', psychic: 'A', energetic: 'B' },
  { name: 'frontal', label: 'Frontal', psychic: 'U', energetic: 'W' },
  { name: 'laringeo', label: 'Laríngeo', psychic: 'L', energetic: 'K' },
  { name: 'cardiaco', label: 'Cardíaco', psychic: 'C1', energetic: 'C2' },
  { name: 'plexo', label: 'Plexo solar', psychic: 'E', energetic: 'E' },
  { name: 'sacral', label: 'Sacral', psychic: 'M', energetic: 'J' },
  { name: 'raiz', label: 'Raiz', psychic: 'C', energetic: 'D' },
];

export interface ChakraRow {
  name: ChakraName;
  label: string;
  psychic: ArcanaId;
  energetic: ArcanaId;
  emotional: ArcanaId;
}

export interface ChakraTable {
  rows: ChakraRow[];
  totals: { psychic: ArcanaId; energetic: ArcanaId; emotional: ArcanaId };
}

export function computeChakras(p: MatrixPositions): ChakraTable {
  const rows = CHAKRA_ROWS.map((row) => {
    const psychic = p[row.psychic];
    const energetic = p[row.energetic];
    return { name: row.name, label: row.label, psychic, energetic, emotional: reduceArcana(psychic + energetic) };
  });
  const col = (key: 'psychic' | 'energetic' | 'emotional') =>
    reduceArcana(rows.reduce((s, r) => s + r[key], 0));
  return { rows, totals: { psychic: col('psychic'), energetic: col('energetic'), emotional: col('emotional') } };
}

/* ------------------------------ Roda da Vida ---------------------------- */
/* Âncoras 0=A,10=F,20=B,30=G,40=C,50=H,60=D,70=I,80=A (fechamento).
   Subdivisão: m=red(a+b), l=red(a+m), r=red(m+b), p=red(a+l), q=red(l+m),
   s=red(m+r), t=red(r+b). Ordem visual [a,p,l,q,m,s,r,t,b]. §4.1 + §4 adendo. */

export const WHEEL_ANCHOR_HOUSES = ['A', 'F', 'B', 'G', 'C', 'H', 'D', 'I', 'A'] as const;

export interface WheelSegment {
  /** Década: 0–10, 10–20, … 70–80 */
  ageStart: number;
  ageEnd: number;
  /** [a,p,l,q,m,s,r,t,b] — 9 pontos */
  values: readonly [ArcanaId, ArcanaId, ArcanaId, ArcanaId, ArcanaId, ArcanaId, ArcanaId, ArcanaId, ArcanaId];
}

export function computeWheel(p: MatrixPositions): WheelSegment[] {
  const anchors = WHEEL_ANCHOR_HOUSES.map((h) => p[h]);
  const segments: WheelSegment[] = [];
  for (let i = 0; i < 8; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    const m = reduceArcana(a + b);
    const l = reduceArcana(a + m);
    const r = reduceArcana(m + b);
    const pp = reduceArcana(a + l);
    const q = reduceArcana(l + m);
    const s = reduceArcana(m + r);
    const t = reduceArcana(r + b);
    segments.push({ ageStart: i * 10, ageEnd: i * 10 + 10, values: [a, pp, l, q, m, s, r, t, b] });
  }
  return segments;
}

/* Convenção de intervalos aprovada pelo adendo §4 (marcos cobrem as lacunas):
   cada década d tem intervalos semiabertos:
   [d+0,d+1) âncora a | [d+1,d+2.5) p | [d+2.5,d+3.5) l | [d+3.5,d+4) q |
   [d+4,d+6) m | [d+6,d+7.5) s | [d+7.5,d+8.5) r | [d+8.5,d+9) t |
   [d+9,d+11) b (âncora compartilhada com a década seguinte).
   Pendente: inclusividade final, conversão civil de meios anos, 29/02, pós-80. */

export const WHEEL_INTERVAL_BOUNDS: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 2.5], [2.5, 3.5], [3.5, 4], [4, 6], [6, 7.5], [7.5, 8.5], [8.5, 9], [9, 11],
];

function formatAgeLabel(start: number, end: number): string {
  const fmt = (v: number) => (Number.isInteger(v) ? String(v) : String(v).replace('.', ','));
  return `${fmt(start)}–${fmt(end)}`;
}

export type WheelValidationStatus = 'approved_convention' | 'pending_boundaries';

export interface WheelInterval {
  /** Índice dentro da sequência visual 0..8 (p/ âncora b usa o marco da década) */
  pointIndex: number;
  label: string;
  ageStart: number;
  ageEnd: number;
  arcanaId: ArcanaId;
  isAnchor: boolean;
  validationStatus: WheelValidationStatus;
}

export interface WheelIntervalRow extends WheelInterval {
  /** Década de origem (0..7) */
  segmentIndex: number;
}

/**
 * Intervalos homologados por década com limites numéricos e label literal.
 * Os marcos (0/5/10...) cobrem as lacunas conforme convenção aprovada.
 */
export function computeWheelIntervals(p: MatrixPositions): WheelIntervalRow[] {
  const rows: WheelIntervalRow[] = [];
  const segments = computeWheel(p);
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const base = i * 10;
    for (let j = 0; j < 9; j++) {
      const [s, e] = WHEEL_INTERVAL_BOUNDS[j];
      const isAnchor = j === 0 || j === 4 || j === 8;
      rows.push({
        segmentIndex: i,
        pointIndex: j,
        // o marco (j=4) rotula o PONTO MÉDIO do intervalo (ex.: [44,46) -> "45 anos")
        label: isAnchor ? `${base + (j === 4 ? (s + e) / 2 : s)} anos` : formatAgeLabel(base + s, base + e),
        ageStart: base + s,
        ageEnd: base + e,
        arcanaId: seg.values[j],
        isAnchor,
        validationStatus: 'approved_convention',
      });
    }
  }
  return rows;
}

/** Energia do intervalo vigente para uma idade fracionária (0 ≤ age < 80). */
export function wheelEnergyAtAge(p: MatrixPositions, age: number): WheelIntervalRow | null {
  if (!Number.isFinite(age) || age < 0 || age >= 80) return null;
  const row = computeWheelIntervals(p).find((iv) => age >= iv.ageStart && age < iv.ageEnd);
  return row ?? null;
}

/* ------------------------------ 16 capítulos ---------------------------- */

export interface LifeChapter {
  /** 1–16 */
  chapterIndex: number;
  ageStart: number;
  ageEnd: number;
  /** 5 energias da mesa: [a,p,l,q,m] (ímpares) ou [m,s,r,t,b] (pares) */
  values: readonly [ArcanaId, ArcanaId, ArcanaId, ArcanaId, ArcanaId];
  /** Posições na sequência da roda de onde as cartas vieram */
  sourcePointIndexes: readonly number[];
}

export function computeLifeChapters(p: MatrixPositions): LifeChapter[] {
  const segments = computeWheel(p);
  const chapters: LifeChapter[] = [];
  for (let i = 0; i < segments.length; i++) {
    const v = segments[i].values;
    chapters.push({
      chapterIndex: i * 2 + 1,
      ageStart: i * 10,
      ageEnd: i * 10 + 5,
      values: [v[0], v[1], v[2], v[3], v[4]],
      sourcePointIndexes: [0, 1, 2, 3, 4],
    });
    chapters.push({
      chapterIndex: i * 2 + 2,
      ageStart: i * 10 + 5,
      ageEnd: i * 10 + 10,
      values: [v[4], v[5], v[6], v[7], v[8]],
      sourcePointIndexes: [4, 5, 6, 7, 8],
    });
  }
  return chapters;
}

/* ---------------------------- Chave kármica ----------------------------- */
/* Chave homologada J–S–D, de dentro para fora da linha inferior (adendo §5). */

export type KarmicKey = readonly [ArcanaId, ArcanaId, ArcanaId];

export function karmicKey(p: MatrixPositions): KarmicKey {
  return [p.J, p.S, p.D] as const;
}

export function karmicKeyString(key: KarmicKey): string {
  return `${key[0]}-${key[1]}-${key[2]}`;
}

/* --------------------------- Resultado completo -------------------------- */

export interface NatalMatrixResult {
  methodologyVersion: string;
  birthDate: BirthDate;
  positions: MatrixPositions;
  purposes: Purposes;
  chakras: ChakraTable;
  wheel: WheelSegment[];
  wheelIntervals: WheelIntervalRow[];
  chapters: LifeChapter[];
  karmicKey: KarmicKey;
}

export function computeNatalMatrix(birth: BirthDate): NatalMatrixResult {
  const positions = computeMatrix(birth);
  return {
    methodologyVersion: METHODOLOGY_VERSION,
    birthDate: birth,
    positions,
    purposes: computePurposes(positions),
    chakras: computeChakras(positions),
    wheel: computeWheel(positions),
    wheelIntervals: computeWheelIntervals(positions),
    chapters: computeLifeChapters(positions),
    karmicKey: karmicKey(positions),
  };
}

/** Helper: valida que todas as 32 posições existem e estão em 1–22. */
export function assertValidPositions(p: Partial<MatrixPositions>): asserts p is MatrixPositions {
  const expected = 32;
  const keys = Object.keys(p);
  if (keys.length !== expected) throw new Error(`INVALID_MATRIX:expected ${expected} positions, got ${keys.length}`);
  for (const [k, v] of Object.entries(p)) {
    if (v === undefined || !Number.isSafeInteger(v) || v < 1 || v > 22) {
      throw new Error(`INVALID_MATRIX:position ${k} out of domain`);
    }
  }
}
