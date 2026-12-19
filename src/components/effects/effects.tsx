import { cloneElement, isValidElement, useEffect, useRef, useState, type ReactNode } from 'react';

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

/**
 * TiltDelegate — aplica tilt 3D a qualquer elemento com `data-tilt="max"`
 * (delegação global: sem wrapper nem reestruturação de JSX).
 * Também alimenta --mm-tilt-x/y para o filete luminoso que segue o cursor.
 */
export function TiltDelegate() {
  useEffect(() => {
    if (!finePointer() || reducedMotion()) return;
    let current: HTMLElement | null = null;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.('[data-tilt]') as HTMLElement | null;
      if (el !== current) {
        if (current) current.style.transform = '';
        current = el;
      }
      if (!el) return;
      const max = Number(el.dataset.tilt) || 6;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg) translateY(-3px)`;
        el.style.setProperty('--mm-tilt-x', `${(px * 100 + 50).toFixed(1)}%`);
        el.style.setProperty('--mm-tilt-y', `${(py * 100 + 50).toFixed(1)}%`);
      });
    };
    addEventListener('mousemove', onMove);
    return () => {
      cancelAnimationFrame(raf);
      if (current) current.style.transform = '';
      removeEventListener('mousemove', onMove);
    };
  }, []);
  return null;
}

/**
 * RevealDelegate — revela elementos com `data-reveal` ao entrar na viewport
 * (fade + subida + desfoque). `data-reveal="120"` atrasa em ms.
 */
export function RevealDelegate() {
  useEffect(() => {
    if (reducedMotion()) {
      document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('mm-revealed'));
      return;
    }
    const io = new IntersectionObserver(
      (ents) => {
        for (const e of ents) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          const delay = Number(el.getAttribute('data-reveal')) || 0;
          if (delay) el.style.transitionDelay = `${delay}ms`;
          el.classList.add('mm-revealed');
          io.unobserve(el);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -4% 0px' },
    );
    const scan = () =>
      document.querySelectorAll('[data-reveal]:not(.mm-revealed)').forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
  return null;
}

/**
 * ParallaxDelegate — desloca elementos com `data-parallax="0.12"` conforme o
 * scroll (fator = fração da distância ao centro da viewport). Usa `translate`
 * (propriedade própria) — compõe com `transform` do tilt no mesmo elemento.
 */
export function ParallaxDelegate() {
  useEffect(() => {
    if (reducedMotion()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = innerHeight;
      document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -120 || r.top > vh + 120) return;
        const f = Number(el.dataset.parallax) || 0.1;
        const center = r.top + r.height / 2 - vh / 2;
        el.style.translate = `0 ${(-center * f).toFixed(1)}px`;
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    // capture: scroll de containers internos não borbulha até o window
    addEventListener('scroll', onScroll, { passive: true, capture: true });
    addEventListener('resize', onScroll);
    onScroll();
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', onScroll, { capture: true }); removeEventListener('resize', onScroll); };
  }, []);
  return null;
}

/** Dispara uma explosão de centelhas em coordenadas de tela. */
export function sparkBurst(x: number, y: number, count = 18) {
  dispatchEvent(new CustomEvent('mm:spark-burst', { detail: { x, y, count } }));
}

/** Envia centelhas viajando de (x1,y1) para (x2,y2) — "alimenta" o destino. */
export function sparkTravel(x1: number, y1: number, x2: number, y2: number, count = 16) {
  dispatchEvent(new CustomEvent('mm:spark-travel', { detail: { x1, y1, x2, y2, count } }));
}

/** Confete celebratório: três explosões escalonadas de centelhas. */
export function sparkCelebration() {
  const w = innerWidth, h = innerHeight;
  sparkBurst(w * 0.5, h * 0.32, 30);
  setTimeout(() => sparkBurst(w * 0.28, h * 0.5, 20), 180);
  setTimeout(() => sparkBurst(w * 0.72, h * 0.45, 20), 340);
}

/** Camada fixa que renderiza explosões e fluxos de partículas douradas. */
export function SparkBurstLayer() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reducedMotion()) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number };
    type T = { x1: number; y1: number; x2: number; y2: number; cx: number; cy: number; delay: number; dur: number; life: number; r: number; px: number; py: number };
    let parts: P[] = [], travelers: T[] = [], raf = 0;
    const fit = () => { canvas.width = innerWidth; canvas.height = innerHeight; };

    const onBurst = (e: Event) => {
      const { x, y, count } = (e as CustomEvent).detail as { x: number; y: number; count: number };
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 2.4;
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.6, life: 0, max: 30 + Math.random() * 30, r: 0.7 + Math.random() * 1.8 });
      }
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const onTravel = (e: Event) => {
      const { x1, y1, x2, y2, count } = (e as CustomEvent).detail as { x1: number; y1: number; x2: number; y2: number; count: number };
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const nx = -(y2 - y1), ny = x2 - x1, nl = Math.hypot(nx, ny) || 1;
      for (let i = 0; i < count; i++) {
        const off = (Math.random() - 0.5) * 90;
        travelers.push({
          x1: x1 + (Math.random() - 0.5) * 10, y1: y1 + (Math.random() - 0.5) * 10, x2, y2,
          cx: mx + (nx / nl) * off, cy: my + (ny / nl) * off,
          delay: i * 2.4, dur: 26 + Math.random() * 20, life: 0, r: 0.9 + Math.random() * 1.4, px: x1, py: y1,
        });
      }
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      travelers = travelers.filter((t) => {
        t.life++;
        if (t.life <= t.delay) return true;
        const k = Math.min(1, (t.life - t.delay) / t.dur);
        const e2 = k * k * (3 - 2 * k);
        const u = 1 - e2;
        const x = u * u * t.x1 + 2 * u * e2 * t.cx + e2 * e2 * t.x2;
        const y = u * u * t.y1 + 2 * u * e2 * t.cy + e2 * e2 * t.y2;
        ctx.beginPath(); ctx.moveTo(t.px, t.py); ctx.lineTo(x, y);
        ctx.strokeStyle = `rgba(212,178,106,${0.75 * (1 - k * 0.4)})`; ctx.lineWidth = t.r; ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(212,178,106,.85)'; ctx.shadowBlur = 7;
        ctx.stroke(); ctx.shadowBlur = 0;
        t.px = x; t.py = y;
        if (k >= 1) {
          for (let j = 0; j < 3; j++) {
            const a = Math.random() * Math.PI * 2;
            parts.push({ x: t.x2, y: t.y2, vx: Math.cos(a) * 0.8, vy: Math.sin(a) * 0.8 - 0.4, life: 0, max: 18 + Math.random() * 14, r: 0.6 + Math.random() });
          }
          return false;
        }
        return true;
      });
      parts = parts.filter((p) => ++p.life < p.max);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.985;
        const k = 1 - p.life / p.max;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * k, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(212,178,106,${k * 0.85})`;
        ctx.shadowColor = 'rgba(212,178,106,.9)'; ctx.shadowBlur = 8 * k;
        ctx.fill(); ctx.shadowBlur = 0;
      }
      raf = parts.length || travelers.length ? requestAnimationFrame(draw) : 0;
    };

    fit();
    addEventListener('resize', fit);
    addEventListener('mm:spark-burst', onBurst);
    addEventListener('mm:spark-travel', onTravel);
    return () => {
      cancelAnimationFrame(raf); removeEventListener('resize', fit);
      removeEventListener('mm:spark-burst', onBurst); removeEventListener('mm:spark-travel', onTravel);
    };
  }, []);

  return <canvas ref={ref} className="mm-sparkle-cursor" aria-hidden="true" />;
}

