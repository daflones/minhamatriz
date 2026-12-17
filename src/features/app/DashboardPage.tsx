import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import { persistMatrix } from '@/features/matrix/matrix-persistence';
import {
  Sparkles, Grid3x3, CircleDot, Layers, HeartHandshake, BookOpenText,
  ScrollText, Orbit, PenLine, Crown, Lock, ArrowRight,
} from 'lucide-react';
import { arcanaById, arcanaRoman } from '@domain/index';
import { useMatrix } from '@/features/matrix/matrix-context';
import { useAuth } from '@/features/auth/auth-context';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { formatDateBR } from '@/lib/utils';
import { BrandEmblem } from '@/components/brand/BrandAtmosphere';
import { InstitutionalShare } from './InstitutionalShare';

/**
 * Meu Universo — hub pessoal com cartões reais que funcionam hoje
 * (matriz, ciclos, memórias, conexões) e estados honestos para módulos
 * dependentes de conteúdo/plano.
 */
export function DashboardPage() {
  const { result, birthDateIso } = useMatrix();
  const { user } = useAuth();

  // Save the surviving (post-auth) matrix snapshot to the account.
  useEffect(() => {
    if (user && result && birthDateIso) void persistMatrix(birthDateIso, result);
  }, [user, result, birthDateIso]);

  if (!result) {
    return (
      <EmptyState
        icon={<Sparkles className="h-8 w-8" />}
        title="Seu universo ainda não está desenhado"
        description="Calcule sua matriz para desbloquear seu espaço pessoal."
        action={<Button asChild><Link to="/calcular">Calcular gratuitamente</Link></Button>}
      />
    );
  }

  const essence = arcanaById(result.positions.E);
  const personality = arcanaById(result.positions.A);

  return (
    <div className="mm-universe flex flex-col gap-6">
      <header className="mm-editorial-panel mm-dashboard-hero relative isolate overflow-hidden rounded-2xl border p-6 sm:p-9" data-tilt={4}>
        <div className="min-w-0">
        <p className="t-eyebrow text-gold">Meu Universo</p>
        <h1 className="t-h1 mt-2 break-words text-ivory">
          {(user?.user_metadata?.display_name as string | undefined) ?? 'Existe mais em você.'}
        </h1>
        <p className="t-caption mt-2 text-lavender">
          {birthDateIso && `Matriz de ${formatDateBR(birthDateIso)} · `}
          Descobrir · Compreender · Integrar
        </p>
        <Button asChild variant="outline" size="sm" className="relative mt-4">
          <Link to="/app/matriz">Continuar minha jornada <ArrowRight className="h-4 w-4" /></Link>
        </Button>
        </div>
        <div className="mm-dashboard-emblem"><BrandEmblem contained /></div>
      </header>

      {/* Cartões de essência/personalidade com próprios dados */}
      <div className="grid gap-4 sm:grid-cols-2">
        <EssenceCard label="Sua essência" code="E" value={result.positions.E} name={essence.name} to="/app/matriz/casa/E" />
        <EssenceCard label="Sua personalidade" code="A" value={result.positions.A} name={personality.name} to="/app/matriz/casa/A" />
      </div>

      <section className="mm-universe-invitation mm-editorial-panel rounded-2xl border p-6 sm:p-8" data-tilt={5}>
        <div className="min-w-0"><p className="t-eyebrow text-gold">Um momento para si</p><h2 className="t-h2 mt-3 text-ivory">O que você deseja compreender hoje?</h2><p className="t-body mt-3 text-lavender">Seu Oráculo é um espaço para perguntas e reflexões.</p></div>
        <Button asChild variant="outline"><Link to="/app/oraculo">Conversar com meu Oráculo <ArrowRight /></Link></Button>
      </section>

      {/* Próximos passos */}
      <section className="mm-editorial-panel rounded-2xl border p-5" data-tilt={5}>
        <p className="t-eyebrow mb-4 text-gold">Próximos passos</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          <StepItem to="/app/matriz" icon={<Grid3x3 className="h-4 w-4" />} label="Explorar as 32 posições da matriz" />
          <StepItem to="/app/memorias" icon={<ScrollText className="h-4 w-4" />} label={`Descobrir sua bagagem kármica (${result.karmicKey.join('–')})`} />
          <StepItem to="/app/ciclos" icon={<CircleDot className="h-4 w-4" />} label="Abrir a Roda da Vida" />
          <StepItem to="/app/conexoes" icon={<HeartHandshake className="h-4 w-4" />} label="Criar sua primeira conexão" />
          <StepItem to="/app/diario" icon={<PenLine className="h-4 w-4" />} label="Escrever no diário da jornada" />
        </ul>
      </section>

      <section className="mm-editorial-panel rounded-2xl border p-6 flex flex-wrap items-center justify-between gap-4" data-tilt={4}>
        <div><p className="t-eyebrow text-gold">Um encontro comigo</p><h2 className="t-h3 mt-2 text-ivory">Leve um pouco deste universo com você.</h2><p className="t-caption mt-2 text-lavender">Uma mensagem institucional, sem informações da sua matriz.</p></div>
        <InstitutionalShare />
      </section>
      
      {/* Módulos */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ModuleCard to="/app/matriz" icon={<Grid3x3 className="h-5 w-5" />} title="Minha Matriz" desc="As 32 posições, propósitos, canais e chakras." available />
        <ModuleCard to="/app/ciclos" icon={<CircleDot className="h-5 w-5" />} title="Ciclos da Vida" desc="Roda 0–80 e os 16 capítulos de cinco energias." available />
        <ModuleCard to="/app/arquetipos" icon={<Layers className="h-5 w-5" />} title="Conexão Arquetípica" desc="As 22 energias e suas manifestações." available />
        <ModuleCard to="/app/templo" icon={<BookOpenText className="h-5 w-5" />} title="Templo Interior" desc="Meditações, mantras e práticas simbólicas." available />
        <ModuleCard to="/app/oraculo" icon={<Orbit className="h-5 w-5" />} title="Meu Oráculo" desc="Um espaço para perguntas, descobertas e reflexões. Requer acesso ativo." available={false} />
        <ModuleCard to="/app/planos" icon={<Crown className="h-5 w-5" />} title="Planos e leituras" desc="Essência, Jornada e leituras tradicionais." available={false} />
      </section>
    </div>
  );
}

function EssenceCard({ label, code, value, name, to }: { label: string; code: string; value: number; name: string; to: string }) {
  return (
    <Link to={to} className="mm-editorial-link group rounded-2xl border border-gold/25 bg-gold/5 p-5" data-tilt={7}>
      <p className="t-eyebrow text-gold">{label} · {code}</p>
      <div className="mt-3 flex items-center gap-4">
        <span className="t-matrix-number flex shrink-0 h-14 w-14 items-center justify-center rounded-full border-2 border-gold text-2xl text-ivory">{value}</span>
        <div>
          <p className="t-h3 text-ivory">{arcanaRoman(value)} — {name}</p>
          <p className="t-caption mt-1 text-lavender transition-colors group-hover:text-ivory">
            Ver leitura da casa <ArrowRight className="inline h-3.5 w-3.5" />
          </p>
        </div>
      </div>
    </Link>
  );
}

function StepItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <li>
      <Link to={to} className="mm-universe-step t-ui flex items-center gap-3 rounded-xl px-3 py-3 text-ivory transition-colors hover:bg-plum/50">
        <span className="text-gold">{icon}</span>
        {label}
        <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-lavender/50" />
      </Link>
    </li>
  );
}

function ModuleCard({ to, icon, title, desc, available }: { to: string; icon: React.ReactNode; title: string; desc: string; available: boolean }) {
  return (
    <Link
      to={to}
      data-tilt={6}
      className={`group flex flex-col gap-3 rounded-2xl border p-5 transition-colors ${
        available
          ? 'mm-editorial-panel mm-editorial-link border-line'
          : 'border-line/60 bg-obsidian-sunken/40'
      }`}
    >
      <span className={available ? 'text-gold' : 'text-lavender/50'}>{icon}</span>
      <div>
        <p className="t-ui flex items-center gap-2 text-ivory">
          {title}
          {!available && <Lock className="h-3.5 w-3.5 text-lavender/50" aria-label="Em preparação" />}
        </p>
        <p className="t-caption mt-1 text-lavender">{desc}</p>
      </div>
    </Link>
  );
}
