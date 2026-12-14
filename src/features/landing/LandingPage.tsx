import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { EssenceOrb, MemoryPortal, CycleOrbit, OraclePresence } from '@/components/geometria';
import { ArrowRight, ChevronRight, CalendarDays, BookOpen, PenLine } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  computeNatalMatrix, parseBirthDate, arcanaById, arcanaRoman, houseByCode, type HouseCode,
} from '@domain/index';
import { MatrixDiagram } from '@/components/domain/MatrixDiagram';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/primitives';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { InstitutionalArtwork } from './InstitutionalArtwork';
import { ArchetypeCardFrame } from '@/features/modules/ArchetypeGallery';
import { TempleArtwork } from '@/features/modules/TempleArtwork';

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
  const [selectedHouse,setSelectedHouse] = useState<HouseCode>('E');
  const selectedDefinition = houseByCode(selectedHouse);
  const selectedEnergy = demo.positions[selectedHouse];

  return (
    <div className="mm-landing overflow-hidden">
      {/* 1 — Hero */}
      <Section className="mm-landing-hero grid min-w-0 items-center gap-8 lg:min-h-[min(44rem,85vh)] lg:grid-cols-[1fr_1fr] lg:gap-16">
        <Reveal>
          <p className="t-eyebrow text-gold">Matriz do Destino · 22 energias arquetípicas</p>
          <h1 className="t-display mt-4 text-ivory">
            Existe mais <em className="editorial-accent">em você.</em>
          </h1>
          <p className="t-lead mt-6 max-w-xl text-lavender">
            Por que certos padrões se repetem? Quais talentos você ainda não explorou? O que dá sentido às suas escolhas? A partir da sua data de nascimento, descubra uma nova perspectiva sobre si, suas relações e seus ciclos.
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
          <p className="t-caption mt-4 text-lavender">Cálculo gratuito · sem criar conta para começar.</p>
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
              <div className="mm-demo-choices mt-6" role="group" aria-label="Explore posições do mapa de exemplo">
                {([{label:'Essência',code:'E'},{label:'Personalidade',code:'A'},{label:'Bagagem kármica',code:'D'}] as const).map(({label,code})=>(
                  <button key={code} type="button" aria-pressed={selectedHouse===code} onClick={()=>setSelectedHouse(code)} className="mm-demo-choice">
                    <span className="t-matrix-number text-gold">{demo.positions[code]}</span><span>{label}</span>
                  </button>
                ))}
              </div>
              <div className="mm-demo-detail mt-4" aria-live="polite">
                <p className="t-eyebrow text-gold">Casa {selectedHouse} · {selectedDefinition.label}</p>
                <p className="t-h3 mt-2 text-ivory">{arcanaRoman(selectedEnergy)} — {arcanaById(selectedEnergy).name}</p>
                <p className="t-body mt-2 text-lavender">{selectedDefinition.meaning}</p>
                <p className="t-caption mt-3 text-lavender">Exemplo de posição, não uma interpretação pessoal.</p>
              </div>
              <Button className="mt-8" asChild>
                <Link to="/calcular">Calcular a minha<ChevronRight className="h-4 w-4" /></Link>
              </Button>
            </div>
            <div className="mm-map-panel rounded-2xl border p-3 sm:p-6">
              <MatrixDiagram positions={demo.positions} wheelIntervals={demo.wheelIntervals} selectedHouse={selectedHouse} onSelectHouse={setSelectedHouse} reveal />
              <p className="t-caption mt-2 text-center text-lavender/70">Mapa de exemplo · toque em uma posição para explorar.</p>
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
          <div className="mm-landing-discovery mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Essência e personalidade', 'Como você se percebe? Como se expressa no mundo? Explore essas duas dimensões da sua identidade.'],
              ['Talentos e vocação', 'Reflita sobre habilidades, interesses e possibilidades de expressão profissional.'],
              ['Propósitos', 'Pessoal, social e universal — em fases da vida.'],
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
          <Reveal><div className="mm-landing-collection" aria-hidden="true">{[22,1,2].map((n,i)=><div key={n} className="mm-landing-card" data-position={i}><ArchetypeCardFrame number={n}/></div>)}</div></Reveal>
          <Reveal><p className="t-eyebrow text-gold">Conexão Arquetípica</p><h2 className="t-h2 mt-3 text-ivory">As 22 faces <em className="editorial-accent">da alma.</em></h2><p className="t-body mt-4 text-lavender">Explore a coleção de 22 perfis universais das energias — quatro manifestações artísticas por energia, 1750 e 2026 — suas expressões de luz, sombra e potencial.</p><p className="t-caption mt-3 text-lavender">Ilustrações e conteúdos editoriais em preparação.</p><Button variant="outline" className="mt-6" asChild><Link to="/arquetipos">Conhecer a coleção <ArrowRight className="h-4 w-4"/></Link></Button></Reveal>
        </div>
      </Section>

      {/* 4 — Três níveis */}
      <Section id="leituras">
        <Reveal>
          <p className="t-eyebrow text-gold">Três níveis de leitura</p>
          <h2 className="t-h2 mt-3 text-ivory">O mapa é apenas <em className="editorial-accent">o começo.</em></h2>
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
            <div className="mm-landing-oracle-preview mb-6">
              <div className="flex items-center gap-3"><LogoSymbol className="h-8 w-8 text-gold"/><div><p className="t-card text-ivory">Seu Oráculo</p><p className="t-caption text-lavender">Prévia da experiência</p></div></div>
              <div className="mt-4 flex justify-center" aria-hidden="true"><OraclePresence size={112}/></div>
              <p className="t-caption mt-3 text-lavender">Perguntas que você pode explorar</p>
              <div className="mm-landing-oracle-question">Como funciona a Matriz do Destino?</div>
              <div className="mm-landing-oracle-question">Como posso explorar minha matriz?</div>
              <div className="mm-landing-oracle-composer mt-3">Converse com seu Oráculo…</div>
            </div>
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
          <Reveal><div className="mm-galaxy-panel h-full rounded-2xl p-7"><div className="mm-temple-art mb-5" data-kind="meditacao" aria-hidden="true"><TempleArtwork kind="meditacao"/></div><p className="t-eyebrow text-gold">Templo Interior</p><h2 className="t-h2 mt-3 text-ivory">O caminho <em className="editorial-accent">de volta a si.</em></h2><p className="t-body mt-4 text-lavender">Um espaço de presença e integração, com práticas contemplativas, meditações, mantras e afirmações.</p></div></Reveal>
        </div>
      </Section>
      {/* 9 — Planos */}
      <Section id="planos">
        <Reveal>
          <div className="mm-galaxy-panel rounded-2xl p-8 text-center">
            <p className="t-eyebrow text-gold">Planos</p>
            <h2 className="t-h2 mt-3 text-ivory">Comece <em className="editorial-accent">gratuitamente.</em></h2>
            <p className="t-body mx-auto mt-4 max-w-2xl text-lavender">
              Visualize gratuitamente as 32 posições da sua matriz, a Roda da Vida e os três propósitos. Depois, escolha o nível de leitura que fizer sentido para você.
            </p>
            <div className="mm-landing-access-grid mt-8 text-left">
              {[
                ['Cálculo gratuito','Seu mapa completo e prévias das posições.'],
                ['Minha Matriz Completa','Aprofundamento dos significados do mapa.'],
                ['Minha Essência','Integração simbólica das energias.'],
                ['Minha Jornada','Reflexões que relacionam o mapa à sua história.'],
              ].map(([title,description])=><div key={title}><p className="t-card text-ivory">{title}</p><p className="t-caption mt-2 text-lavender">{description}</p></div>)}
            </div>
            <p className="t-caption mt-5 text-lavender">Valores e condições dos acessos pagos serão confirmados no lançamento comercial.</p>
            <Button className="mt-6" size="lg" asChild><Link to="/calcular">Descobrir minha matriz grátis <ArrowRight className="h-4 w-4"/></Link></Button>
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
              ['Preciso criar uma conta para calcular?', 'Não. Você pode calcular e visualizar sua matriz antes de criar uma conta.'],
              ['A Conexão de Almas está incluída no cálculo gratuito?', 'Não. É uma leitura adicional por vínculo, disponível para quem adquire uma leitura individual paga.'],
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
