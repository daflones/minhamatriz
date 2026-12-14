import { useState, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LayoutGrid, Layers } from 'lucide-react';
import { ARCANA, arcanaRoman } from '@domain/index';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { Button } from '@/components/ui/button';

/** Moldura neutra: nenhuma obra ou interpretação provisória. */
export function ArchetypeCardFrame({ number }: { number: number }) {
  return (
    <div className="mm-arcana-frame" aria-hidden="true">
      <div className="mm-arcana-inner-frame">
        <span className="mm-arcana-numeral">{arcanaRoman(number)}</span>
        <LogoSymbol className="mm-arcana-watermark" strokeWidth={1.1} />
        <span className="mm-arcana-frame-foot">Minha Matriz</span>
      </div>
    </div>
  );
}

export function ArchetypeGallery() {
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<'gallery' | 'grid'>('gallery');
  const touch = useRef<number | null>(null);
  const dragX = useRef<number | null>(null);
  const dragAcc = useRef(0);
  const dragged = useRef(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const base = pathname.startsWith('/app') ? '/app/arquetipos' : '/arquetipos';
  const count = ARCANA.length;
  const active = ARCANA[index]!;
  const advance = (delta: number) => setIndex(i => (i + delta + count) % count);
  const STEP_PX = 28;
  const onDragStart = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    dragX.current = e.clientX;
    dragAcc.current = 0;
    dragged.current = false;
  };
  const onDragMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || dragX.current === null) return;
    dragAcc.current += e.clientX - dragX.current;
    dragX.current = e.clientX;
    if (Math.abs(dragAcc.current) > 6) dragged.current = true;
    if (Math.abs(dragAcc.current) >= STEP_PX) {
      const steps = Math.trunc(dragAcc.current / STEP_PX);
      dragAcc.current -= steps * STEP_PX;
      // arrastar p/ direita revela a carta anterior (mesmo gesto do swipe)
      setIndex(i => (((i - steps) % count) + count) % count);
    }
  };
  const onDragEnd = () => { dragX.current = null; dragAcc.current = 0; };
  const offset = (i: number) => {
    const d = (i - index + count) % count;
    return d > count / 2 ? d - count : d;
  };

  return (
    <section className="mm-archetype-gallery">
      <header className="text-center">
        <p className="t-eyebrow text-gold">Conexão Arquetípica</p>
        <h1 className="t-display mt-3 text-ivory">As 22 faces <em className="editorial-accent">da alma.</em></h1>
        <p className="t-body mx-auto mt-4 max-w-lg text-lavender">Um universo de símbolos para contemplar. Explore a coleção das 22 energias.</p>
      </header>
      <div className="mm-arcana-view" role="group" aria-label="Modo de visualização">
        <Button size="sm" variant={mode === 'gallery' ? 'secondary' : 'ghost'} aria-pressed={mode === 'gallery'} onClick={() => setMode('gallery')}><Layers /> Galeria</Button>
        <Button size="sm" variant={mode === 'grid' ? 'secondary' : 'ghost'} aria-pressed={mode === 'grid'} onClick={() => setMode('grid')}><LayoutGrid /> Todas as energias</Button>
      </div>
      {mode === 'gallery' ? (
        <div className="mm-arcana-showcase">
          <div className="mm-arcana-stage" role="group" aria-label="Galeria das energias" tabIndex={0}
            onPointerDown={onDragStart}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
            onPointerLeave={onDragEnd}
            style={{ cursor: 'grab', userSelect: 'none' }}
            onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); advance(e.key === 'ArrowLeft' ? -1 : 1); } }}
            onTouchStart={e => { touch.current = e.touches[0]?.clientX ?? null; }}
            onTouchEnd={e => { if (touch.current !== null) { const delta = (e.changedTouches[0]?.clientX ?? touch.current) - touch.current; if (Math.abs(delta) > 45) advance(delta < 0 ? 1 : -1); touch.current = null; } }}
            onTouchCancel={() => { touch.current = null; }}>
            {ARCANA.map((a, i) => {
              const d = offset(i);
              return (
                <button key={a.id} type="button" className="mm-arcana-slide" data-offset={Math.abs(d) > 2 ? 'hidden' : d}
                  tabIndex={d === 0 ? 0 : -1} aria-hidden={Math.abs(d) > 2 || undefined}
                  aria-label={d === 0 ? `${a.name} — abrir perfil da energia` : a.name}
                  aria-current={d === 0 ? 'true' : undefined}
                  onClick={() => { if (dragged.current) { dragged.current = false; return; } if (d === 0) navigate(base + '/' + a.id); else setIndex(i); }}>
                  <ArchetypeCardFrame number={a.id} />
                </button>
              );
            })}
          </div>
          <div className="mm-arcana-controls">
            <Button size="icon" variant="outline" aria-label="Energia anterior" onClick={() => advance(-1)}><ChevronLeft /></Button>
            <div className="min-w-0 text-center" aria-live="polite">
              <p className="t-eyebrow text-gold">{arcanaRoman(active.id)} · {index + 1} de {count}</p>
              <h2 className="t-h2 mt-2 text-ivory">{active.name}</h2>
              <p className="t-caption mt-1 text-lavender">{active.essence}</p>
            </div>
            <Button size="icon" variant="outline" aria-label="Próxima energia" onClick={() => advance(1)}><ChevronRight /></Button>
          </div>
          <div className="flex flex-col items-center gap-3">
            <Button asChild variant="outline"><Link to={base + '/' + active.id}>Conhecer esta energia</Link></Button>
            <p className="t-caption text-lavender">Ilustrações da coleção em preparação.</p>
          </div>
        </div>
      ) : (
        <ul className="mm-arcana-grid">
          {ARCANA.map(a => (
            <li key={a.id} className="min-w-0">
              <Link to={base + '/' + a.id} className="mm-arcana-tile">
                <ArchetypeCardFrame number={a.id} />
                <span className="t-caption mt-3 block text-gold">{arcanaRoman(a.id)}</span>
                <span className="t-card mt-1 block text-ivory">{a.name}</span>
                <span className="t-caption mt-1 block text-lavender">{a.essence}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
