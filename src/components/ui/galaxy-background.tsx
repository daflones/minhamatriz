import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface GalaxyBackgroundProps {
  /** 0–1: brilho global, atualizado sem reiniciar o campo. */
  intensity?: number;
  /** Identificador da página, para uma reação suave na navegação. */
  routeKey?: string;
  /** Menor movimento em áreas de leitura. */
  quiet?: boolean;
  className?: string;
}

type Star = { x: number; y: number; vx: number; vy: number; radius: number; alpha: number; phase: number; color: string; drift: number };
const COLORS = ['165,147,181', '188,161,116', '242,235,221', '73,53,79'];

/** Campo estelar decorativo, sem capturar cliques, scroll ou foco. */
export function GalaxyBackground({ intensity = .65, routeKey = '', quiet = false, className }: GalaxyBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const config = useRef({ intensity, quiet });
  const pulse = useRef(0);
  const previousRoute = useRef(routeKey);

  useEffect(() => { config.current = { intensity, quiet }; }, [intensity, quiet]);
  useEffect(() => {
    if (previousRoute.current !== routeKey) {
      pulse.current = quiet ? 0 : .7;
      previousRoute.current = routeKey;
    }
  }, [routeKey, quiet]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    let width = 1, height = 1, frame = 0, last = 0, elapsed = 0;
    let stars: Star[] = [];
    const pointer = { x: -10000, y: -10000, active: false };
    const random = (a: number, b: number) => a + Math.random() * (b - a);
    function seed(): Star {
      const x = random(0, width);
      // Uma faixa difusa diagonal lembra poeira galáctica, sem formar um redemoinho rígido.
      const band = Math.random() < .56;
      const normal = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
      const y = band ? Math.max(0, Math.min(height, height * (.22 + .52 * x / width + normal * .55))) : random(0, height);
      const pick = Math.random();
      return { x, y, vx: 0, vy: 0, radius: random(.30, .95), alpha: random(.32, .78),
        phase: random(0, Math.PI * 2), color: COLORS[pick < .54 ? 0 : pick < .80 ? 1 : pick < .94 ? 2 : 3]!,
        drift: random(-.045, .045) };
    }
    function resize() {
      if (!canvas || !ctx) return;
      const oldW = width, oldH = height;
      const bounds = canvas.getBoundingClientRect();
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      const dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.4 : 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(width < 640 ? 480 : 1500, Math.max(220, Math.round(width * height / 850)));
      stars.forEach(s => { s.x *= width / oldW; s.y *= height / oldH; });
      if (stars.length > count) stars.length = count;
      while (stars.length < count) stars.push(seed());
      paint(0);
    }
    function paint(dt: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const strength = Math.max(0, Math.min(1, config.current.intensity));
      const isQuiet = config.current.quiet;
      const magnet = !reduced.matches && fine.matches && pointer.active;
      const reach = isQuiet ? 105 : 185;
      const reaction = isQuiet ? .38 : 1;
      pulse.current *= Math.pow(.965, dt);
      for (const s of stars) {
        let glow = 0;
        if (magnet) {
          const dx = pointer.x - s.x, dy = pointer.y - s.y;
          const distance = Math.hypot(dx, dy);
          if (distance > .01 && distance < reach) {
            const f = (1 - distance / reach) ** 2 * reaction;
            s.vx += (dx / distance * .028 + dy / distance * .065) * f * dt;
            s.vy += (dy / distance * .028 - dx / distance * .065) * f * dt;
            glow = f * .32;
          }
        }
        if (dt > 0) {
          s.vx *= Math.pow(.95, dt); s.vy *= Math.pow(.95, dt);
          s.x += (s.vx + s.drift + pulse.current * .09) * dt;
          s.y += (s.vy + .025 + Math.sin(s.phase) * .016) * dt;
          if (s.x < -2) s.x = width + 2;
          if (s.x > width + 2) s.x = -2;
          if (s.y < -2) s.y = height + 2;
          if (s.y > height + 2) s.y = -2;
        }
        const shimmer = reduced.matches ? .85 : .83 + .17 * Math.sin(elapsed * .0011 + s.phase);
        const a = Math.min(.92, (s.alpha * shimmer + glow + pulse.current * .13) * strength);
        ctx.fillStyle = 'rgba(' + s.color + ',' + a + ')';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    function tick(now: number) {
      if (document.hidden || reduced.matches) { frame = 0; return; }
      if (!last || now - last >= 30) {
        const delta = last ? Math.min(50, now - last) : 16;
        last = now; elapsed += delta;
        paint(delta / 16.67);
      }
      frame = requestAnimationFrame(tick);
    }
    function stop() { if (frame) cancelAnimationFrame(frame); frame = 0; last = 0; }
    function start() { if (!frame && !document.hidden && !reduced.matches) frame = requestAnimationFrame(tick); }
    function mode() { stop(); pointer.active = false; paint(0); start(); }
    function move(e: PointerEvent) {
      if (!fine.matches || e.pointerType !== 'mouse') return;
      const rect = canvas!.getBoundingClientRect();
      pointer.x = e.clientX - rect.left; pointer.y = e.clientY - rect.top;
      pointer.active = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= width && pointer.y <= height;
    }
    function leave() { pointer.active = false; }
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('blur', leave);
    document.documentElement.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', mode);
    reduced.addEventListener('change', mode);
    fine.addEventListener('change', mode);
    resize(); start();
    return () => {
      stop(); observer?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('blur', leave);
      document.documentElement.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', mode);
      reduced.removeEventListener('change', mode);
      fine.removeEventListener('change', mode);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={cn('mm-galaxy pointer-events-none', className)} />;
}
