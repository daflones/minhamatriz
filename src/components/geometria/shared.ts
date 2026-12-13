import { useRef } from 'react';
import { useInView, useReducedMotion } from 'motion/react';

/** Paleta oficial Geometria Viva. */
export const GV = {
  gold: '#BCA174',
  amethyst: '#49354F',
  ivory: '#F2EBDD',
  lavender: '#A593B5',
  obsidian: '#191521',
} as const;

/** Props comuns a todos os componentes do sistema. */
export interface GeomProps {
  /** Largura/altura em px do viewBox quadrado. */
  size?: number;
  /** Cor principal (default dourado). */
  color?: string;
  /** Cor secundária (default lavanda). */
  accent?: string;
  /** 0–1: opacidade/brilho global. */
  intensity?: number;
  /** Multiplicador de velocidade (1 = padrão). */
  speed?: number;
  /** 'auto' respeita prefers-reduced-motion e suspende fora da viewport; 'off' congela. */
  motion?: 'auto' | 'off';
  className?: string;
}

/**
 * Estado de animação compartilhado: retorna ref a anexar ao wrapper
 * e `animate` = pode animar agora (visível + sem reduced-motion + motion≠off).
 */
export function useGeomMotion(motion: 'auto' | 'off' | undefined) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '80px' });
  const reduced = useReducedMotion();
  const animate = motion !== 'off' && !reduced && inView;
  /** Duração ajustada pela velocidade (base em segundos). */
  const dur = (base: number, speed = 1) => base / Math.max(0.1, speed);
  return { ref, animate, dur };
}
