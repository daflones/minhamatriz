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

/** Versão de cabeçalho: duas geometrias com órbitas independentes, sem duplicar o mapa. */
export function SoulConnectionHero({ className }: { className?: string }) {
  const { ref, animate } = useGeomMotion('auto');
  const id = useId();
  return (
    <div ref={ref} className={cn('mm-connection-emblem', className)} aria-hidden="true">
      <svg viewBox="0 0 320 240" className="h-full w-full" fill="none" focusable="false">
        <defs>
          <radialGradient id={id + '-halo'}>
            <stop stopColor={GV.gold} stopOpacity=".36" />
            <stop offset=".4" stopColor={GV.lavender} stopOpacity=".12" />
            <stop offset="1" stopColor={GV.amethyst} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="160" cy="120" r="110" fill={`url(#${id}-halo)`} />
        <motion.g initial={false} animate={{ x: animate ? [-4, 4, -4] : 0 }} transition={animate ? { duration: 7, repeat: Infinity, ease: 'easeInOut' } : {duration: 0}}>
          <g transform="translate(130 120)">
            <circle r="78" stroke={GV.gold} strokeOpacity=".77" strokeWidth="1.2" />
            <motion.g initial={false} animate={{ rotate: animate ? 360 : 0 }} transition={animate ? { duration: 21, repeat: Infinity, ease: 'linear' } : {duration:0}} style={{ transformOrigin:'0px 0px', transformBox:'view-box' }}>
              <circle r="65" stroke={GV.gold} strokeOpacity=".4" strokeDasharray="1 6" />
              <rect x="-39" y="-39" width="78" height="78" transform="rotate(45)" stroke={GV.gold} strokeOpacity=".7" />
              <circle cx="0" cy="-78" r="2.4" fill={GV.gold} />
            </motion.g>
            <circle r="3.5" fill={GV.gold} />
          </g>
        </motion.g>
        <motion.g initial={false} animate={{ x: animate ? [4, -4, 4] : 0 }} transition={animate ? { duration: 7, repeat: Infinity, ease: 'easeInOut' } : {duration:0}}>
          <g transform="translate(190 120)">
            <circle r="78" stroke={GV.lavender} strokeOpacity=".82" strokeWidth="1.2" />
            <motion.g initial={false} animate={{ rotate: animate ? -360 : 0 }} transition={animate ? { duration: 27, repeat: Infinity, ease:'linear' } : {duration:0}} style={{ transformOrigin:'0px 0px', transformBox:'view-box' }}>
              <circle r="65" stroke={GV.lavender} strokeOpacity=".4" strokeDasharray="1 6" />
              <rect x="-39" y="-39" width="78" height="78" transform="rotate(45)" stroke={GV.lavender} strokeOpacity=".7" />
              <circle cx="0" cy="78" r="2.4" fill={GV.lavender} />
            </motion.g>
            <circle r="3.5" fill={GV.lavender} />
          </g>
        </motion.g>
        <motion.ellipse cx="160" cy="120" rx="27" ry="66" fill={`url(#${id}-halo)`} initial={false} animate={{ opacity: animate ? [.45, 1, .45] : .8 }} transition={animate ? { duration: 5, repeat: Infinity, ease:'easeInOut' } : {duration:0}} />
        <motion.path d="M160 103 Q162 118 177 120 Q162 122 160 137 Q158 122 143 120 Q158 118 160 103Z" fill={GV.ivory} initial={false} animate={{ opacity: animate ? [.55, 1, .55] : 1 }} transition={animate ? { duration:5, repeat:Infinity, ease:'easeInOut' } : {duration:0}} />
      </svg>
    </div>
  );
}
