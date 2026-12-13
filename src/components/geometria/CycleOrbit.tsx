import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { GV, useGeomMotion, type GeomProps } from './shared';

export interface CycleOrbitProps extends GeomProps {
  /** Número de marcadores orbitais (default 4). */
  markers?: number;
}

/**
 * CycleOrbit — círculos concêntricos com marcadores orbitais em
 * movimento cíclico contínuo. Decorativo: não representa dados da roda.
 */
export function CycleOrbit({
  size = 160, color = GV.gold, accent = GV.lavender,
  intensity = 1, speed = 1, motion: motionPref = 'auto',
  markers = 4, className,
}: CycleOrbitProps) {
  const { ref, animate, dur } = useGeomMotion(motionPref);
  const s = size / 2;
  const rings = [0.4, 0.62, 0.84];

  return (
    <div ref={ref} className={cn('shrink-0', className)} style={{ width: size, height: size }} role="img" aria-label="Órbita de ciclos">
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full overflow-visible" aria-hidden="true">
        {rings.map((r, i) => (
          <circle
            key={r} cx={s} cy={s} r={s * r} fill="none"
            stroke={i === 1 ? color : accent}
            strokeOpacity={(0.28 - i * 0.05) * intensity}
            strokeWidth={0.9}
            strokeDasharray={i === 0 ? '1 6' : undefined}
          />
        ))}
        {/* marcadores orbitando em velocidades e sentidos distintos */}
        {Array.from({ length: markers }, (_, i) => {
          const ring = rings[i % rings.length];
          const dir = i % 2 === 0 ? 1 : -1;
          return (
            <motion.g
              key={i}
              style={{ transformOrigin: `${s}px ${s}px` }}
              initial={{ rotate: (i * 360) / markers }}
              animate={animate ? { rotate: (i * 360) / markers + dir * 360 } : {}}
              transition={{ duration: dur(28 + i * 9, speed), repeat: Infinity, ease: 'linear' }}
            >
              <circle
                cx={s + s * ring} cy={s}
                r={i === 0 ? 3 : 2.1}
                fill={i % 2 === 0 ? color : accent}
                fillOpacity={0.85 * intensity}
              />
            </motion.g>
          );
        })}
        <circle cx={s} cy={s} r={2.2} fill={color} />
      </svg>
    </div>
  );
}
