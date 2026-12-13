import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import {
  computeNatalMatrix, parseBirthDate, arcanaById, arcanaRoman,
} from '@domain/index';
import { MatrixDiagram } from '@/components/domain/MatrixDiagram';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/primitives';
import { LogoSymbol } from '@/components/brand/LogoSymbol';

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
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function LandingPage() {
  const demo = useMemo(() => computeNatalMatrix(parseBirthDate(DEMO_BIRTH)), []);

  return (
    <div>
      {/* 1 — Hero */}
      <Section className="grid items-center gap-10 lg:grid-cols-2">
        <Reveal>
          <p className="t-eyebrow text-gold">Autoconhecimento · Espiritualidade · Evolução</p>
          <h1 className="t-display mt-4 text-ivory">
            Existe mais <em className="editorial-accent">em você.</em>
          </h1>
          <p className="t-lead mt-6 max-w-xl text-lavender">
            Acesse os códigos da sua alma, compreenda seus ciclos e ative o seu
            verdadeiro potencial com a Minha Matriz — a partir da sua data de nascimento.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link to="/calcular">
                Descobrir minha matriz gratuitamente
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="#como-funciona">Ver como funciona</a>
            </Button>
          </div>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="relative mx-auto aspect-square w-full max-w-md">
            <div className="absolute inset-0 rounded-full bg-plum/30 blur-3xl" aria-hidden="true" />
            {/* Arte conceitual: geometria própria da marca (lua + lótus estilizado) */}
            <svg viewBox="0 0 200 200" className="relative h-full w-full" role="img" aria-label="Ilustração: mulher contemplando a lua sobre o lótus (arte conceitual)">
              <circle cx="100" cy="88" r="62" fill="#49354F" />
              <path d="M100 26 a62 62 0 0 1 0 124 a50 50 0 0 0 0-124Z" fill="#F2EBDD" opacity="0.9" />
              <g fill="#BCA174">
                <path d="M100 132c-3-14-9-24-18-30 10-2 16-8 18-16 2 8 8 14 18 16-9 6-15 16-18 30Z" />
                <path d="M74 150c8-10 18-15 26-15s18 5 26 15c-8 10-18 15-26 15s-18-5-26-15Z" opacity="0.9" />
                <path d="M60 142c6-8 13-12 19-12 2 12-5 20-19 12Z" opacity="0.75" />
                <path d="M140 142c-6-8-13-12-19-12-2 12 5 20 19 12Z" opacity="0.75" />
              </g>
            </svg>
          </div>
        </Reveal>
      </Section>

      {/* 2 — Diagrama demonstrativo interativo */}
      <Section>
        <Reveal>
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <p className="t-eyebrow text-gold">Mapa demonstrativo</p>
              <h2 className="t-h2 mt-3 text-ivory">Um mapa vivo da <em className="editorial-accent">sua essência.</em></h2>
              <p className="t-body mt-4 text-lavender">
                Exemplo calculado com a data 06/10/1987. São 32 posições determinísticas:
                personalidade, talentos, bagagem, propósitos, canais e a roda dos 0 aos 80 anos.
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
            <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-4">
              <MatrixDiagram positions={demo.positions} wheelIntervals={demo.wheelIntervals} reveal />
              <p className="t-caption mt-2 text-center text-lavender/70">Exemplo — não é a sua matriz.</p>
            </div>
          </div>
        </Reveal>
      </Section>

      {/* 3 — Significado das áreas */}
      <Section id="como-funciona">
        <Reveal>
          <p className="t-eyebrow text-gold">O que você descobre</p>
          <h2 className="t-h2 mt-3 text-ivory">Entre a <em className="editorial-accent">luz</em> e a sombra, o caminho de volta a si.</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Essência e personalidade', 'Quem você é por dentro e como o mundo te vê.'],
              ['Talentos e vocação', 'Dons naturais, habilidades e potenciais profissionais.'],
              ['Propósitos', 'Pessoal, social e universal — em fases da vida.'],
              ['Amor e dinheiro', 'Padrões afetivos e relação com recursos materiais.'],
              ['Ancestralidade', 'Tarefas, presentes e padrões das linhagens.'],
              ['Ciclos da vida', '16 capítulos de cinco energias, dos 0 aos 80 anos.'],
            ].map(([t, d]) => (
              <div key={t} className="rounded-xl border border-line bg-plum-deep/60 p-5">
                <h3 className="t-card text-ivory">{t}</h3>
                <p className="t-body mt-2 text-lavender">{d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </Section>

      {/* 4 — Três níveis */}
      <Section>
        <Reveal>
          <p className="t-eyebrow text-gold">Três níveis de leitura</p>
          <h2 className="t-h2 mt-3 text-ivory">Do mapa à <em className="editorial-accent">sua história.</em></h2>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {[
              ['Minha Matriz', 'Leitura tradicional completa: as 32 posições, propósitos, canais e ciclos — base editorial revisada, sem IA.', 'Nível 1'],
              ['Minha Essência', 'IA que cruza as posições da sua matriz com a base editorial publicada: sínteses, contrastes e recursos de integração.', 'Nível 2'],
              ['Minha Jornada', 'Tudo da Essência, acrescentando a sua história — somente com o que você escolher compartilhar.', 'Nível 3'],
            ].map(([t, d, tag]) => (
              <div key={t} className="flex flex-col rounded-2xl border border-line bg-plum-deep/60 p-6">
                <p className="t-eyebrow text-[0.65rem] text-gold">{tag}</p>
                <h3 className="t-card mt-2 text-ivory">{t}</h3>
                <p className="t-body mt-3 flex-1 text-lavender">{d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </Section>

      {/* 5+6 — Memórias + Roda */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-2">
          <Reveal>
            <p className="t-eyebrow text-gold">Memórias da Alma</p>
            <h2 className="t-h2 mt-3 text-ivory">A bagagem que <em className="editorial-accent">você carrega.</em></h2>
            <p className="t-body mt-4 text-lavender">
              Três energias — J, S e D — formam a chave kármica da sua matriz e
              apontam para um dos 26 programas simbólicos de aprendizado. Narrativas
              arquetípicas de possibilidade, nunca sentenças.
            </p>
          </Reveal>
          <Reveal>
            <p className="t-eyebrow text-gold">Roda da Vida</p>
            <h2 className="t-h2 mt-3 text-ivory">Dezesseis capítulos de <em className="editorial-accent">cinco energias.</em></h2>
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
            <p className="t-eyebrow text-gold">Nossa Conexão</p>
            <h2 className="t-h2 mt-3 text-ivory">O que <em className="editorial-accent">une vocês.</em></h2>
            <p className="t-body mt-4 text-lavender">
              Duas matrizes se sobrepõem e revelam a essência do vínculo, o retrato
              em conjunto, a essência superior e a bagagem compartilhada — para
              relações amorosas, familiares, amizades ou sociedades.
            </p>
          </Reveal>
          <Reveal>
            <p className="t-eyebrow text-gold">Templo Interior</p>
            <h2 className="t-h2 mt-3 text-ivory">Práticas para <em className="editorial-accent">integrar.</em></h2>
            <p className="t-body mt-4 text-lavender">
              Meditações, mantras, afirmações e a Conexão Arquetípica com os 22
              perfis universais das energias — quatro manifestações artísticas
              por energia, 1750 e 2026.
            </p>
          </Reveal>
        </div>
      </Section>

      {/* 9 — Planos */}
      <Section id="planos">
        <Reveal>
          <div className="rounded-2xl border border-line bg-plum-deep/60 p-8 text-center">
            <p className="t-eyebrow text-gold">Planos</p>
            <h2 className="t-h2 mt-3 text-ivory">Comece <em className="editorial-accent">gratuitamente.</em></h2>
            <p className="t-body mx-auto mt-4 max-w-2xl text-lavender">
              O cálculo e a visualização completa da sua matriz são gratuitos.
              Leituras aprofundadas e experiências personalizadas são adquiridas
              separadamente — preços serão confirmados antes do lançamento comercial.
            </p>
            <Button className="mt-6" variant="outline" asChild>
              <Link to="/planos">Ver proposta de planos</Link>
            </Button>
          </div>
        </Reveal>
      </Section>

      {/* 10+11 — FAQ */}
      <Section>
        <Reveal>
          <p className="t-eyebrow text-gold">Perguntas frequentes</p>
          <h2 className="t-h2 mt-3 text-ivory">Limites do método, <em className="editorial-accent">com clareza.</em></h2>
          <Accordion type="single" collapsible className="mt-8 max-w-3xl">
            {[
              ['É previsão do futuro?', 'Não. A plataforma oferece interpretação simbólica e reflexão — não previsão factual, diagnóstico ou terapia clínica.'],
              ['A IA calcula minha matriz?', 'Nunca. A matriz é calculada por fórmulas determinísticas. A IA apenas contextualiza leituras nos níveis superiores, com o seu consentimento.'],
              ['Meus dados ficam privados?', 'Sim. Diário, histórico e relatos são privados, com consentimentos granulares, exportação e exclusão. Data de nascimento não aparece em URLs nem analytics.'],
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
          <p className="t-caption mt-6 text-lavender/60">Descubra · Cure · Expanda · Cocrie</p>
        </Reveal>
      </Section>
    </div>
  );
}
