import * as React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { GV, useGeomMotion, type GeomProps } from './shared';

export interface BreathPhase {
  label: string;
  seconds: number;
  /** 'in' expande, 'hold' sustenta, 'out' contrai. */
  kind: 'in' | 'hold' | 'out';
}

export interface BreathingCircleProps extends GeomProps {
  /** Sequência de fases (default: respiração quadrada 4-4-6). */
  phases?: BreathPhase[];
  /** Mostra o rótulo da fase atual no centro. */
  showLabel?: boolean;
}

const DEFAULT_PHASES: BreathPhase[] = [
  { label: 'Inspire', seconds: 4, kind: 'in' },
  { label: 'Segure', seconds: 4, kind: 'hold' },
  { label: 'Expire', seconds: 6, kind: 'out' },
];

const SCALE: Record<BreathPhase['kind'], number> = { in: 1.32, hold: 1.32, out: 0.92 };

/**
 * BreathingCircle — círculo contemplativo que expande e contrai
 * sincronizado às instruções de respiração das práticas.
 */
export function BreathingCircle({
  size = 180, color = GV.gold, accent = GV.lavender,
  intensity = 1, speed = 1, motion: motionPref = 'auto',
  phases = DEFAULT_PHASES, showLabel = true, className,
}: BreathingCircleProps) {
  const { ref, animate, dur } = useGeomMotion(motionPref);
  const [phaseIdx, setPhaseIdx] = React.useState(0);
  const phase = phases[phaseIdx % phases.length];
  const s = size / 2;

  React.useEffect(() => {
    if (!animate) return;
    const t = setTimeout(
      () => setPhaseIdx((i) => (i + 1) % phases.length),
      dur(phase.seconds, speed) * 1000,
    );
    return () => clearTimeout(t);
  }, [animate, phaseIdx, phase.seconds, phases.length, speed, dur]);

  return (
    <div ref={ref} className={cn('relative shrink-0', className)} style={{ width: size, height: size }} role="img" aria-label={`Respiração: ${phase.label}`}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full overflow-visible" aria-hidden="true">
        {/* guia externa fixa */}
        <circle cx={s} cy={s} r={s * 0.66} fill="none" stroke={accent} strokeOpacity={0.2 * intensity} strokeWidth={0.8} strokeDasharray="2 7" />
        {/* círculo respirante */}
        <motion.circle
          cx={s} cy={s} r={s * 0.44} fill="none"
          stroke={color} strokeOpacity={0.65 * intensity} strokeWidth={1.2}
          style={{ transformOrigin: `${s}px ${s}px` }}
          animate={animate ? { scale: SCALE[phase.kind] } : { scale: 1 }}
          transition={{ duration: dur(phase.seconds, speed), ease: 'easeInOut' }}
        />
        <motion.circle
          cx={s} cy={s} r={s * 0.1} fill={color} fillOpacity={0.85 * intensity}
          style={{ transformOrigin: `${s}px ${s}px` }}
          animate={animate ? { scale: SCALE[phase.kind] * 0.9 } : { scale: 1 }}
          transition={{ duration: dur(phase.seconds, speed), ease: 'easeInOut' }}
        />
      </svg>
      {showLabel && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="t-caption text-lavender">{animate ? phase.label : 'Respire'}</span>
        </div>
      )}
    </div>
  );
}
