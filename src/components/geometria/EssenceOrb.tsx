import { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { GV, useGeomMotion, type GeomProps } from './shared';

export interface EssenceOrbProps extends GeomProps {
  /** 'full' = órbitas + halo; 'mini' = centelha + anel (menu/cards); 'portal' = halo maior. */
  variant?: 'full' | 'mini' | 'portal';
}

/**
 * EssenceOrb — centelha dourada central, círculos concêntricos e
 * elipses orbitais cruzadas com pontos em movimento. Símbolo da essência.
 */
export function EssenceOrb({
  size = 200, color = GV.gold, accent = GV.lavender,
  intensity = 1, speed = 1, motion: motionPref = 'auto',
  variant = 'full', className,
}: EssenceOrbProps) {
  const { ref, animate, dur } = useGeomMotion(motionPref);
  const gid = useId();
  const s = size / 2;
  const orbits = variant === 'mini' ? [] : [0, 60, 120];
  const halo = variant === 'portal' ? 0.95 : 0.8;

  return (
    <div ref={ref} className={cn('shrink-0', className)} style={{ width: size, height: size }} role="img" aria-label="Essência">
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`${gid}-g`}>
            <stop offset="0%" stopColor={color} stopOpacity={0.5 * intensity} />
            <stop offset="55%" stopColor={color} stopOpacity={0.14 * intensity} />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={s} cy={s} r={s * halo} fill={`url(#${gid}-g)`} />

        {[0.34, 0.5, 0.68].map((r, i) => (
          <circle
            key={r} cx={s} cy={s} r={s * r} fill="none"
            stroke={accent} strokeOpacity={0.2 * intensity} strokeWidth={1}
            strokeDasharray={i === 1 ? '3 7' : undefined}
          />
        ))}

        {orbits.map((deg, i) => (
          <motion.g
            key={deg}
            style={{ transformOrigin: `${s}px ${s}px` }}
            initial={{ rotate: deg }}
            animate={animate ? { rotate: deg + 360 } : { rotate: deg }}
            transition={{ duration: dur(52 + i * 11, speed), repeat: Infinity, ease: 'linear' }}
          >
            <ellipse
              cx={s} cy={s} rx={s * 0.8} ry={s * 0.22} fill="none"
              stroke={color} strokeOpacity={0.32 * intensity} strokeWidth={0.8}
            />
            <circle cx={s + s * 0.8} cy={s} r={2.4} fill={color} fillOpacity={0.9 * intensity} />
            <circle cx={s - s * 0.8} cy={s} r={1.5} fill={accent} fillOpacity={0.7 * intensity} />
          </motion.g>
        ))}

        <motion.circle
          cx={s} cy={s} r={s * 0.09} fill={color}
          animate={animate ? { r: [s * 0.075, s * 0.115, s * 0.075], opacity: [0.8, 1, 0.8] } : {}}
          transition={{ duration: dur(4.6, speed), repeat: Infinity, ease: 'easeInOut' }}
        />
        <circle cx={s} cy={s} r={s * 0.032} fill={GV.ivory} />
      </svg>
    </div>
  );
}
