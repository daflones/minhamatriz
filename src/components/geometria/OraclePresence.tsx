import { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { GV, useGeomMotion, type GeomProps } from './shared';

export type OracleState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface OraclePresenceProps extends GeomProps {
  state?: OracleState;
}

const STATE_STYLE: Record<OracleState, { pulse: number; ring: number; label: string }> = {
  idle:      { pulse: 5.2, ring: 0,  label: 'em contemplação' },
  listening: { pulse: 3.0, ring: 30, label: 'ouvindo' },
  thinking:  { pulse: 1.6, ring: 70, label: 'consultando as fontes' },
  speaking:  { pulse: 4.2, ring: 55, label: 'respondendo' },
};

/**
 * OraclePresence — esfera luminosa com centelha central.
 * Estados reais do Oráculo: idle, listening, thinking, speaking.
 */
export function OraclePresence({
  size = 180, color = GV.gold, accent = GV.lavender,
  intensity = 1, speed = 1, motion: motionPref = 'auto',
  state = 'idle', className,
}: OraclePresenceProps) {
  const { ref, animate, dur } = useGeomMotion(motionPref);
  const gid = useId();
  const s = size / 2;
  const st = STATE_STYLE[state];
  const active = animate && state !== 'idle';

  return (
    <div ref={ref} className={cn('relative shrink-0', className)} style={{ width: size, height: size }} role="img" aria-label={`Oráculo ${st.label}`}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`${gid}-halo`}>
            <stop offset="0%" stopColor={color} stopOpacity={0.55 * intensity} />
            <stop offset="45%" stopColor={color} stopOpacity={0.18 * intensity} />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* halo pulsante conforme o estado */}
        <motion.circle
          cx={s} cy={s} r={s * 0.78} fill={`url(#${gid}-halo)`}
          animate={animate ? { scale: [1, 1.08, 1], opacity: [0.85, 1, 0.85] } : {}}
          style={{ transformOrigin: `${s}px ${s}px` }}
          transition={{ duration: dur(st.pulse, speed), repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* anel de atividade — gira conforme o estado */}
        {st.ring > 0 && (
          <motion.g
            style={{ transformOrigin: `${s}px ${s}px` }}
            animate={active ? { rotate: 360 } : {}}
            transition={{ duration: dur(100 - st.ring, speed), repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx={s} cy={s} r={s * 0.62} fill="none"
              stroke={color} strokeOpacity={0.35 * intensity} strokeWidth={1}
              strokeDasharray="2 9" strokeLinecap="round"
            />
          </motion.g>
        )}

        {/* esfera */}
        <circle cx={s} cy={s} r={s * 0.5} fill="none" stroke={accent} strokeOpacity={0.4 * intensity} strokeWidth={1} />
        <circle cx={s} cy={s} r={s * 0.34} fill="none" stroke={color} strokeOpacity={0.3 * intensity} strokeWidth={0.8} />

        {/* centelha */}
        <motion.circle
          cx={s} cy={s} r={s * 0.1} fill={color}
          animate={animate ? { r: [s * 0.08, s * 0.13, s * 0.08] } : {}}
          transition={{ duration: dur(st.pulse * 0.8, speed), repeat: Infinity, ease: 'easeInOut' }}
        />
        <circle cx={s} cy={s} r={s * 0.035} fill={GV.ivory} />

        {/* ondas ao responder */}
        {state === 'speaking' && animate && [0, 1].map((i) => (
          <motion.circle
            key={i} cx={s} cy={s} fill="none" stroke={color} strokeWidth={0.8}
            initial={{ r: s * 0.5, opacity: 0.5 }}
            animate={{ r: s * 0.95, opacity: 0 }}
            transition={{ duration: dur(3, speed), repeat: Infinity, delay: i * 1.5, ease: 'easeOut' }}
          />
        ))}
      </svg>
    </div>
  );
}
