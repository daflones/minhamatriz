import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import { EssenceOrb, MemoryPortal, OraclePresence } from '@/components/geometria';
import { ConstellationField, Counter, LampGlow, Magnetic, StaggerWords, TiltCard } from '@/components/effects/effects';
import { ArrowRight, ChevronRight, CalendarDays, BookOpen, PenLine, Gem } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  computeNatalMatrix, parseBirthDate, arcanaById, arcanaRoman, houseByCode, computePrimary, jointResult, type HouseCode,
} from '@domain/index';
import { MatrixDiagram } from '@/components/domain/MatrixDiagram';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/primitives';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { EnergyTile, MemoryPreview, CyclePreview, ConnectionPreview, TemplePreview } from './LandingVisuals';
import { ArchetypeCardFrame } from '@/features/modules/ArchetypeGallery';
import { ORACLE_QUESTIONS } from '@/features/modules/oracle-questions';

/** Data do mapa demonstrativo: identificada como exemplo, não dado real. */
const DEMO_BIRTH = '1987-10-06';
const SECOND_DEMO_BIRTH = '1992-04-18';
const landingText = (value:string) => value.replace(/\s*[—–]\s*/g, ', ');

interface ManifestRow { energy_id: number; manifestation: 'feminina' | 'masculina'; image_path: string | null; title: string | null }

/** Carrossel das 22 energias: arte publicada (feminina/masculina intercaladas) ou moldura neutra.
    Rolagem horizontal por roda do mouse e arraste; número + nome sob cada carta. */
