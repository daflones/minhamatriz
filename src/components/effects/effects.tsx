import { useEffect, useRef, type ReactNode } from 'react';

const finePointer = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer:fine)').matches;
const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

type Star = { x: number; y: number; vx: number; vy: number; r: number; tw: number; ph: number };

/** Campo de constelação: pontos dourados flutuantes unidos por linhas sutis. */
export function ConstellationField({ className = '', density = 0.00012 }: { className?: string; density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reducedMotion()) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0, stars: Star[] = [], w = 0, h = 0;
    const parent = canvas.parentElement ?? canvas;

    const resize = () => {
      w = canvas.width = parent.clientWidth;
      h = canvas.height = parent.clientHeight;
      const n = Math.min(90, Math.max(30, Math.round(w * h * density)));
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.12,
        r: 0.6 + Math.random() * 1.4, tw: 0.4 + Math.random() * 0.6, ph: Math.random() * Math.PI * 2,
      }));
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.x += s.vx; s.y += s.vy;
        if (s.x < 0 || s.x > w) s.vx *= -1;
        if (s.y < 0 || s.y > h) s.vy *= -1;
        const a = 0.35 + 0.45 * Math.abs(Math.sin(t * 0.0006 * s.tw + s.ph));
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(201,162,39,${a})`; ctx.fill();
      }
      for (let i = 0; i < stars.length; i++) for (let j = i + 1; j < stars.length; j++) {
        const dx = stars[i]!.x - stars[j]!.x, dy = stars[i]!.y - stars[j]!.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 12100) {
          ctx.beginPath(); ctx.moveTo(stars[i]!.x, stars[i]!.y); ctx.lineTo(stars[j]!.x, stars[j]!.y);
          ctx.strokeStyle = `rgba(201,162,39,${(1 - d2 / 12100) * 0.16})`; ctx.lineWidth = 0.7; ctx.stroke();
        }
      }
      raf = requestAnimationFrame(draw);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(parent); resize(); raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [density]);

  return <canvas ref={ref} className={`mm-constellation ${className}`} aria-hidden="true" />;
}

/** Glow radial de lamparina — brilho dourado suave atrás de CTAs/títulos. */
export function LampGlow({ className = '' }: { className?: string }) {
  return <div className={`mm-lamp-glow ${className}`} aria-hidden="true" />;
}

/** Trilha de centelhas: faíscas douradas que seguem o cursor (desktop, pointer:fine). */
export function SparkleCursor() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !finePointer() || reducedMotion()) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number };
    let parts: P[] = [], raf = 0, last = 0;
    const fit = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
    const onMove = (e: MouseEvent) => {
      const now = performance.now();
      if (now - last < 24) return;
      last = now;
      parts.push(
        { x: e.clientX, y: e.clientY, vx: (Math.random() - 0.5) * 0.5, vy: -0.3 - Math.random() * 0.6, life: 0, max: 42 + Math.random() * 30, r: 0.8 + Math.random() * 1.6 },
        { x: e.clientX + (Math.random() - 0.5) * 8, y: e.clientY + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 0.4, vy: -0.2 - Math.random() * 0.5, life: 0, max: 30 + Math.random() * 25, r: 0.5 + Math.random() },
      );
      if (parts.length > 160) parts.splice(0, parts.length - 160);
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts = parts.filter((p) => ++p.life < p.max);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.006;
        const k = 1 - p.life / p.max;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * k, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(212,178,106,${k * 0.65})`;
        ctx.shadowColor = 'rgba(212,178,106,0.8)'; ctx.shadowBlur = 6 * k;
        ctx.fill(); ctx.shadowBlur = 0;
      }
      raf = requestAnimationFrame(draw);
    };

    fit();
    addEventListener('resize', fit); addEventListener('mousemove', onMove); raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit); removeEventListener('mousemove', onMove); };
  }, []);

  return <canvas ref={ref} className="mm-sparkle-cursor" aria-hidden="true" />;
}

/** Card com tilt 3D suave ao hover + reflexo dourado que segue o mouse. */
export function TiltCard({ children, className = '', max = 7 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !finePointer() || reducedMotion()) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg) translateY(-4px)`;
        el.style.setProperty('--mm-tilt-x', `${(px * 100 + 50).toFixed(1)}%`);
        el.style.setProperty('--mm-tilt-y', `${(py * 100 + 50).toFixed(1)}%`);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      el.style.transform = '';
    };
    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => { cancelAnimationFrame(raf); el.removeEventListener('mousemove', onMove); el.removeEventListener('mouseleave', onLeave); };
  }, [max]);

  return <div ref={ref} className={`mm-tilt-card ${className}`}>{children}</div>;
}
