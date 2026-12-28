import { memo, useMemo, useState } from 'react';
import { motion, useReducedMotion, type Transition, type Variants } from 'motion/react';
import {
  HOUSE_DEFINITIONS,
  type HouseCode,
  type MatrixPositions,
  type WheelIntervalRow,
} from '@domain/index';
import { arcanaRoman, arcanaById } from '@domain/arcana';
import { cn } from '@/lib/utils';

/**
 * Diagrama da Matriz do Destino — geometria fiel à p. 40 do PDF fonte.
 * Losango A–B–C–D nos pontos cardeais, quadrado F–G–H–I nos cantos,
 * eixo horizontal A–C, eixo vertical B–D, diagonais E→cantos, canal
 * amor/dinheiro no quadrante inferior direito e roda externa 0–80 anos.
 *
 * Acessibilidade: cada casa é focável/acionável por teclado; a lista
 * alternativa (MatrixHouseList) oferece o mesmo conteúdo em texto.
 */

const SIZE = 800;
const C = SIZE / 2;
const R_NODE = 300; // raio da estrela interna
const R_WHEEL = 356; // raio do anel de idades
const R_ANCHOR = 414; // raio dos marcos (0,10,...,80 anos)

interface Point {
  x: number;
  y: number;
}

function pt(x: number, y: number): Point {
  return { x: C + x * R_NODE, y: C + y * R_NODE };
}

/** Ponto no anel de idades: k vai de 0 (esquerda, A) a 8 no sentido horário. */
function wheelPoint(k: number, radius = R_WHEEL): Point {
  const angle = (Math.PI / 180) * (180 - 45 * k);
  return { x: C + radius * Math.cos(angle), y: C - radius * Math.sin(angle) };
}

const TIER_RADIUS: Record<string, number> = {
  center: 34,
  vertex: 30,
  corner: 27,
  axis: 21,
  inner: 19,
  channel: 17,
};

const TIER_FONT: Record<string, number> = {
  center: 30,
  vertex: 26,
  corner: 22,
  axis: 17,
  inner: 16,
  channel: 14,
};

/** Segmentos de linha do octagrama (geométricos, por casas) */
const LINES: ReadonlyArray<readonly [HouseCode, HouseCode]> = [
  // Losango A–B–C–D
  ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'],
  // Quadrado F–G–H–I
  ['F', 'G'], ['G', 'H'], ['H', 'I'], ['I', 'F'],
  // Eixos e diagonais passando pelo centro
  ['A', 'C'], ['B', 'D'], ['F', 'H'], ['G', 'I'],
];

/** Canal J–AMOR–R–DINHEIRO–M (curva) */
const CHANNEL_PATH = ['J', 'AMOR', 'R', 'DINHEIRO', 'M'] as const;

export interface MatrixDiagramProps {
  positions: MatrixPositions;
  wheelIntervals?: WheelIntervalRow[];
  selectedHouse?: HouseCode | null;
  onSelectHouse?: (code: HouseCode) => void;
  showWheel?: boolean;
  /** Animação de formação progressiva (MatrixReveal). */
  reveal?: boolean;
  highlightHouses?: readonly HouseCode[];
  /** Rótulo alternativo por casa (ex.: nomenclatura da matriz conjunta). */
  labelFor?: (code: HouseCode) => string;
  className?: string;
  id?: string;
}