/** Botão magnético: desliza suavemente na direção do cursor. */
export function Magnetic({ children, strength = 0.24 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !finePointer() || reducedMotion()) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { el.style.transform = `translate(${(dx * strength).toFixed(1)}px, ${(dy * strength).toFixed(1)}px)`; });
    };
    const onLeave = () => { cancelAnimationFrame(raf); el.style.transform = ''; };
    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => { cancelAnimationFrame(raf); el.removeEventListener('mousemove', onMove); el.removeEventListener('mouseleave', onLeave); };
  }, [strength]);
  return <div ref={ref} className="mm-magnetic">{children}</div>;
}

/** Contador animado: sobe de 0 até o valor ao entrar na viewport. */
export function Counter({ value, duration = 1400 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) { el.textContent = String(value); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / duration);
        el.textContent = String(Math.round(value * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [value, duration]);
  return <span ref={ref}>0</span>;
}

/** Título que revela palavra por palavra ao entrar na viewport (preserva <em> etc.). */
export function StaggerWords({ children, step = 60, className = '' }: { children: ReactNode; step?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) { setInView(true); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { setInView(true); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  let i = 0;
  const wrap = (node: ReactNode): ReactNode => {
    if (typeof node === 'string') {
      return node.split(/(\s+)/).map((w, k) =>
        !w || /^\s+$/.test(w) ? w :
          <span key={`${i}-${k}`} className="mm-stagger-word" style={{ animationDelay: `${i++ * step}ms` }}>{w}</span>);
    }
    if (Array.isArray(node)) return node.map((n) => wrap(n));
    if (isValidElement<{ children?: ReactNode }>(node) && node.props.children) {
      return cloneElement(node, {}, wrap(node.props.children));
    }
    return node;
  };

  return <span ref={ref} className={`mm-stagger${inView ? ' is-in' : ''} ${className}`}>{wrap(children)}</span>;
}
