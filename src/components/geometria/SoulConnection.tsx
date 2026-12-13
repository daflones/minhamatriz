import { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { GV, useGeomMotion, type GeomProps } from './shared';

export type SoulState = 'far' | 'approaching' | 'united';

export interface SoulConnectionProps extends GeomProps {
  /** Estado do encontro: distantes → aproximando → unidas (revela região central). */
  state?: SoulState;
}

const OFFSETS: Record<SoulState, { dx: number; union: number }> = {
  far:         { dx: 0.58, union: 0 },
  approaching: { dx: 0.24, union: 0.25 },
  united:      { dx: 0.14, union: 1 },
};

function MiniGeometry({ cx, cy, r, color, accent, intensity }: { cx: number; cy: number; r: number; color: string; accent: string; intensity: number }) {
  const sq = r * 0.9;
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={r} fill="none" stroke={color} strokeOpacity={0.6 * intensity} strokeWidth={1.1} />
      <circle r={r * 0.72} fill="none" stroke={accent} strokeOpacity={0.3 * intensity} strokeWidth={0.8} strokeDasharray="3 6" />
      <rect x={-sq / 2} y={-sq / 2} width={sq} height={sq} fill="none" stroke={color} strokeOpacity={0.35 * intensity} strokeWidth={0.8} transform="rotate(45)" />
      <circle r={2.4} fill={color} />
    </g>
  );
}

/**
 * SoulConnection — duas geometrias circulares que se aproximam,
 * se entrelaçam e revelam uma terceira região central luminosa.
 */
export function SoulConnection({
  size = 240, color = GV.gold, accent = GV.lavender,
  intensity = 1, speed = 1, motion: motionPref = 'auto',
  state = 'united', className,
}: SoulConnectionProps) {
  const { ref, animate, dur } = useGeomMotion(motionPref);
  const gid = useId();
  const s = size / 2;
  const r = s * 0.55;
  const { dx, union } = OFFSETS[state];

  return (
    <div ref={ref} className={cn('shrink-0', className)} style={{ width: size, height: size * 0.72 }} role="img" aria-label="Conexão de almas">
      <svg viewBox={`0 0 ${size} ${size * 0.72}`} className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`${gid}-u`}>
            <stop offset="0%" stopColor={color} stopOpacity={0.75 * intensity} />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* região da união (vesica piscis luminosa) */}
        <motion.ellipse
          cx={s} cy={s * 0.36} rx={s * 0.16} ry={s * 0.26}
          fill={`url(#${gid}-u)`}
          animate={{ opacity: union * intensity }}
          transition={{ duration: dur(1.2, speed), ease: 'easeOut' }}
        />
        {union > 0 && (
          <motion.circle
            cx={s} cy={s * 0.36} r={3}
            fill={GV.ivory}
            animate={{ opacity: animate ? [0.5, 1, 0.5] : union }}
            transition={{ duration: dur(3.4, speed), repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* geometria esquerda */}
        <motion.g
          initial={false}
          animate={{ x: s - s * dx }}
          transition={{ type: 'spring', stiffness: 40 / speed, damping: 14 }}
        >
          <MiniGeometry cx={0} cy={s * 0.36} r={r} color={color} accent={accent} intensity={intensity} />
        </motion.g>

        {/* geometria direita */}
        <motion.g
          initial={false}
          animate={{ x: s + s * dx }}
          transition={{ type: 'spring', stiffness: 40 / speed, damping: 14 }}
        >
          <MiniGeometry cx={0} cy={s * 0.36} r={r} color={accent} accent={color} intensity={intensity} />
        </motion.g>
      </svg>
    </div>
  );
}
