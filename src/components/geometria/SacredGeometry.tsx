import { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { GV, useGeomMotion, type GeomProps } from './shared';

export interface SacredGeometryProps extends GeomProps {
  /** 'compass' = círculo+quadrado+losango; 'octagram' = estrela de 8 pontas; 'seed' = semente da vida. */
  variant?: 'compass' | 'octagram' | 'seed';
}

/**
 * SacredGeometry — geometria simbólica de linhas finas:
 * círculos, quadrados e losangos entrelaçados.
 */
export function SacredGeometry({
  size = 160, color = GV.gold, accent = GV.lavender,
  intensity = 1, speed = 1, motion: motionPref = 'auto',
  variant = 'compass', className,
}: SacredGeometryProps) {
  const { ref, animate, dur } = useGeomMotion(motionPref);
  const gid = useId();
  const s = size / 2;
  const R = s * 0.82;
  const sq = R * 0.72;

  const inner = variant === 'seed'
    ? (
        <g stroke={accent} strokeOpacity={0.35 * intensity} fill="none" strokeWidth={0.9}>
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const a = (deg * Math.PI) / 180;
            return <circle key={deg} cx={s + Math.cos(a) * R * 0.45} cy={s + Math.sin(a) * R * 0.45} r={R * 0.45} />;
          })}
          <circle cx={s} cy={s} r={R * 0.45} />
        </g>
      )
    : (
        <g stroke={color} strokeOpacity={0.4 * intensity} fill="none" strokeWidth={0.9}>
          {variant === 'octagram' ? (
            <>
              <rect x={s - sq / 2} y={s - sq / 2} width={sq} height={sq} />
              <rect x={s - sq / 2} y={s - sq / 2} width={sq} height={sq} transform={`rotate(45 ${s} ${s})`} />
            </>
          ) : (
            <>
              <rect x={s - sq / 2} y={s - sq / 2} width={sq} height={sq} />
              <rect x={s - sq / 2} y={s - sq / 2} width={sq} height={sq} transform={`rotate(45 ${s} ${s})`} stroke={accent} strokeOpacity={0.3 * intensity} />
              <circle cx={s} cy={s} r={R * 0.42} />
            </>
          )}
        </g>
      );

  return (
    <div ref={ref} className={cn('shrink-0', className)} style={{ width: size, height: size }} role="img" aria-label="Geometria sagrada">
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`${gid}-g`}>
            <stop offset="0%" stopColor={color} stopOpacity={0.16 * intensity} />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={s} cy={s} r={s * 0.9} fill={`url(#${gid}-g)`} />
        <motion.g
          style={{ transformOrigin: `${s}px ${s}px` }}
          animate={animate ? { rotate: 360 } : {}}
          transition={{ duration: dur(140, speed), repeat: Infinity, ease: 'linear' }}
        >
          <circle cx={s} cy={s} r={R} fill="none" stroke={accent} strokeOpacity={0.35 * intensity} strokeWidth={0.9} />
          {inner}
          {/* marcas cardeais */}
          {[0, 90, 180, 270].map((deg) => {
            const a = (deg * Math.PI) / 180;
            const x1 = s + Math.cos(a) * (R + 4);
            const y1 = s + Math.sin(a) * (R + 4);
            const x2 = s + Math.cos(a) * (R + 10);
            const y2 = s + Math.sin(a) * (R + 10);
            return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeOpacity={0.5 * intensity} strokeWidth={1} />;
          })}
        </motion.g>
        <circle cx={s} cy={s} r={2} fill={color} />
      </svg>
    </div>
  );
}
