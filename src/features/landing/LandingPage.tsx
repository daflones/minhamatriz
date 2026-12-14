import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { EssenceOrb, MemoryPortal, CycleOrbit, OraclePresence } from '@/components/geometria';
import { ArrowRight, ChevronRight, CalendarDays, BookOpen, PenLine } from 'lucide-react';
import { useMemo } from 'react';
import {
  computeNatalMatrix, parseBirthDate, arcanaById, arcanaRoman,
} from '@domain/index';
import { MatrixDiagram } from '@/components/domain/MatrixDiagram';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/primitives';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { InstitutionalArtwork } from './InstitutionalArtwork';
import { ArchetypeCardFrame } from '@/features/modules/ArchetypeGallery';

/** Data do mapa demonstrativo — identificada como exemplo, não dado real. */
const DEMO_BIRTH = '1987-10-06';

function Section({ children, className = '', id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`mx-auto w-full max-w-[76rem] px-4 py-14 lg:py-20 lg:px-6 ${className}`}>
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

  return (
    <div className="mm-landing overflow-hidden">
      {/* 1 — Hero */}
      <Section className="grid min-w-0 items-center gap-8 lg:min-h-[min(44rem,85vh)] lg:grid-cols-[1fr_1fr] lg:gap-16">
        <Reveal>
          <p className="t-eyebrow text-gold">Matriz do Destino · 22 energias arquetípicas</p>
          <h1 className="t-display mt-4 text-ivory">
            Existe mais <em className="editorial-accent">em você.</em>
          </h1>
          <p className="t-lead mt-6 max-w-xl text-lavender">
            Sua data de nascimento é o início de uma jornada interior. Conheça o simbolismo de suas energias, talentos, propósitos, conexões e ciclos.
          </p>
          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap">
            <Button size="lg" asChild>
              <Link to="/calcular">
                Descobrir minha matriz grátis
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="#matriz">Ver como funciona</a>
            </Button>
          </div>
          <p className="t-caption mt-4 text-lavender">Comece pelo cálculo gratuito. Aprofunde sua jornada no seu ritmo.</p>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="mx-auto w-full max-w-[30rem]"><InstitutionalArtwork kind="portal" /></div>
        </Reveal>
      </Section>

      <div className="mm-landing-strip flex flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 py-5 text-center">
        {["Descobrir", "Compreender", "Integrar"].map((word) => <span key={word} className="t-eyebrow text-gold"><span aria-hidden="true" className="mr-2">✧</span>{word}</span>)}
      </div>

      {/* 2 — Diagrama demonstrativo interativo */}
      <Section id="matriz">
        <Reveal>
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <p className="t-eyebrow text-gold">Mapa demonstrativo</p>
              <h2 className="t-h2 mt-3 text-ivory">Uma data. Um universo de <em className="editorial-accent">significados.</em></h2>
              <p className="t-body mt-4 text-lavender">
                Inspirada na numerologia e nas 22 energias arquetípicas, a Matriz do Destino é um mapa simbólico de diferentes dimensões da sua vida. Explore este exemplo, calculado para 06/10/1987.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  ['Essência', demo.positions.E],
                  ['Personalidade', demo.positions.A],
                  ['Bagagem kármica', demo.positions.D],
                  ['Propósito universal', demo.purposes.universal],
                ].map(([label, v]) => (
                  <li key={label as string} className="flex items-center gap-3">
                    <span className="t-matrix-number flex h-9 w-9 items-center justify-center rounded-full border border-gold/50 text-gold">{v}</span>
                    <span className="t-ui text-ivory">{label}</span>
                    <span className="t-caption text-lavender">{arcanaRoman(v as number)} — {arcanaById(v as number).name}</span>
                  </li>
                ))}
              </ul>
              <Button className="mt-8" asChild>
                <Link to="/calcular">Calcular a minha<ChevronRight className="h-4 w-4" /></Link>
              </Button>
            </div>
            <div className="mm-map-panel rounded-2xl border p-3 sm:p-6">
              <MatrixDiagram positions={demo.positions} wheelIntervals={demo.wheelIntervals} reveal />
              <p className="t-caption mt-2 text-center text-lavender/70">Exemplo — não é a sua matriz.</p>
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
              {title:'Integrar',text:'Escolha como aprofundar suas reflexões e descobertas.',Icon:PenLine},
            ].map(({title,text,Icon},i)=><div key={title} className="mm-landing-process-step"><div className="flex items-center gap-3 text-gold"><Icon className="h-5 w-5"/><span className="t-eyebrow">0{i+1}</span></div><h3 className="t-h3 mt-3 text-ivory">{title}</h3><p className="t-body mt-2 text-lavender">{text}</p></div>)}
          </div>
        </Reveal>
      </Section>

      {/* 3 — Significado das áreas */}
      <Section id="como-funciona">
        <Reveal>
          <p className="t-eyebrow text-gold">O que você descobre</p>
          <h2 className="t-h2 mt-3 text-ivory">O universo que <em className="editorial-accent">habita em você.</em></h2>
          <div className="mt-10 grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Essência e personalidade', 'Explore sua forma de ser, de se expressar e de se perceber.'],
              ['Talentos e vocação', 'Dons naturais, habilidades e potenciais profissionais.'],
              ['Propósitos', 'Pessoal, social e universal — em fases da vida.'],
              ['Amor e dinheiro', 'Padrões afetivos e relação com recursos materiais.'],
              ['Ancestralidade', 'Tarefas, presentes e padrões das linhagens.'],
              ['Ciclos da vida', '16 capítulos de cinco energias, dos 0 aos 80 anos.'],
            ].map(([t, d], i) => (
              <div key={t} className={`mm-galaxy-panel relative flex flex-col justify-end overflow-hidden rounded-2xl p-6 ${i === 0 ? "min-h-[18rem] lg:row-span-2" : "min-h-[10rem]"}`}>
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
          <Reveal><div className="mm-landing-collection" aria-hidden="true">{[22,1,2].map((n,i)=><div key={n} className="mm-landing-card" data-position={i}><ArchetypeCardFrame number={n}/></div>)}</div></Reveal>
          <Reveal><p className="t-eyebrow text-gold">Conexão Arquetípica</p><h2 className="t-h2 mt-3 text-ivory">As 22 faces <em className="editorial-accent">da alma.</em></h2><p className="t-body mt-4 text-lavender">Explore a coleção de 22 perfis universais das energias — quatro manifestações artísticas por energia, 1750 e 2026 — suas expressões de luz, sombra e potencial.</p><p className="t-caption mt-3 text-lavender">Ilustrações e conteúdos editoriais em preparação.</p><Button variant="outline" className="mt-6" asChild><Link to="/arquetipos">Conhecer a coleção <ArrowRight className="h-4 w-4"/></Link></Button></Reveal>
        </div>
      </Section>

      {/* 4 — Três níveis */}
      <Section id="leituras">
        <Reveal>
          <p className="t-eyebrow text-gold">Três níveis de leitura</p>
          <h2 className="t-h2 mt-3 text-ivory">O mapa é apenas <em className="editorial-accent">o começo.</em></h2>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {[
              ['Minha Matriz Completa', 'Explore o significado de suas energias, talentos, propósitos, canais e ciclos em uma leitura completa.', '01 · Descobrir'],
              ['Minha Essência', 'Tudo em você está conectado. Explore como suas energias se relacionam e os significados que surgem dessa integração.', '02 · Compreender'],
              ['Minha Jornada', 'Nenhuma história é igual à sua. Conecte as energias da sua matriz às experiências que você escolher compartilhar.', '03 · Integrar'],
            ].map(([t, d, tag]) => (
              <div key={t} className="mm-galaxy-panel relative flex flex-col items-center overflow-hidden rounded-t-[6rem] rounded-b-2xl p-7 pt-12 text-center">
                <div className="mb-5 flex justify-center" aria-hidden="true">{tag.startsWith("01") ? <EssenceOrb size={108} variant="mini" /> : tag.startsWith("02") ? <EssenceOrb size={108} /> : <MemoryPortal size={108} variant="depth" />}</div>
                <p className="t-eyebrow text-[0.65rem] text-gold">{tag}</p>
                <h3 className="t-card mt-2 text-ivory">{t}</h3>
                <p className="t-body mt-3 flex-1 text-lavender">{d}</p>
                <Button variant="outline" size="sm" className="mt-6" asChild><a href="#planos">Conhecer os acessos <ChevronRight className="h-4 w-4" /></a></Button>
              </div>
            ))}
          </div>
        </Reveal>
      </Section>

      <div className="mm-landing-divider mx-auto max-w-[76rem]" aria-hidden="true" />
      {/* 5+6 — Memórias + Roda */}
      <Section id="experiencias">
        <div className="grid gap-10 lg:grid-cols-2">
          <Reveal>
            <div className="mb-6"><InstitutionalArtwork kind="memory" /></div>
            <p className="t-eyebrow text-gold">Memórias da Alma</p>
            <h2 className="t-h2 mt-3 text-ivory">Histórias que <em className="editorial-accent">atravessam o tempo.</em></h2>
            <p className="t-body mt-4 text-lavender">
              Três energias compõem a chave kármica da sua matriz. Explore narrativas arquetípicas sobre memórias, aprendizados e possibilidades de integração.
            </p>
          </Reveal>
          <Reveal>
            <div className="mb-4 flex justify-center rounded-2xl border border-gold/15 bg-plum-deep/20" aria-hidden="true"><CycleOrbit size={168} /></div>
            <p className="t-eyebrow text-gold">Roda da Vida</p>
            <h2 className="t-h2 mt-3 text-ivory">Cada ciclo, <em className="editorial-accent">uma descoberta.</em></h2>
            <p className="t-body mt-4 text-lavender">
              A cada cinco anos, uma mesa de energias orienta reflexões sobre passado,
              presente e preparação para o futuro — sem previsão de eventos.
            </p>
            <div className="mt-6 flex gap-2">
              {demo.chapters[0].values.map((v, i) => (
                <span key={i} className="t-matrix-number flex h-10 w-10 items-center justify-center rounded-lg border border-line-strong text-ivory">{v}</span>
              ))}
            </div>
          </Reveal>
        </div>
      </Section>

      {/* 7+8 — Compatibilidade + práticas */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-2">
          <Reveal>
            <div className="mb-6"><InstitutionalArtwork kind="encounter" /></div>
            <p className="t-eyebrow text-gold">Conexão de Almas</p>
            <h2 className="t-h2 mt-3 text-ivory">Entre bilhões de pessoas, <em className="editorial-accent">nossos caminhos se cruzaram.</em></h2>
            <p className="t-body mt-4 text-lavender">
              Duas histórias, uma energia compartilhada. Explore o simbolismo dos encontros amorosos, familiares e de amizade. Conexão de Almas é uma leitura adicional por vínculo, exclusiva para quem adquire uma leitura individual paga.
            </p>
          </Reveal>
          <Reveal>
            <div className="mb-4 flex justify-center rounded-2xl border border-gold/15 bg-plum-deep/20" aria-hidden="true"><OraclePresence size={168} /></div>
            <p className="t-eyebrow text-gold">Seu Oráculo</p>
            <h2 className="t-h2 mt-3 text-ivory">Um espaço para <em className="editorial-accent">suas perguntas.</em></h2>
            <p className="t-body mt-4 text-lavender">
              Explore novos significados na sua Matriz, reflita sobre suas experiências e encontre novas perspectivas para sua jornada.
            </p>
          </Reveal>
        </div>
      </Section>

      <Section>
        <div className="grid gap-8 lg:grid-cols-2">
          <Reveal><div className="mm-galaxy-panel h-full rounded-2xl p-7"><div className="mm-landing-journal-preview mb-6" aria-hidden="true"><div className="flex items-center gap-2 text-gold"><PenLine className="h-4 w-4"/><span className="t-eyebrow">Nova página</span></div><p className="t-card mt-4 text-ivory">O que está vivo em você hoje?</p><div className="mm-landing-paper-lines mt-3"/><span className="t-caption mt-3 block text-lavender">Prévia do espaço de escrita</span></div><p className="t-eyebrow text-gold">Meu Diário</p><h2 className="t-h2 mt-3 text-ivory">As páginas <em className="editorial-accent">da sua história.</em></h2><p className="t-body mt-4 text-lavender">Um espaço pessoal para escrever, guardar reflexões e acompanhar suas próprias descobertas.</p></div></Reveal>
          <Reveal><div className="mm-galaxy-panel h-full rounded-2xl p-7"><div className="mb-5 flex justify-center" aria-hidden="true"><MemoryPortal size={140} variant="depth" speed={0.55} /></div><p className="t-eyebrow text-gold">Templo Interior</p><h2 className="t-h2 mt-3 text-ivory">O caminho <em className="editorial-accent">de volta a si.</em></h2><p className="t-body mt-4 text-lavender">Um espaço de presença e integração, com práticas contemplativas, meditações, mantras e afirmações.</p></div></Reveal>
        </div>
      </Section>
      {/* 9 — Planos */}
      <Section id="planos">
        <Reveal>
          <div className="mm-galaxy-panel rounded-2xl p-8 text-center">
            <p className="t-eyebrow text-gold">Planos</p>
            <h2 className="t-h2 mt-3 text-ivory">Comece <em className="editorial-accent">gratuitamente.</em></h2>
            <p className="t-body mx-auto mt-4 max-w-2xl text-lavender">
              O cálculo e a visualização completa da sua matriz são gratuitos.
              Leituras aprofundadas e experiências personalizadas são adquiridas
              separadamente — preços serão confirmados antes do lançamento comercial.
            </p>
            <Button className="mt-6" variant="outline" asChild>
              <Link to="/planos">Conhecer opções de acesso</Link>
            </Button>
          </div>
        </Reveal>
      </Section>

      {/* 10+11 — FAQ */}
      <Section>
        <Reveal>
          <p className="t-eyebrow text-gold">Perguntas frequentes</p>
          <h2 className="t-h2 mt-3 text-ivory">Antes de começar, <em className="editorial-accent">suas perguntas.</em></h2>
          <Accordion type="single" collapsible className="mt-8 max-w-3xl">
            {[
              ['Posso começar sem pagar?', 'Sim. O cálculo e a visualização da matriz são gratuitos. As leituras aprofundadas e experiências adicionais possuem acessos próprios.'],
              ['Preciso conhecer tarot ou numerologia?', 'Não. Você pode começar pelo mapa demonstrativo e explorar os significados no seu ritmo.'],
              ['É previsão do futuro?', 'Não. A plataforma oferece interpretação simbólica e reflexão — não previsão factual, diagnóstico ou terapia clínica.'],
              ['Como minha matriz é calculada?', 'A partir da sua data de nascimento, seguindo as regras da metodologia da Matriz do Destino. A personalização das leituras superiores considera as informações que você autorizar.'],
              ['Como funciona o Meu Diário?', 'O Diário é vinculado à sua conta. Você pode escrever e consultar suas páginas pessoais após entrar.'],
              ['E se eu não me identificar com uma leitura?', 'A leitura é uma possibilidade de identificação, não uma definição. Você pode discordar, registrar sua percepção e seguir.'],
            ].map(([q, a]) => (
              <AccordionItem key={q} value={q}>
                <AccordionTrigger>{q}</AccordionTrigger>
                <AccordionContent>{a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </Section>

      {/* 12 — Encerramento */}
      <Section className="text-center">
        <Reveal>
          <LogoSymbol className="mx-auto h-14 w-14 text-gold" />
          <h2 className="t-quote mt-6 text-ivory">O caminho de <em className="editorial-accent">volta a si.</em></h2>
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
