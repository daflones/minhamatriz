import { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { GV, useGeomMotion, type GeomProps } from './shared';

export interface ArchetypeHaloProps extends GeomProps {
  /** Número de raios decorativos (default 12). */
  rays?: number;
}

/**
 * ArchetypeHalo — auréola de iluminação e geometria decorativa
 * para ficar atrás das representações artísticas das energias.
 * Uso: dentro de um container relative, atrás do conteúdo (z-0).
 */
export function ArchetypeHalo({
  size = 260, color = GV.gold, accent = GV.lavender,
  intensity = 1, speed = 1, motion: motionPref = 'auto',
  rays = 12, className,
}: ArchetypeHaloProps) {
  const { ref, animate, dur } = useGeomMotion(motionPref);
  const gid = useId();
  const s = size / 2;
  const R = s * 0.9;

  return (
    <div ref={ref} className={cn('pointer-events-none shrink-0', className)} style={{ width: size, height: size }} role="img" aria-label="Auréola da energia">
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`${gid}-h`}>
            <stop offset="0%" stopColor={color} stopOpacity={0.4 * intensity} />
            <stop offset="55%" stopColor={color} stopOpacity={0.12 * intensity} />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={s} cy={s} r={R} fill={`url(#${gid}-h)`} />

        {/* raios finos */}
        <motion.g
          style={{ transformOrigin: `${s}px ${s}px` }}
          animate={animate ? { rotate: 360 } : {}}
          transition={{ duration: dur(160, speed), repeat: Infinity, ease: 'linear' }}
        >
          {Array.from({ length: rays }, (_, i) => {
            const a = (i * 2 * Math.PI) / rays;
            return (
              <line
                key={i}
                x1={s + Math.cos(a) * R * 0.62}
                y1={s + Math.sin(a) * R * 0.62}
                x2={s + Math.cos(a) * R * 0.86}
                y2={s + Math.sin(a) * R * 0.86}
                stroke={i % 2 === 0 ? color : accent}
                strokeOpacity={0.28 * intensity}
                strokeWidth={0.7}
              />
            );
          })}
        </motion.g>

        <circle cx={s} cy={s} r={R * 0.62} fill="none" stroke={color} strokeOpacity={0.3 * intensity} strokeWidth={0.8} />
        <circle cx={s} cy={s} r={R * 0.72} fill="none" stroke={accent} strokeOpacity={0.2 * intensity} strokeWidth={0.7} strokeDasharray="2 8" />
      </svg>
    </div>
  );
}
