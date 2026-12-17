import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import { GV, useGeomMotion, type GeomProps } from './shared';
import { SacredGeometry } from './SacredGeometry';

export interface CelestialBackgroundProps extends GeomProps {
  /** 'default' = halos + partículas + geometrias; 'minimal' = só halos; 'auth' = composição das telas de acesso. */
  variant?: 'default' | 'minimal' | 'auth';
}

/** Posições pseudo-aleatórias determinísticas (estáveis entre renders). */
const PARTICLES = Array.from({ length: 14 }, (_, i) => ({
  x: ((i * 73) % 97) + 1,
  y: ((i * 41) % 89) + 3,
  d: 22 + ((i * 17) % 18),
  o: 0.12 + ((i * 13) % 14) / 100,
  s: 1.4 + ((i * 7) % 3) * 0.7,
}));

/**
 * CelestialBackground — fundo atmosférico absoluto: halos suaves,
 * partículas discretas e geometrias de baixa opacidade.
 * Uso: container pai com `relative` e `overflow-hidden`.
 */
export function CelestialBackground({
  color = GV.gold, accent = GV.amethyst,
  intensity = 1, speed = 1, motion: motionPref = 'auto',
  variant = 'default', className,
}: CelestialBackgroundProps) {
  const { ref, animate, dur } = useGeomMotion(motionPref);
  const minimal = variant === 'minimal';

  return (
    <div
      ref={ref}
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      aria-hidden="true"
    >
      {/* halos atmosféricos */}
      <div
        className="absolute -left-1/3 -top-1/4 h-[70%] w-[90%] rounded-full"
        style={{ background: `radial-gradient(ellipse, ${color}14 0%, transparent 100%)`, opacity: intensity }}
      />
      <div
        className="absolute -bottom-1/3 -right-1/3 h-[80%] w-[95%] rounded-full"
        style={{ background: `radial-gradient(ellipse, ${accent}22 0%, transparent 100%)`, opacity: intensity }}
      />
      {variant === 'auth' && (
        <div
          className="absolute left-1/2 top-1/2 h-[90%] w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: `radial-gradient(ellipse, ${GV.lavender}10 0%, transparent 100%)`, opacity: intensity }}
        />
      )}

      {/* geometrias de baixa opacidade nos cantos */}
      {!minimal && (
        <>
          <SacredGeometry size={280} intensity={0.28 * intensity} speed={speed} variant="octagram" className="absolute -right-20 -top-20" />
          <SacredGeometry size={340} intensity={0.2 * intensity} speed={speed} variant="seed" className="absolute -bottom-28 -left-24" />
        </>
      )}

      {/* partículas discretas em deriva lenta */}
      {animate && PARTICLES.map((p, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${p.x}%`, top: `${p.y}%`,
            width: p.s, height: p.s,
            backgroundColor: i % 3 === 0 ? color : GV.lavender,
            opacity: p.o * intensity,
          }}
          animate={{ y: [0, -14 - (i % 5) * 4, 0], opacity: [p.o * intensity, p.o * 1.8 * intensity, p.o * intensity] }}
          transition={{ duration: dur(p.d, speed), repeat: Infinity, ease: 'easeInOut', delay: (i * 1.7) % 9 }}
        />
      ))}
    </div>
  );
}
