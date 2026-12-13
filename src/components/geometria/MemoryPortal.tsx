import { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { GV, useGeomMotion, type GeomProps } from './shared';

export interface MemoryPortalProps extends GeomProps {
  /** 'arcs' = arcos concêntricos temporais; 'depth' = camadas de profundidade verticais. */
  variant?: 'arcs' | 'depth';
}

/** Arco parcial: pathLength normalizado a 1 + dasharray com a fração visível. */
function arcProps(frac: number) {
  return { pathLength: 1, strokeDasharray: `${frac} ${1 - frac}`, fill: 'none' as const };
}

/**
 * MemoryPortal — arcos concêntricos em camadas de profundidade
 * com iluminação gradual (mais externo = mais antigo/esmaecido).
 */
export function MemoryPortal({
  size = 200, color = GV.gold, accent = GV.lavender,
  intensity = 1, speed = 1, motion: motionPref = 'auto',
  variant = 'arcs', className,
}: MemoryPortalProps) {
  const { ref, animate, dur } = useGeomMotion(motionPref);
  const gid = useId();
  const s = size / 2;
  const layers = 5;

  return (
    <div ref={ref} className={cn('shrink-0', className)} style={{ width: size, height: size }} role="img" aria-label="Portal de memórias">
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`${gid}-c`}>
            <stop offset="0%" stopColor={color} stopOpacity={0.5 * intensity} />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={s} cy={s} r={s * 0.3} fill={`url(#${gid}-c)`} />

        {/* arcos concêntricos — camadas temporais girando em sentidos alternados */}
        {Array.from({ length: layers }, (_, i) => {
          const r = s * (0.36 + i * 0.13);
          // 'arcs': frações alternadas; 'depth': mais profundo = arco menor
          const frac = variant === 'depth' ? 0.8 - i * 0.07 : 0.55 + ((i * 37) % 30) / 100;
          const op = (0.45 - i * 0.07) * intensity; // iluminação gradual
          const dir = i % 2 === 0 ? 1 : -1;
          return (
            <motion.circle
              key={i} cx={s} cy={s} r={r}
              stroke={i % 2 === 0 ? color : accent}
              strokeOpacity={Math.max(0.08, op)}
              strokeWidth={1}
              strokeLinecap="round"
              {...arcProps(frac)}
              style={{ transformOrigin: `${s}px ${s}px` }}
              animate={animate ? { rotate: dir * 360 } : { rotate: i * 47 }}
              transition={{ duration: dur(70 + i * 16, speed), repeat: Infinity, ease: 'linear' }}
            />
          );
        })}

        {/* núcleo: centelha da memória */}
        <motion.circle
          cx={s} cy={s} r={s * 0.06} fill={color}
          animate={animate ? { opacity: [0.6, 1, 0.6] } : {}}
          transition={{ duration: dur(5, speed), repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    </div>
  );
}