export const MatrixDiagram = memo(function MatrixDiagram({
  positions,
  wheelIntervals = [],
  selectedHouse,
  onSelectHouse,
  showWheel = true,
  reveal = false,
  highlightHouses,
  labelFor,
  className,
  id = 'matrix-diagram',
}: MatrixDiagramProps) {
  const [focused, setFocused] = useState<HouseCode | null>(null);
  const reduced = useReducedMotion();
  const anim = reveal && !reduced;
  /**
   * Com reveal: anima ao entrar na viewport (uma vez); sem: render final direto.
   * O whileInView fica no <svg> raiz — IntersectionObserver não dispara para
   * elementos internos de SVG (g/line/path) no Safari/iOS, o que deixaria a
   * matriz travada no estado inicial (invisível) em iPhones.
   */
  const rv = (from: Record<string, number>, to: Record<string, number>, transition: Transition): { variants: Variants } => ({
    variants: { hidden: from, visible: { ...to, transition } },
  });
  const coords = useMemo(
    () => new Map(HOUSE_DEFINITIONS.map((h) => [h.code, pt(h.x, h.y)])),
    [],
  );

  const channelD = useMemo(() => {
    const pts = CHANNEL_PATH.map((code) => coords.get(code)!);
    return `M ${pts[0].x} ${pts[0].y} ` + pts.slice(1).map((p) => `L ${p.x} ${p.y}`).join(' ');
  }, [coords]);

  const highlight = new Set(highlightHouses ?? []);

  /** Aro externo como octógono (arestas retas entre âncoras, como a roda clássica). */
  const octagonD = useMemo(
    () =>
      Array.from({ length: 8 }, (_, k) => wheelPoint(k))
        .map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
        .join(' ') + ' Z',
    [],
  );

  /** Ponto sobre a aresta do octógono: seg 0..8, t 0..1 entre as âncoras. */
  const edgePoint = (seg: number, t: number): Point => {
    const a = wheelPoint(seg);
    const b = wheelPoint(seg + 1);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };

  /** Deslocamento radial a partir de um ponto (para fora/para dentro). */
  const radialOffset = (p: Point, d: number): Point => {
    const len = Math.hypot(p.x - C, p.y - C) || 1;
    return { x: p.x + ((p.x - C) / len) * d, y: p.y + ((p.y - C) / len) * d };
  };

  return (
    <motion.svg
      viewBox={`-48 -48 ${SIZE + 96} ${SIZE + 96}`}
      role="group"
      aria-label="Diagrama da Matriz do Destino com 32 posições"
      className={cn('h-auto w-full select-none', className)}
      {...(anim
        ? { initial: 'hidden', whileInView: 'visible', viewport: { once: true, amount: 0.1 } }
        : { initial: false as const })}
    >
      <defs>
        <radialGradient id={`${id}-center`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#BCA174" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#BCA174" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Halo central decorativo */}
      <circle cx={C} cy={C} r={R_NODE * 0.62} fill={`url(#${id}-center)`} />

      {/* Roda externa: círculo + marcas de intervalos */}
      {showWheel && (
        <motion.g
          aria-hidden="true"
          {...rv({ opacity: 0 }, { opacity: 1 }, { duration: 0.9, delay: 1.1 })}
        >
          <path d={octagonD} fill="none" stroke="#A593B5" strokeOpacity="0.35" strokeWidth="1" />
          {Array.from({ length: 8 }, (_, i) => i).flatMap((seg) => {
            const marks = [];
            const aP = wheelPoint(seg);
            const bP = wheelPoint(seg + 1);
            const tLen = Math.hypot(bP.x - aP.x, bP.y - aP.y) || 1;
            const tux = (bP.x - aP.x) / tLen;
            const tuy = (bP.y - aP.y) / tLen;
            for (let j = 0; j < 9; j++) {
              // Marcos uniformes bem recuados das âncoras (20%–80% da aresta), como a referência
              const tMid = j === 0 ? 0 : j === 8 ? 1 : 0.2 + (j - 1) * 0.1;
              const p = edgePoint(seg, tMid);
              const isAnchor = j === 0;
              const isMarco = j === 4;
              const iv = wheelIntervals.find((w) => w.segmentIndex === seg && w.pointIndex === j);
              if (j === 8) continue; // âncora compartilhada: desenhada como j=0 do segmento seguinte
              const gap = p; // rótulo logo dentro da aresta, alinhado ao seu marco
              let inx = tuy;
              let iny = -tux;
              if (inx * (C - gap.x) + iny * (C - gap.y) < 0) { inx = -inx; iny = -iny; }
              if (isAnchor) {
                marks.push(
                  <g key={`${seg}-${j}`}>
                    <circle cx={p.x} cy={p.y} r="19" fill="#221B2E" stroke="#BCA174" strokeOpacity="0.85" strokeWidth="1.8" />
                    {iv && (
                      <text
                        x={p.x}
                        y={p.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={16}
                        fontFamily="Satoshi, sans-serif"
                        fontWeight={700}
                        fill="#F2EBDD"
                      >
                        {iv.arcanaId}
                      </text>
                    )}
                  </g>,
                );
                continue;
              }
              marks.push(
                <g key={`${seg}-${j}`}>
                  {isMarco ? (
                    <circle cx={p.x} cy={p.y} r="4" fill="#191521" stroke="#BCA174" strokeWidth="1.4" />
                  ) : (
                    <circle cx={p.x} cy={p.y} r="2.6" fill="#A593B5" />
                  )}
                  {iv && (
                    <>
                      {/* energia do ponto — fora da aresta, colada no ponto */}
                      <text
                        x={radialOffset(p, 16).x}
                        y={radialOffset(p, 16).y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize={isMarco ? 13 : 12}
                        fontFamily="Satoshi, sans-serif"
                        fontWeight={700}
                        fill={isMarco ? '#BCA174' : '#F2EBDD'}
                      >
                        {iv.arcanaId}
                      </text>
                      {/* intervalo de anos — no vão entre pontos, perpendicular dentro da aresta */}
                      <text
                        x={gap.x + inx * 17}
                        y={gap.y + iny * 17}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize={6.5}
                        fontFamily="Satoshi, sans-serif"
                        fontWeight={isMarco ? 700 : 400}
                        fill={isMarco ? '#BCA174' : '#A593B5'}
                      >
                        {iv.label}
                      </text>
                    </>
                  )}
                </g>,
              );
            }
            return marks;
          })}
          {/* Rótulos das âncoras — 0 e 80 dividem o mesmo ponto (roda fechada) */}
          {Array.from({ length: 8 }, (_, k) => {
            const p = wheelPoint(k, R_ANCHOR);
            return (
              <text
                key={k}
                x={p.x}
                y={p.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="12.5"
                fontFamily="Satoshi, sans-serif"
                fontWeight={700}
                fill="#F2EBDD"
              >
                {k === 0 ? '0–80 anos' : `${k * 10} anos`}
              </text>
            );
          })}
        </motion.g>
      )}

      {/* Linhas estruturais */}
      <g stroke="#A593B5" strokeOpacity="0.45" strokeWidth="1.2">
        {LINES.map(([a, b], i) => {
          const pa = coords.get(a)!;
          const pb = coords.get(b)!;
          return (
            <motion.line
              key={`${a}-${b}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y}
              {...rv({ pathLength: 0 }, { pathLength: 1 }, { duration: 0.55, delay: 0.15 + i * 0.06, ease: 'easeOut' })}
            />
          );
        })}
      </g>

      {/* Canal amor/dinheiro */}
      <motion.path
        d={channelD} fill="none" stroke="#BCA174" strokeOpacity="0.55" strokeWidth="1.4" aria-hidden="true"
        {...rv({ pathLength: 0 }, { pathLength: 1 }, { duration: 0.7, delay: 0.75, ease: 'easeOut' })}
      />

      {/* Nós das 32 casas */}
      {HOUSE_DEFINITIONS.map((house, hi) => {
        const p = coords.get(house.code)!;
        const value = positions[house.code];
        const r = TIER_RADIUS[house.tier];
        const active = selectedHouse === house.code || focused === house.code;
        const highlighted = highlight.has(house.code);
        const isCenter = house.code === 'E';
        const isVertex = house.tier === 'vertex';

        const fill = isCenter ? '#BCA174' : active ? '#BCA174' : isVertex || house.tier === 'corner' ? '#49354F' : '#221B2E';
        const stroke = active || highlighted ? '#BCA174' : isCenter ? '#BCA174' : '#A593B5';
        const textFill = isCenter || active ? '#191521' : '#F2EBDD';

        return (
          <g
            key={house.code}
            transform={`translate(${p.x} ${p.y})`}
            role="button"
            tabIndex={0}
            aria-label={`Casa ${labelFor?.(house.code) ?? house.label}: energia ${arcanaRoman(value)}, ${arcanaById(value).name}`}
            aria-pressed={selectedHouse === house.code}
            onClick={() => onSelectHouse?.(house.code)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectHouse?.(house.code);
              }
            }}
            onFocus={() => setFocused(house.code)}
            onBlur={() => setFocused(null)}
            style={{ cursor: onSelectHouse ? 'pointer' : 'default', outline: 'none' }}
          >
            <motion.g
              {...rv({ opacity: 0, y: 6 }, { opacity: 1, y: 0 }, { duration: 0.45, delay: 0.5 + hi * 0.045, ease: 'easeOut' })}
            >
              {active && <circle r={r + 7} fill="none" stroke="#BCA174" strokeWidth="2" strokeDasharray="4 5" />}
              <circle
                r={r}
                fill={fill}
                stroke={stroke}
                strokeOpacity={active || highlighted ? 1 : 0.65}
                strokeWidth={isCenter || isVertex ? 2.2 : 1.4}
              />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={TIER_FONT[house.tier]}
                fontFamily="Satoshi, sans-serif"
                fontWeight={700}
                fill={textFill}
              >
                {value}
              </text>
              {/* Rótulo da casa (fora do nó, só em nós principais) */}
              {(house.code === 'AMOR' || house.code === 'DINHEIRO') && (
                <text
                  x={house.code === 'AMOR' ? -r - 20 : -r - 16}
                  y={house.code === 'AMOR' ? -6 : -14}
                  fontSize={house.code === 'AMOR' ? 15 : 14}
                  fontFamily="Satoshi, sans-serif"
                  fontWeight={700}
                  fill="#BCA174"
                  fillOpacity={0.9}
                >
                  {house.code === 'AMOR' ? '♥' : '$'}
                </text>
              )}
            </motion.g>
          </g>
        );
      })}
    </motion.svg>
  );
});

/** Códigos longos não cabem na coluna da lista — exibição abreviada. */
const SHORT_CODE: Partial<Record<HouseCode, string>> = { DINHEIRO: 'DIN' };

/** Alternativa acessível em lista: mesma informação do diagrama em texto. */
export function MatrixHouseList({
  positions,
  onSelectHouse,
  selectedHouse,
  codes,
  labelFor,
}: {
  positions: MatrixPositions;
  selectedHouse?: HouseCode | null;
  onSelectHouse?: (code: HouseCode) => void;
  /** Subconjunto de casas a exibir (padrão: todas as 32). */
  codes?: readonly HouseCode[];
  /** Rótulo alternativo por casa (ex.: nomenclatura da matriz conjunta). */
  labelFor?: (code: HouseCode) => string;
}) {
  const houses = codes
    ? HOUSE_DEFINITIONS.filter((h) => codes.includes(h.code))
    : HOUSE_DEFINITIONS;
  return (
    <ul className="divide-y divide-line" aria-label="Lista das posições da matriz">
      {houses.map((house) => {
        const value = positions[house.code];
        const arcana = arcanaById(value);
        const active = selectedHouse === house.code;
        return (
          <li key={house.code}>
            <button
              type="button"
              onClick={() => onSelectHouse?.(house.code)}
              aria-pressed={active}
              className={cn(
                'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors',
                'hover:bg-plum/50 focus-visible:bg-plum/50',
                active && 'bg-plum',
              )}
            >
              <span className="t-caption w-8 shrink-0 font-medium text-lavender">{SHORT_CODE[house.code] ?? house.code}</span>
              <span className="t-matrix-number flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-strong text-[0.95rem] text-ivory">
                {value}
              </span>
              <span className="min-w-0 flex-1">
                <span className="t-ui block truncate text-ivory">
                  {arcanaRoman(value)} — {arcana.name}
                </span>
                <span className="t-caption block truncate text-lavender">{labelFor?.(house.code) ?? house.label}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