function ArcanaCarousel() {
  const stripRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);

  const { data: rows } = useQuery({
    queryKey: ['content', 'energy-manifestations-landing'],
    queryFn: async (): Promise<ManifestRow[]> => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('energy_manifestations')
        .select('energy_id, manifestation, image_path, title')
        .eq('status', 'published');
      return error ? [] : (data ?? []);
    },
    staleTime: 60_000,
  });

  const paths = useMemo(
    () => [...new Set((rows ?? []).map((r) => r.image_path).filter((p): p is string => Boolean(p)))],
    [rows],
  );

  const { data: urlMap } = useQuery({
    queryKey: ['content', 'media-urls-batch', paths.join('|')],
    enabled: paths.length > 0 && Boolean(supabase),
    queryFn: async () => {
      const map = new Map<string, string>();
      const { data } = await supabase!.storage.from('editorial').createSignedUrls(paths, 3600);
      for (const p of paths) {
        const hit = data?.find((d) => d.path === p && d.signedUrl);
        map.set(p, hit?.signedUrl ?? supabase!.storage.from('editorial').getPublicUrl(p).data.publicUrl);
      }
      return map;
    },
    staleTime: 55 * 60_000,
  });

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = el.scrollWidth - el.clientWidth;
      const canFwd = e.deltaY > 0 && el.scrollLeft < max - 1;
      const canBack = e.deltaY < 0 && el.scrollLeft > 0;
      if (canFwd || canBack) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    const el = stripRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let dragging = false;
    let dir = 1;
    const tick = () => {
      const half = el.scrollWidth / 2;
      if (!dragging) {
        el.scrollLeft += dir * 0.5;
        if (dir > 0 && el.scrollLeft >= half - el.clientWidth) dir = -1;
        else if (dir < 0 && el.scrollLeft <= 0) dir = 1;
      }
      if (el.scrollLeft >= half) el.scrollLeft -= half;
      if (el.scrollLeft < 0) el.scrollLeft += half;
      raf = requestAnimationFrame(tick);
    };
    const down = () => { dragging = true; };
    const up = () => { dragging = false; };
    raf = requestAnimationFrame(tick);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, []);

  const arts = (n: number) => {
    const list = (rows ?? []).filter((r) => r.energy_id === n && r.image_path);
    return {
      fem: list.find((r) => r.manifestation === 'feminina')?.image_path ?? null,
      mas: list.find((r) => r.manifestation === 'masculina')?.image_path ?? null,
    };
  };

  return (
    <div
      ref={stripRef}
      className="mm-arcana-carousel"
      role="list"
      aria-label="Coleção das 22 energias arquetípicas"
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, left: stripRef.current!.scrollLeft };
        stripRef.current!.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (drag.current) stripRef.current!.scrollLeft = drag.current.left - (e.clientX - drag.current.x);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      {[...Array.from({ length: 22 }, (_, i) => i + 1), ...Array.from({ length: 22 }, (_, i) => i + 1)].map((n, i) => {
        const { fem, mas } = arts(n);
        const femUrl = fem ? urlMap?.get(fem) : null;
        const masUrl = mas ? urlMap?.get(mas) : null;
        const single = femUrl ?? masUrl;
        const name = landingText(arcanaById(n).name);
        return (
          <div key={i} role="listitem" aria-hidden={i >= 22 || undefined} className="mm-marquee-card">
            {femUrl && masUrl ? (
              <div className="mm-arcana-flip" style={{ animationDelay: `${i * 0.45}s` }}>
                <img className="mm-arcana-art" src={n % 2 ? femUrl : masUrl} alt={`${name} — manifestação ${n % 2 ? 'feminina' : 'masculina'}`} loading="lazy" draggable={false} />
                <img className="mm-arcana-art" src={n % 2 ? masUrl : femUrl} alt={`${name} — manifestação ${n % 2 ? 'masculina' : 'feminina'}`} loading="lazy" draggable={false} />
              </div>
            ) : single ? (
              <img className="mm-arcana-art" src={single} alt={name} loading="lazy" draggable={false} />
            ) : (
              <ArchetypeCardFrame number={n} />
            )}
            <div className="mm-marquee-card-label">
              <span className="mm-marquee-card-num">{arcanaRoman(n)}</span>
              <span className="mm-marquee-card-name">{name}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Section({ children, className = '', id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} data-reveal className={`mx-auto w-full max-w-[76rem] px-4 py-14 lg:py-20 lg:px-6 ${className}`}>
      {children}
    </section>
  );
}

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: reduced ? 0 : 0.55, delay: reduced ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function LandingPage() {
  const demo = useMemo(() => computeNatalMatrix(parseBirthDate(DEMO_BIRTH)), []);
  const otherDemo = useMemo(() => computeNatalMatrix(parseBirthDate(SECOND_DEMO_BIRTH)), []);
  const joint = useMemo(() => jointResult(computePrimary(demo.birthDate), computePrimary(otherDemo.birthDate)), [demo,otherDemo]);
  const [selectedHouse,setSelectedHouse] = useState<HouseCode>('E');
  const [oracleQuestion,setOracleQuestion] = useState(0);
  const selectedDefinition = houseByCode(selectedHouse);
  const selectedEnergy = demo.positions[selectedHouse];

  return (
    <div className="mm-landing overflow-hidden">
      {/* 1: Hero */}
      <Section className="mm-landing-hero relative grid min-w-0 items-center gap-8 lg:min-h-[min(44rem,85vh)] lg:grid-cols-[1fr_1fr] lg:gap-16">
        <ConstellationField />
        <Reveal>
          <p className="t-eyebrow text-gold">Matriz do Destino · 22 energias arquetípicas</p>
          <h1 className="t-display mt-4 text-ivory">
            <StaggerWords>Existe mais <em className="editorial-accent mm-hero-emphasis">em você.</em></StaggerWords>
          </h1>
          <p className="t-lead mt-6 max-w-xl text-lavender">
            Por que certos padrões se repetem? Quais talentos você ainda não explorou? O que dá sentido às suas escolhas? A partir da sua data de nascimento, descubra uma nova perspectiva sobre si, suas relações e seus ciclos.
          </p>
          <div className="relative mt-8 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap">
            <LampGlow />
            <Magnetic>
            <Button size="lg" asChild>
              <Link to="/calcular">
                Descobrir minha matriz grátis
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            </Magnetic>
            <Button size="lg" variant="outline" asChild>
              <a href="#matriz">Ver como funciona</a>
            </Button>
          </div>
          <p className="t-caption mt-4 text-lavender">Cálculo gratuito · sem criar conta para começar.</p>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="mm-hero-free-map" data-parallax="0.06">
            <p className="t-eyebrow text-center text-gold">Mapa demonstrativo</p>
            <div className="mm-hero-map"><MatrixDiagram positions={demo.positions} wheelIntervals={demo.wheelIntervals} selectedHouse={selectedHouse} onSelectHouse={setSelectedHouse} reveal /></div>
            <div className="mm-hero-selection" aria-live="polite">
              <span className="mm-hero-energy t-matrix-number">{selectedEnergy}</span>
              <div className="min-w-0"><p className="t-caption text-gold">{landingText(selectedDefinition.label)}</p><p className="t-card text-ivory">{landingText(arcanaById(selectedEnergy).name)}</p></div>
              <a href="#matriz" className="t-caption text-gold">Explorar <ChevronRight className="inline h-3 w-3"/></a>
            </div>
            <p className="t-caption mt-3 text-center text-lavender">Toque em uma posição para conhecer sua energia.</p>
          </div>
        </Reveal>
      </Section>

      <div className="mm-landing-strip flex flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 py-5 text-center">
        {["Descobrir", "Compreender", "Integrar"].map((word) => <span key={word} className="t-eyebrow text-gold"><span aria-hidden="true" className="mr-2">✧</span>{word}</span>)}
      </div>

      {/* 2: Diagrama demonstrativo interativo */}
      <Section id="matriz">
        <Reveal>
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <p className="t-eyebrow text-gold">Mapa demonstrativo</p>
              <h2 className="t-h2 mt-3 text-ivory"><StaggerWords>Uma data. Um universo de <em className="editorial-accent">significados.</em></StaggerWords></h2>
              <p className="t-body mt-4 text-lavender">
                Inspirada na numerologia e nas 22 energias arquetípicas, a Matriz do Destino é um mapa simbólico de diferentes dimensões da sua vida. Explore este exemplo, calculado para 06/10/1987.
              </p>
              <div className="mm-demo-choices mt-6" role="group" aria-label="Explore posições do mapa de exemplo">
                {([{label:'Essência',code:'E'},{label:'Personalidade',code:'A'},{label:'Bagagem kármica',code:'D'}] as const).map(({label,code})=>(
                  <button key={code} type="button" aria-pressed={selectedHouse===code} onClick={()=>setSelectedHouse(code)} className="mm-demo-choice">
                    <span className="t-matrix-number text-gold">{demo.positions[code]}</span><span>{label}</span>
                  </button>
                ))}
              </div>
              <div className="mm-demo-detail mt-4" aria-live="polite">
                <p className="t-eyebrow text-gold">Casa {selectedHouse} · {landingText(selectedDefinition.label)}</p>
                <p className="t-h3 mt-2 text-ivory">{arcanaRoman(selectedEnergy)} · {landingText(arcanaById(selectedEnergy).name)}</p>
                <p className="t-body mt-2 text-lavender">{landingText(selectedDefinition.meaning)}</p>
                <p className="t-caption mt-3 text-lavender">Exemplo de posição, não uma interpretação pessoal.</p>
              </div>
              <Button className="mt-8" asChild>
                <Link to="/calcular">Calcular a minha<ChevronRight className="h-4 w-4" /></Link>
              </Button>
            </div>
            <div className="mm-visual-surface mm-map-overview">
              <p className="t-eyebrow text-gold">O que seu mapa reúne</p>
              <div className="mm-map-overview-numbers"><div><span className="t-display text-gold"><Counter value={32}/></span><span className="t-caption text-lavender">Posições</span></div><div><span className="t-display text-gold"><Counter value={22}/></span><span className="t-caption text-lavender">Energias</span></div><div><span className="t-display text-gold"><Counter value={16}/></span><span className="t-caption text-lavender">Capítulos</span></div></div>
              <p className="t-card mt-5 text-ivory">Três propósitos</p>
              <div className="mm-visual-energy-grid mt-3"><EnergyTile value={demo.purposes.personal} label="Pessoal"/><EnergyTile value={demo.purposes.social} label="Social"/><EnergyTile value={demo.purposes.universal} label="Universal"/></div>
              <p className="t-caption mt-4 text-lavender">Energias calculadas para o mesmo mapa de exemplo.</p>
            </div>
          </div>
        </Reveal>
      </Section>

      <Section className="mm-landing-process" id="jornada">
        <Reveal>
          <div className="mm-landing-divider mb-8" aria-hidden="true" />
          <p className="t-eyebrow text-gold">Sua jornada começa aqui</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-3 sm:gap-8">
            {[
              {title:'Descobrir',text:'Informe sua data de nascimento e visualize sua Matriz do Destino.',Icon:CalendarDays},
              {title:'Compreender',text:'Conheça as energias e explore os significados das suas posições.',Icon:BookOpen},
              {title:'Integrar',text:'Leve suas descobertas para a vida por meio da contemplação, da escrita e das práticas de conexão com suas energias.',Icon:PenLine},
            ].map(({title,text,Icon},i)=><div key={title} className="mm-landing-process-step"><div className="flex items-center gap-3 text-gold"><Icon className="h-5 w-5"/><span className="t-eyebrow">0{i+1}</span></div><h3 className="t-h3 mt-3 text-ivory">{title}</h3><p className="t-body mt-2 text-lavender">{text}</p></div>)}
          </div>
        </Reveal>
      </Section>

      {/* 3: Significado das áreas */}
      <Section id="como-funciona">
        <Reveal>
          <p className="t-eyebrow text-gold">O que você descobre</p>
          <h2 className="t-h2 mt-3 text-ivory"><StaggerWords>O universo que <em className="editorial-accent">habita em você.</em></StaggerWords></h2>
          <div className="mm-landing-discovery mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Essência e personalidade', 'Como você se percebe? Como se expressa no mundo? Explore essas duas dimensões da sua identidade.'],
              ['Talentos e vocação', 'Reflita sobre habilidades, interesses e possibilidades de expressão profissional.'],
              ['Propósitos', 'Pessoal, social e universal, em fases da vida.'],
              ['Amor e dinheiro', 'Observe padrões nos relacionamentos e na sua relação com os recursos materiais.'],
              ['Ancestralidade', 'Tarefas, presentes e padrões das linhagens.'],
              ['Ciclos da vida', '16 capítulos de cinco energias, dos 0 aos 80 anos.'],
            ].map(([t, d], i) => (
              <div key={t} className={`mm-galaxy-panel relative flex flex-col justify-end overflow-hidden rounded-2xl p-6 ${i === 0 ? "mm-discovery-feature min-h-[18rem]" : "min-h-[10rem]"}`}>
                {i === 0 && <div className="mb-5 flex justify-center" aria-hidden="true"><EssenceOrb size={144} speed={0.65} /></div>}
                <span className="t-eyebrow mb-5 block text-gold">0{i+1} <span className="ml-2 text-lavender">✧</span></span>
                <h3 className="t-card text-ivory">{t}</h3>
                <p className="t-body mt-2 text-lavender">{d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </Section>

      {/* Coleção: molduras neutras até publicação das obras oficiais. */}
      <Section id="arquetipos">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal><ArcanaCarousel /></Reveal>
          <Reveal><p className="t-eyebrow text-gold">Conexão Arquetípica</p><h2 className="t-h2 mt-3 text-ivory"><StaggerWords>As 22 faces <em className="editorial-accent">da alma.</em></StaggerWords></h2><p className="t-body mt-4 text-lavender">Cada uma das 22 energias tem sua própria representação arquetípica, com manifestações artísticas feminina e masculina. Contemple seus símbolos e explore suas expressões de luz, sombra e potencial, em conexão com as energias da sua matriz.</p><p className="t-caption mt-3 text-lavender">Ilustrações e conteúdos editoriais em preparação.</p><Button variant="outline" className="mt-6" asChild><Link to="/arquetipos">Conhecer a coleção <ArrowRight className="h-4 w-4"/></Link></Button></Reveal>
        </div>
      </Section>

      {/* 4: Três níveis */}
      <Section id="leituras">
        <Reveal>
          <p className="t-eyebrow text-gold">Três níveis de leitura</p>
          <h2 className="t-h2 mt-3 text-ivory"><StaggerWords>O mapa é apenas <em className="editorial-accent">o começo.</em></StaggerWords></h2>
          <p className="t-body mt-4 max-w-2xl text-lavender">Ver suas energias é o primeiro passo. Escolha o quanto deseja aprofundar os significados e relacioná-los à sua história.</p>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {[
              ['Minha Matriz Completa', 'Conheça os significados das posições da sua matriz: essência, personalidade, talentos, propósitos, canais e ciclos.', '01 · Descobrir'],
              ['Minha Essência', 'Vá além das posições isoladas. Explore as relações entre suas energias e os temas que atravessam sua matriz.', '02 · Compreender'],
              ['Minha Jornada', 'Relacione o simbolismo da sua matriz com as experiências, perguntas e reflexões que você escolher compartilhar.', '03 · Integrar'],
            ].map(([t, d, tag]) => (
              <div key={t} className="mm-landing-reading mm-galaxy-panel relative flex flex-col items-center overflow-hidden rounded-t-[6rem] rounded-b-2xl p-7 pt-12 text-center">
                <div className="mb-5 flex justify-center" aria-hidden="true">{tag.startsWith("01") ? <EssenceOrb size={108} variant="mini" /> : tag.startsWith("02") ? <EssenceOrb size={108} /> : <MemoryPortal size={108} variant="depth" />}</div>
                <p className="t-eyebrow text-[0.65rem] text-gold">{tag}</p>
                <h3 className="t-card mt-2 text-ivory">{t}</h3>
                <p className="t-body mt-3 flex-1 text-lavender">{d}</p>
                <Button variant="outline" size="sm" className="mt-6" asChild><a href="#planos">Comparar experiências <ChevronRight className="h-4 w-4" /></a></Button>
              </div>
            ))}
          </div>
        </Reveal>
      </Section>

      <div className="mm-landing-divider mx-auto max-w-[76rem]" aria-hidden="true" />
      {/* 5+6: Memórias + Roda */}
      <Section id="experiencias">
        <div className="grid gap-10 lg:grid-cols-2">
          <Reveal>
            <div className="mb-6"><MemoryPreview values={demo.karmicKey}/></div>
            <p className="t-eyebrow text-gold">Memórias da Alma</p>
            <h2 className="t-h2 mt-3 text-ivory"><StaggerWords>Histórias que <em className="editorial-accent">atravessam o tempo.</em></StaggerWords></h2>
            <p className="t-body mt-4 text-lavender">
              Três energias compõem a chave kármica da sua matriz. Explore narrativas arquetípicas sobre memórias, aprendizados e possibilidades de integração.
            </p>
          </Reveal>
          <Reveal>
            <div className="mb-6"><CyclePreview chapters={demo.chapters}/></div>
            <p className="t-eyebrow text-gold">Roda da Vida</p>
            <h2 className="t-h2 mt-3 text-ivory"><StaggerWords>Cada ciclo, <em className="editorial-accent">uma descoberta.</em></StaggerWords></h2>
            <p className="t-body mt-4 text-lavender">
              A cada cinco anos, uma mesa de energias orienta reflexões sobre passado,
              presente e preparação para o futuro, sem previsão de eventos.
            </p>
          </Reveal>
        </div>
      </Section>

      <Section id="conexoes">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal><ConnectionPreview a={demo.positions.E} b={otherDemo.positions.E} joint={joint.positions.E}/></Reveal>
          <Reveal>
            <p className="t-eyebrow text-gold">Conexão de Almas</p>
            <h2 className="t-h2 mt-3 text-ivory"><StaggerWords>Entre bilhões de pessoas, <em className="editorial-accent">nossos caminhos se cruzaram.</em></StaggerWords></h2>
            <p className="t-body mt-4 text-lavender">Duas histórias, uma energia compartilhada. Explore o simbolismo dos encontros amorosos, familiares e de amizade.</p>
            <div className="mm-soul-price mt-6 flex items-center gap-4 rounded-2xl border border-gold/30 p-5">
              <Gem className="h-7 w-7 shrink-0 text-gold" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="t-card text-ivory">Conexão de Almas</p>
                <p className="t-caption mt-0.5 text-lavender">Leitura avulsa por vínculo · também disponível sem leitura individual</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="t-h3 text-ivory">R$ 9,90</p>
                <p className="t-caption text-lavender">por vínculo</p>
              </div>
            </div>
            <Button variant="outline" className="mt-4" asChild>
              <Link to="/calcular">Começar pela minha matriz <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </Reveal>
        </div>
      </Section>

      <Section id="oraculo">
        <div className="mm-landing-oracle-feature rounded-2xl border p-5 sm:p-10 lg:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
            <Reveal>
              <p className="t-eyebrow text-gold">Seu Oráculo · Direções para sua jornada</p>
              <h2 className="t-h2 mt-3 text-ivory"><StaggerWords>Suas perguntas. Sua matriz. <em className="editorial-accent">Novos caminhos.</em></StaggerWords></h2>
              <p className="t-lead mt-5 text-lavender">E se você pudesse olhar para suas dúvidas mais pessoais através das energias que compõem sua matriz?</p>
              <p className="t-body mt-4 text-lavender">Da carreira aos relacionamentos, do propósito aos padrões que se repetem: Seu Oráculo foi pensado para transformar o simbolismo do seu mapa em perspectivas e reflexões que fazem sentido para o momento que você está vivendo.</p>
              <p className="t-body mt-4 text-ivory">Não são respostas prontas sobre o futuro. São novas formas de compreender suas possibilidades e escolher seus próximos passos.</p>
              <Button className="mt-7" asChild><Link to="/calcular">Descobrir minha matriz <ArrowRight/></Link></Button>
              <p className="t-caption mt-3 text-lavender">Consultas personalizadas dependem da matriz salva, do acesso e das fichas editoriais disponíveis.</p>
            </Reveal>
            <Reveal delay={.12}>
              <div className="mm-landing-oracle-preview">
                <div className="flex items-center gap-3"><LogoSymbol className="h-9 w-9 text-gold"/><div><p className="t-card text-ivory">Seu Oráculo</p><p className="t-caption text-lavender">Explore exemplos de perguntas</p></div></div>
                <div className="mm-landing-oracle-presence flex justify-center" aria-hidden="true"><OraclePresence size={124}/></div>
                <div className="mm-landing-oracle-topics" role="group" aria-label="Temas para consultar o Oráculo">
                  {ORACLE_QUESTIONS.map((q,i)=><button type="button" key={q.category} aria-pressed={i===oracleQuestion} onClick={()=>setOracleQuestion(i)}>{q.category}</button>)}
                </div>
                <div className="mm-landing-oracle-question mm-oracle-example-active" aria-live="polite"><p className="t-caption text-gold">Sua pergunta</p><p className="t-card mt-2 text-ivory">{ORACLE_QUESTIONS[oracleQuestion]!.question}</p></div>
                <div className="mm-landing-oracle-composer mt-3"><span>Uma perspectiva a partir da sua matriz</span><ArrowRight className="h-4 w-4 shrink-0 text-gold"/></div>
                <p className="t-caption mt-3 text-lavender">Demonstração de perguntas. Nenhuma consulta é enviada nesta prévia.</p>
              </div>
            </Reveal>
          </div>
        </div>
      </Section>

      <Section id="templo-interior">
        <Reveal>
          <p className="t-eyebrow text-gold">Templo Interior · Integração das energias</p>
          <h2 className="t-h2 mt-3 text-ivory"><StaggerWords>Mais do que conhecer sua energia. <em className="editorial-accent">Viver a conexão com ela.</em></StaggerWords></h2>
          <p className="t-lead mt-4 max-w-3xl text-lavender">Sua matriz não precisa terminar na leitura. O Templo Interior é o espaço de transformar a descoberta em vivência, explorando práticas contemplativas relacionadas às energias do seu mapa.</p>
          <div className="mt-8"><TemplePreview energy={demo.positions.E}/></div>
          <p className="t-caption mt-5 text-lavender">Práticas disponibilizadas conforme a publicação do acervo editorial.</p>
        </Reveal>
      </Section>

      <Section id="diario">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <Reveal><div className="mm-galaxy-panel rounded-2xl p-6 sm:p-8"><div className="mm-landing-journal-preview"><div className="flex items-center gap-2 text-gold"><PenLine className="h-4 w-4"/><span className="t-eyebrow">Nova página</span></div><p className="t-card mt-4 text-ivory">O que está vivo em você hoje?</p><div className="mm-landing-paper-lines mt-3"/><span className="t-caption mt-3 block text-lavender">Prévia do espaço de escrita</span></div></div></Reveal>
          <Reveal><p className="t-eyebrow text-gold">Meu Diário</p><h2 className="t-h2 mt-3 text-ivory"><StaggerWords>As páginas <em className="editorial-accent">da sua história.</em></StaggerWords></h2><p className="t-body mt-4 text-lavender">Um espaço pessoal para escrever, guardar reflexões e acompanhar as descobertas que deseja levar consigo.</p></Reveal>
        </div>
      </Section>

      {/* 9: Jornadas — 3 produtos de compra única */}
      <Section id="planos">
        <Reveal>
          <div className="text-center">
            <p className="t-eyebrow text-gold">Jornadas</p>
            <h2 className="t-h2 mt-3 text-ivory"><StaggerWords>Descobrir <em className="editorial-accent">· Compreender · Integrar.</em></StaggerWords></h2>
            <p className="t-body mx-auto mt-4 max-w-2xl text-lavender">
              Visualize gratuitamente as 32 posições da sua matriz. Depois, escolha a profundidade da sua leitura: pagamento único, acesso permanente, e cada nível contempla o anterior.
            </p>
          </div>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {[
              {
                id: 'matriz', pillar: 'Descobrir', name: 'Minha Matriz Completa', cents: 3990,
                copy: 'Conheça o universo que existe em você.',
                items: ['Interpretação completa das 32 casas', 'Essência, talentos e propósitos', 'Canais do amor, dinheiro e linhagens', 'Bagagem kármica e chakras'],
              },
              {
                id: 'essencia', pillar: 'Compreender', name: 'Minha Essência', cents: 7990, badge: 'Mais escolhida',
                copy: 'Descubra como todas as partes de você se conectam.',
                items: ['Tudo da Minha Matriz Completa', 'Leitura integrada e cruzamentos', 'Memórias da Alma completas', '10 créditos do Oráculo'],
              },
              {
                id: 'jornada', pillar: 'Integrar', name: 'Minha Jornada', cents: 14990,
                copy: 'Sua Matriz encontra a história que você viveu.',
                items: ['Tudo da Minha Essência', 'Entrevista e linha do tempo pessoal', 'As 16 Mesas da Vida', '30 créditos + 1 Conexão de Almas'],
              },
            ].map((p) => (
              <TiltCard key={p.id} className="h-full">
              <div className={`mm-galaxy-panel flex h-full flex-col rounded-2xl border border-line p-6${p.badge ? ' mm-plan-featured mm-glass-panel mm-border-flow' : ''}`}>
                <div className="flex items-center justify-between">
                  <p className="t-eyebrow text-gold">{p.pillar}</p>
                  {p.badge && <span className="t-caption rounded-full border border-gold/40 px-2 py-0.5 text-gold">{p.badge}</span>}
                </div>
                <h3 className="t-card mt-2 text-ivory">{p.name}</h3>
                <p className="t-caption mt-1 text-lavender">{p.copy}</p>
                <p className="t-h3 mt-4 text-ivory">
                  {(p.cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </p>
                <p className="t-caption text-lavender/70">pagamento único · acesso permanente</p>
                <ul className="t-body mt-4 flex-1 list-inside list-disc space-y-2 text-lavender">
                  {p.items.map((i) => <li key={i}>{i}</li>)}
                </ul>
                <Button className="mt-6" variant={p.id === 'essencia' ? 'default' : 'outline'} asChild>
                  <Link to="/calcular">Começar pela matriz <ArrowRight className="h-4 w-4" /></Link>
                </Button>
              </div>
              </TiltCard>
            ))}
          </div>
        </Reveal>
      </Section>

      {/* 9b: Assinatura Meu Universo — continuidade, não um quarto nível */}
      <Section id="meu-universo">
        <Reveal>
          <div className="mm-galaxy-panel mm-border-flow rounded-2xl p-8 lg:p-12">
            <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
              <div>
                <p className="t-eyebrow text-lavender">Meu Universo · assinatura</p>
                <h2 className="t-h2 mt-3 text-ivory"><StaggerWords>A descoberta é apenas <em className="editorial-accent">o começo.</em></StaggerWords></h2>
                <p className="t-body mt-4 max-w-xl text-lavender">
                  Existem perguntas que surgem com o tempo, conexões que despertam novos
                  sentimentos e ciclos que convidam você a olhar para dentro. Consulte seu
                  Oráculo, explore novas conexões e encontre práticas para integrar seus
                  aprendizados à vida. Sua jornada continua.
                </p>
                <ul className="t-body mt-5 grid list-inside list-disc gap-1 text-lavender sm:grid-cols-2">
                  <li>30 créditos mensais do Oráculo</li>
                  <li>Uma Conexão de Almas por mês</li>
                  <li>Catálogo exclusivo do Templo Interior</li>
                  <li>Conteúdos arquetípicos aprofundados</li>
                </ul>
                <p className="t-caption mt-4 text-lavender/70">
                  Disponível para quem possui uma leitura individual. Renovação mensal,
                  cancele quando quiser. Suas compras permanentes permanecem.
                </p>
              </div>
              <div className="text-center lg:pr-4">
                <p className="t-h2 text-ivory">R$ 29,90</p>
                <p className="t-caption text-lavender">por mês</p>
                <Button className="mt-5" size="lg" variant="outline" asChild>
                  <Link to="/calcular">Conhecer <ArrowRight className="h-4 w-4" /></Link>
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </Section>

      {/* 10+11: FAQ */}
      <Section id="faq" className="mm-landing-faq">
        <Reveal>
          <div className="mm-faq-header text-center"><p className="t-eyebrow text-gold">Perguntas frequentes</p>
          <h2 className="t-h2 mt-3 text-ivory"><StaggerWords>Antes de começar, <em className="editorial-accent">suas perguntas.</em></StaggerWords></h2><p className="t-body mt-4 text-lavender">Conheça os primeiros passos da sua jornada.</p></div>
          <Accordion type="single" collapsible className="mm-faq-list mt-8">
            {[
              ['Posso começar sem pagar?', 'Sim. O cálculo e a visualização da matriz são gratuitos. As leituras aprofundadas e experiências adicionais possuem acessos próprios.'],
              ['Preciso criar uma conta para calcular?', 'Não. Você pode calcular e visualizar sua matriz antes de criar uma conta.'],
              ['A Conexão de Almas está incluída no cálculo gratuito?', 'Não. É uma leitura adicional por vínculo, disponível para quem adquire uma leitura individual paga.'],
              ['Preciso conhecer tarot ou numerologia?', 'Não. Você pode começar pelo mapa demonstrativo e explorar os significados no seu ritmo.'],
              ['É previsão do futuro?', 'Não. A plataforma oferece interpretação simbólica e reflexão. Não oferece previsão factual, diagnóstico ou terapia clínica.'],
              ['Como minha matriz é calculada?', 'A partir da sua data de nascimento, seguindo as regras da metodologia da Matriz do Destino. A personalização das leituras superiores considera as informações que você autorizar.'],
              ['Como funciona o Meu Diário?', 'O Diário é vinculado à sua conta. Você pode escrever e consultar suas páginas pessoais após entrar.'],
              ['E se eu não me identificar com uma leitura?', 'A leitura é uma possibilidade de identificação, não uma definição. Você pode discordar, registrar sua percepção e seguir.'],
            ].map(([q, a]) => (
              <AccordionItem key={q} value={q} className="mm-faq-item">
                <AccordionTrigger className="mm-faq-trigger"><span>{q}</span></AccordionTrigger>
                <AccordionContent className="mm-faq-answer">{a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </Section>

      {/* 12: Encerramento */}
      <Section className="text-center">
        <Reveal>
          <LogoSymbol className="mx-auto h-14 w-14 text-gold" draw />
          <h2 className="t-quote mt-6 text-ivory">O caminho de <em className="editorial-accent">volta a si.</em></h2>
          <p className="t-lead mx-auto mt-5 max-w-lg text-lavender">Você não precisa ter todas as respostas para começar. Basta a sua data de nascimento.</p>
          <div className="mt-8 flex justify-center">
            <Button size="lg" asChild>
              <Link to="/calcular">Descobrir minha matriz gratuitamente<ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
          <p className="t-caption mt-6 text-lavender/60">Descobrir · Compreender · Integrar</p>
        </Reveal>
      </Section>
    </div>
  );
}
