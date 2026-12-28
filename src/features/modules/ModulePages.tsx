import * as React from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { arcanaRoman } from '@domain/index';
import { useMatrix } from '@/features/matrix/matrix-context';
import { sparkCelebration, StaggerWords } from '@/components/effects/effects';
import { useAuth } from '@/features/auth/auth-context';
import { usePublishedPractices } from '@/features/reading/content-service';
import { SectionBody } from '@/features/matrix/HouseReadingPage';
import { BiographyWizard } from '@/features/jornada/BiographyWizard';
import { useBiography } from '@/features/jornada/biography-service';
import { supabase } from '@/lib/supabase';
import {
  useProducts, useProductQuote, usePurchase, useCreditBalance,
  useMySubscription, formatBRL, type CommerceProduct,
} from '@/features/commerce/commerce-service';
import { Gate } from '@/features/commerce/Gate';
import {
  useMyReading, useReadingChapters, useStartReading, useResumeReading, useOracleHistory,
  type ReadingChapter,
} from '@/features/ai/reading-service';
import {
  BreathingCircle,
} from '@/components/geometria';
import { Button } from '@/components/ui/button';
import { Badge, ContentPending, ErrorState, CentelhaLoading } from '@/components/ui/feedback';
import { Separator } from '@/components/ui/primitives';
import { ArchetypeGallery } from './ArchetypeGallery';
import { PersonalLibrary } from './PersonalLibrary';
import { TempleArtwork } from './TempleArtwork';
import { ORACLE_QUESTIONS } from './oracle-questions';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { ArrowUp, ShieldCheck, UserRound, Sparkles, BookOpen, ChevronDown, History } from 'lucide-react';

/* ---------- Arquetipos ---------- */

export function ArquetiposPage() {
  return <ArchetypeGallery />;
}

export { ArcanoDetailPage } from './ArcanoDetailPage';

/* ---------- Templo Interior ---------- */

const PRACTICE_KINDS: { kind: string; label: string; desc: string }[] = [
  { kind: 'meditacao', label: 'Meditações', desc: 'Práticas guiadas de presença para contemplar posições da matriz.' },
  { kind: 'mantra', label: 'Mantras', desc: 'Sons e repetições vinculados às energias.' },
  { kind: 'afirmacao', label: 'Afirmações', desc: 'Declarações de integração para trabalhar padrões.' },
  { kind: 'conexao_arquetipica', label: 'Conexão Arquetípica', desc: 'Prática de contato com o arquétipo da energia.' },
  { kind: 'ritual', label: 'Rituais', desc: 'Gestos simbólicos de passagem e intenção.' },
  { kind: 'respiracao', label: 'Respirações', desc: 'Práticas somáticas de ancoragem.' },
];

export function TemploPage() {
  const { result } = useMatrix();
  const published = usePublishedPractices();
  const byKind = new Map<string, typeof published.data>();
  for (const p of published.data ?? []) {
    byKind.set(p.kind, [...(byKind.get(p.kind) ?? []), p]);
  }
  return (
    <div className="mm-temple flex flex-col gap-6">
      <header className="mm-temple-hero mm-editorial-panel rounded-2xl border p-7 sm:p-12">
        <p className="t-eyebrow text-gold">Templo Interior</p>
        <h1 className="t-h1 mt-2 text-ivory">O caminho de volta a si.</h1>
        <p className="t-body mt-3 max-w-2xl text-lavender">
          Espaço de contemplação para transformar a leitura em vivência —
          meditações, mantras, afirmações e rituais vinculados à sua matriz.
        </p>
      </header>
      <div className="mm-temple-grid">
      {PRACTICE_KINDS.map(({ kind, label, desc }) => {
        const items = byKind.get(kind) ?? [];
        return (
          <section key={kind} className="mm-temple-practice mm-editorial-panel rounded-2xl border p-5">
            <div className="mm-temple-art" data-kind={kind} aria-hidden="true">{kind !== "respiracao" && <TempleArtwork kind={kind} />}</div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="t-card text-ivory">{label}</h3>
                <p className="t-caption mt-2 text-lavender">{desc}</p>
              </div>
              {kind === 'respiracao' && <BreathingCircle size={110} />}
            </div>
            {items.length > 0 ? (
              <ul className="mt-4 flex flex-col gap-3">
                {items.map((p) => (
                  <li key={p!.id} className="rounded-lg border border-line bg-obsidian-sunken/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="t-ui text-ivory">{p!.title}</p>
                      {p!.arcanaId && <Badge variant="muted">{arcanaRoman(p!.arcanaId)}</Badge>}
                    </div>
                    <p className="t-caption mt-2 whitespace-pre-wrap text-lavender">{p!.bodyText}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <Badge variant="muted" className="mt-3">Em preparação editorial</Badge>
            )}
          </section>
        );
      })}
      </div>
      {result && (
        <p className="t-caption text-center text-lavender/70">
          Sugestão: comece pela leitura da casa E ({arcanaRoman(result.positions.E)}) e retorne aqui para praticar.
        </p>
      )}
    </div>
  );
}

/* ---------- Diário ---------- */
export { JournalPage as DiarioPage } from './JournalPage';

/* ---------- Oráculo ---------- */

export function OraculoPage() {
  const { user } = useAuth();
  const { result: matrix } = useMatrix();
  const [question, setQuestion] = React.useState('');
  const [answer, setAnswer] = React.useState<{ text: string; citations: { ref: string; title: string }[]; provider: string } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [asked, setAsked] = React.useState('');
  const suggestions = ORACLE_QUESTIONS;
  const { data: balance } = useCreditBalance();
  const qc = useQueryClient();
  const noCredits = !!user && balance === 0;

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || busy) return;
    setAsked(question.trim());
    setAnswer(null);
    setBusy(true);
    try {
      const { askOracle } = await import('@/features/ai/ai-service');
      const result = await askOracle(question.trim(), matrix ?? undefined);
      setAnswer({ text: result.text, citations: result.citations, provider: result.provider });
      if(result.provider !== "error")window.dispatchEvent(new CustomEvent("mm:experience-sound",{detail:"oracle"}));
      void qc.invalidateQueries({ queryKey: ['credit-balance'] });
      setQuestion("");
    } catch (err) {
      setAnswer({ text: err instanceof Error ? err.message : 'Erro ao consultar.', citations: [], provider: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header className="mm-oracle-welcome">
        <p className="t-eyebrow text-gold">Seu Oráculo</p>
        <h1 className="t-h1 mt-3 text-ivory">O que habita seus pensamentos hoje?</h1>
        <p className="t-body mt-3 text-lavender">Traga as perguntas que atravessam a sua vida. Explore possíveis caminhos à luz das energias da sua matriz, das leituras publicadas e do momento que está vivendo.</p>
      </header>
      <section className="mm-oracle-surface mm-editorial-panel rounded-2xl border p-5 sm:p-7" aria-label="Conversa com seu Oráculo">
        {!asked && <div className="grid gap-2">
          <p className="t-eyebrow mb-2 text-gold">Comece por aqui</p>
          {suggestions.map(({category,question:q}) => <button key={q} type="button" onClick={() => setQuestion(q)} className="mm-oracle-suggestion"><Sparkles className="h-4 w-4 shrink-0 text-gold" /><span className="min-w-0"><span className="t-caption block text-gold">{category}</span><span className="mt-1 block">{q}</span></span><ArrowUp className="ml-auto h-4 w-4 shrink-0 text-lavender" /></button>)}
        </div>}
        {asked && <div className="mm-oracle-question"><p className="t-eyebrow mb-2 text-gold">Você</p><p className="whitespace-pre-wrap break-words text-ivory">{asked}</p></div>}
        {busy && <div className="mm-oracle-reply"><CentelhaLoading compact message="Seu Oráculo está preparando a resposta…"/></div>}
        {answer && <div className="mm-oracle-reply" role={answer.provider === 'error' ? 'alert' : undefined}>
          <div className="flex items-center gap-3"><LogoSymbol className="h-7 w-7 text-gold" /><p className="t-eyebrow text-gold">Seu Oráculo</p></div>
          <div className="t-body mt-3 text-ivory"><SectionBody text={answer.text} /></div>
        </div>}
        <p className="t-caption mt-3 text-lavender">O Oráculo oferece perspectivas simbólicas para refletir e escolher com autonomia, não previsões ou decisões prontas.</p>
        {user && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-line bg-obsidian-sunken/60 px-4 py-2">
            <p className="t-caption text-lavender">
              Consulta comum: <strong className="text-ivory">1 crédito</strong>
            </p>
            <p className="t-caption text-lavender">
              Saldo: <strong className={balance === 0 ? 'text-red-300' : 'text-gold'}>{balance ?? '…'}</strong>
            </p>
          </div>
        )}
        {noCredits && (
          <div className="mt-4">
            <p className="t-body mb-3 text-lavender">Seus créditos acabaram — adicione um pacote para continuar:</p>
            <CreditPacks />
          </div>
        )}
        <form onSubmit={ask} className="mm-oracle-composer">
          <label htmlFor="oracle-q" className="sr-only">Sua pergunta</label>
          <textarea id="oracle-q" value={question} onChange={e => setQuestion(e.target.value)} rows={3} placeholder="Converse com seu Oráculo…" disabled={busy || noCredits} className="w-full resize-y bg-transparent p-3 text-ivory placeholder:text-lavender/60 focus-visible:outline-2 focus-visible:outline-gold" />
          <div className="flex items-center justify-between gap-3 px-3 pb-3"><span className="t-caption text-lavender">Uma pergunta de cada vez</span><Button type="submit" size="icon" aria-label="Enviar pergunta" disabled={busy || noCredits || !question.trim()}><ArrowUp /></Button></div>
        </form>
      </section>
      {!user && (
        <aside className="rounded-xl border border-line bg-obsidian-sunken/60 p-4">
          <p className="t-caption text-lavender">
            Entre na sua conta e salve sua matriz para uma consulta vinculada ao seu mapa. Sem conta, a consulta utiliza apenas a base pública.
          </p>
        </aside>
      )}
      {user && <OracleHistory />}
    </div>
  );
}

/** Guia do Oráculo — perguntas e respostas anteriores, revisitáveis sem gastar créditos. */
function OracleHistory() {
  const history = useOracleHistory();
  const [open, setOpen] = React.useState<string | null>(null);

  if (!history.data?.length) return null;
  return (
    <section className="flex flex-col gap-3" aria-label="Suas perguntas anteriores">
      <p className="t-eyebrow flex items-center gap-2 text-gold"><History className="h-4 w-4" /> Suas perguntas</p>
      <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-plum-deep/40">
        {history.data.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => setOpen(open === e.id ? null : e.id)}
              aria-expanded={open === e.id}
              className="flex w-full items-center gap-3 p-4 text-left"
            >
              <div className="min-w-0 flex-1">
                <p className="t-ui truncate text-ivory">{e.question}</p>
                <p className="t-caption text-lavender/60">{new Date(e.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</p>
              </div>
              <ChevronDown className={`h-4 w-4 shrink-0 text-lavender transition-transform ${open === e.id ? 'rotate-180' : ''}`} />
            </button>
            {open === e.id && (
              <div className="border-t border-line/50 px-4 pb-4 pt-3">
                <div className="t-body text-ivory"><SectionBody text={e.answer} /></div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Planos + checkout sandbox ---------- */

const MAIN_PRODUCT_FEATURES: Record<string, string[]> = {
  matriz: [
    'Interpretação completa das 32 casas',
    'Essência, talentos e propósitos',
    'Canais do amor, dinheiro e linhagens',
    'Bagagem kármica e chakras',
    'Conexão Arquetípica, Roda da Vida e Diário',
  ],
  essencia: [
    'Tudo da Minha Matriz Completa',
    'Leitura integrada e cruzamentos entre energias',
    'Padrões emocionais, afetivos e comportamentais',
    'Memórias da Alma completas',
    '10 créditos de cortesia para o Oráculo',
  ],
  jornada: [
    'Tudo da Minha Essência',
    'Entrevista e linha do tempo pessoal',
    'As 16 Mesas da Vida completas',
    'Práticas direcionadas à sua história',
    '30 créditos + 1 Conexão de Almas de cortesia',
  ],
};

/** Card de produto com cotação calculada no servidor (upgrade deduz o já possuído). */
function ProductCard({ product }: { product: CommerceProduct }) {
  const { user } = useAuth();
  const { data: quote } = useProductQuote(user ? product.id : null);
  const purchase = usePurchase();
  const [error, setError] = React.useState<string | null>(null);
  const owned = quote && !quote.eligible && quote.reason === 'você já possui este nível';
  const recommended = product.id === 'essencia' && !owned;

  return (
    <div className={`mm-galaxy-panel relative flex flex-col rounded-2xl border p-6 ${owned ? 'border-gold/70' : recommended ? 'border-gold/50' : 'border-line'}`} data-tilt={6}>
      <div className="flex items-center justify-between">
        <p className="t-eyebrow text-gold">{product.pillar}</p>
        {owned && <Badge variant="gold">sua jornada</Badge>}
        {recommended && <Badge variant="muted">a mais profunda escolha</Badge>}
      </div>
      <h2 className="t-h3 mt-2 text-ivory">{product.name}</h2>
      {product.copy && <p className="t-caption mt-2 leading-relaxed text-lavender">{product.copy}</p>}
      <ul className="t-body mt-5 flex-1 space-y-2.5 text-lavender">
        {(MAIN_PRODUCT_FEATURES[product.id] ?? []).map((i) => (
          <li key={i} className="flex gap-2.5"><span className="text-gold">✦</span><span>{i}</span></li>
        ))}
      </ul>
      <div className="mt-6 border-t border-line/60 pt-5">
        {!user ? (
          <Button className="w-full" asChild><Link to="/entrar">Entrar para adquirir</Link></Button>
        ) : !quote ? (
          <p className="t-caption text-lavender">Carregando…</p>
        ) : owned ? (
          <Button className="w-full" variant="outline" disabled>Adquirido · acesso permanente</Button>
        ) : quote.eligible ? (
          <>
            <div className="flex items-baseline gap-2">
              <p className="t-h3 text-ivory">{formatBRL(quote.final_cents ?? product.price_cents)}</p>
              {quote.is_upgrade && !!quote.deduction_cents && (
                <p className="t-caption text-lavender line-through">{formatBRL(quote.price_cents ?? 0)}</p>
              )}
            </div>
            <p className="t-caption mt-0.5 text-lavender">
              pagamento único · acesso permanente
              {quote.is_upgrade && !!quote.deduction_cents && (
                <span className="text-gold"> · upgrade: abatido {formatBRL(quote.deduction_cents)}</span>
              )}
            </p>
            <Button
              className="mt-4 w-full"
              disabled={purchase.isPending}
              onClick={() => {
                setError(null);
                purchase.mutate({ productId: product.id }, { onError: (e) => setError(e.message) });
              }}
            >
              {purchase.isPending ? 'Processando…' : quote.is_upgrade ? `Fazer upgrade · ${formatBRL(quote.final_cents ?? 0)}` : 'Adquirir'}
            </Button>
            {error && <p role="alert" className="t-caption mt-2 text-red-300">{error}</p>}
          </>
        ) : (
          <p className="t-caption text-lavender">{quote.reason}</p>
        )}
      </div>
    </div>
  );
}

/** Card da assinatura Meu Universo — separada dos produtos de compra única. */
function UniversoCard({ product }: { product: CommerceProduct }) {
  const { user } = useAuth();
  const { data: quote } = useProductQuote(user ? product.id : null);
  const { data: sub } = useMySubscription();
  const purchase = usePurchase();
  const [error, setError] = React.useState<string | null>(null);
  const qc = useQueryClient();
  const subActive = sub?.plan_id === 'meu_universo' && new Date(sub.current_period_end) > new Date();

  const cancel = async () => {
    if (!sub) return;
    const { error: e } = await supabase!.rpc('cancel_subscription', { p_subscription_id: sub.id });
    if (e) setError(e.message);
    void qc.invalidateQueries();
  };
  const renew = async () => {
    if (!sub) return;
    const { error: e } = await supabase!.rpc('renew_subscription_cycle', { p_subscription_id: sub.id });
    if (e) setError(e.message);
    void qc.invalidateQueries();
  };

  return (
    <div className="rounded-2xl border border-lavender/25 bg-obsidian-sunken/60 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="t-eyebrow text-lavender">{product.pillar}</p>
          <h2 className="t-card mt-1 text-ivory">{product.name}</h2>
          <p className="t-body mt-2 max-w-xl text-lavender">{product.copy}</p>
        </div>
        <p className="t-h3 text-ivory">{formatBRL(product.price_cents)}<span className="t-caption text-lavender">/mês</span></p>
      </div>
      <ul className="t-body mt-4 grid list-inside list-disc gap-1 text-lavender sm:grid-cols-2">
        <li>30 créditos mensais para o Oráculo</li>
        <li>Uma Conexão de Almas por mês</li>
        <li>Catálogo exclusivo do Templo Interior</li>
        <li>Conteúdos arquetípicos aprofundados</li>
      </ul>
      <p className="t-caption mt-3 text-lavender">
        Exige uma leitura individual (Minha Matriz Completa ou superior). Créditos e
        conexão mensais não acumulam entre ciclos. Cancele quando quiser — suas
        compras permanentes e conexões geradas permanecem.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {!user ? (
          <Button asChild><Link to="/entrar">Entrar para assinar</Link></Button>
        ) : subActive ? (
          <>
            <Badge variant="gold">ativa até {new Date(sub!.current_period_end).toLocaleDateString('pt-BR')}</Badge>
            <Button variant="outline" size="sm" onClick={() => void renew()}>Simular renovação (sandbox)</Button>
            <Button variant="ghost" size="sm" onClick={() => void cancel()}>Cancelar assinatura</Button>
          </>
        ) : quote?.eligible ? (
          <Button
            disabled={purchase.isPending}
            onClick={() => {
              setError(null);
              purchase.mutate({ productId: product.id }, { onError: (e) => setError(e.message) });
            }}
          >
            {purchase.isPending ? 'Processando…' : 'Assinar Meu Universo'}
          </Button>
        ) : (
          <p className="t-caption text-lavender">{quote?.reason ?? '…'}</p>
        )}
      </div>
      {error && <p role="alert" className="t-caption mt-2 text-red-300">{error}</p>}
    </div>
  );
}

/** Pacotes avulsos de créditos — contexto do Oráculo / área de compras. */
export function CreditPacks() {
  const { user } = useAuth();
  const { data: packs } = useProducts('credit_pack');
  const { data: balance } = useCreditBalance();
  const purchase = usePurchase();
  const [error, setError] = React.useState<string | null>(null);
  if (!packs?.length) return null;
  return (
    <div className="rounded-2xl border border-line bg-plum-deep/60 p-5">
      <div className="flex items-center justify-between">
        <p className="t-ui text-ivory">Créditos do Oráculo</p>
        {balance != null && <Badge variant="gold">{balance} disponíveis</Badge>}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {packs.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={!user || purchase.isPending}
            onClick={() => {
              setError(null);
              purchase.mutate({ productId: p.id }, { onError: (e) => setError(e.message) });
            }}
            className="rounded-xl border border-line bg-obsidian-sunken/60 p-4 text-left transition-colors hover:border-gold/50 disabled:opacity-60"
          >
            <p className="t-ui text-ivory">{p.name}</p>
            <p className="t-caption mt-1 text-gold">{formatBRL(p.price_cents)}</p>
          </button>
        ))}
      </div>
      {!user && <p className="t-caption mt-3 text-lavender"><Link to="/entrar" className="text-gold underline">Entre</Link> para comprar créditos.</p>}
      {error && <p role="alert" className="t-caption mt-2 text-red-300">{error}</p>}
    </div>
  );
}

export function PlanosPage() {
  const { user } = useAuth();
  const { data: products } = useProducts();
  const main = (products ?? []).filter((p) => p.kind === 'one_time' && p.rank > 0);
  const universo = (products ?? []).find((p) => p.id === 'meu_universo');

  return (
    <div className="flex flex-col gap-8">
      <header className="text-center">
        <p className="t-eyebrow text-gold">Jornadas</p>
        <h1 className="t-h1 mt-2 text-ivory">Descobrir · Compreender · Integrar</h1>
        <p className="t-body mx-auto mt-3 max-w-xl text-lavender">
          Três níveis cumulativos de leitura — pagamento único, acesso permanente.
          Quem já tem um nível paga só a diferença no upgrade.
        </p>
        <p className="t-caption mt-2 text-lavender/60">Ambiente sandbox — sem cobrança real.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        {main.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>

      {universo && <UniversoCard product={universo} />}

      <SoulConnectionCard products={products} />

      {user && <CreditPacks />}

      <p className="t-caption mx-auto max-w-2xl text-center text-lavender/70">
        Produtos relacionais (Nossa Conexão, Nossa Essência…) aparecem dentro de
        Conexões. Mesas da Vida avulsas aparecem na Roda da Vida. Memórias da Alma
        avulsas aparecem na página de Memórias.
      </p>
    </div>
  );
}

/**
 * Card da compra avulsa da Conexão de Almas — porta de entrada independente,
 * sem exigência de leitura individual. O preço exibido vem do quote do
 * servidor (condição especial para quem já tem leitura individual).
 */
function SoulConnectionCard({ products }: { products: CommerceProduct[] | undefined }) {
  const { user } = useAuth();
  const product = (products ?? []).find((p) => p.id === 'conexao_almas');
  const standalone = product?.grants?.standalone as
    { active?: boolean; price_cents?: number; special?: { price_cents?: number } } | undefined;
  const { data: quote } = useProductQuote(user && standalone?.active ? 'conexao_almas' : null, null);
  if (!product || !standalone?.active) return null;
  const price = quote?.price_cents ?? standalone.price_cents ?? product.price_cents;
  const special = quote?.condition === 'special';
  return (
    <div className="mm-galaxy-panel flex flex-col items-center gap-3 rounded-2xl border border-gold/25 p-7 text-center" data-tilt={5}>
      <p className="t-eyebrow text-gold">Conexão de Almas</p>
      <p className="t-body mx-auto max-w-xl text-lavender">
        Compreenda os aprendizados, desafios e potenciais que emergem do encontro
        entre duas almas. Uma leitura dedicada a um vínculo específico —
        aquisição avulsa, sem exigir outra leitura.
      </p>
      <p className="t-ui text-ivory">
        {formatBRL(price)}
        {special && <span className="t-caption ml-2 text-gold">valor especial — você já tem sua leitura individual</span>}
        {!special && standalone.special?.price_cents != null && (
          <span className="t-caption ml-2 text-lavender/70">
            {formatBRL(standalone.special.price_cents)} para quem já tem leitura individual
          </span>
        )}
      </p>
      <Button asChild>
        <Link to={user ? '/app/conexoes' : '/entrar'}>Descobrir nossa conexão</Link>
      </Button>
    </div>
  );
}

/* ---------- Página pública de jornadas (pré-login, sem assinatura) ---------- */

const PUBLIC_FALLBACK_PRICES: Record<string, number> = {
  matriz: 3990, essencia: 7990, jornada: 14990,
};

export function PublicPlansPage() {
  const { data: products } = useProducts();
  const main = (products ?? [])
    .filter((p) => p.kind === 'one_time' && p.rank > 0)
    .sort((a, b) => a.rank - b.rank);
  const display = main.length
    ? main
    : (['matriz', 'essencia', 'jornada'] as const).map((id, i) => ({
        id, name: ['Minha Matriz Completa', 'Minha Essência', 'Minha Jornada'][i],
        pillar: ['Descobrir', 'Compreender', 'Integrar'][i],
        kind: 'one_time' as const, rank: i + 1,
        price_cents: PUBLIC_FALLBACK_PRICES[id], active: true, sort_order: i,
        copy: [
          'Conheça o universo que existe em você.',
          'Descubra como todas as partes de você se conectam.',
          'Sua Matriz encontra a história que você viveu.',
        ][i],
        grants: {},
      }));

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 py-8">
      <header className="text-center">
        <p className="t-eyebrow text-gold">Jornadas</p>
        <h1 className="t-h1 mt-3 text-ivory">Descobrir · Compreender · <em className="editorial-accent">Integrar.</em></h1>
        <p className="t-body mx-auto mt-4 max-w-2xl text-lavender">
          Visualize gratuitamente as 32 posições da sua matriz. Depois, escolha a
          profundidade da sua leitura: pagamento único, acesso permanente, e cada
          nível contempla o anterior.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        {display.map((p) => (
          <div
            key={p.id}
            data-tilt={6}
            className={`mm-galaxy-panel relative flex flex-col rounded-2xl border p-7 ${
              p.id === 'essencia' ? 'border-gold/50' : 'border-line'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="t-eyebrow text-gold">{p.pillar}</p>
              {p.id === 'essencia' && (
                <span className="t-caption rounded-full border border-gold/40 px-2.5 py-0.5 text-gold">a mais escolhida</span>
              )}
            </div>
            <h2 className="t-h3 mt-3 text-ivory">{p.name}</h2>
            {p.copy && <p className="t-caption mt-2 leading-relaxed text-lavender">{p.copy}</p>}
            <div className="mt-5">
              <p className="t-h2 text-ivory">{formatBRL(p.price_cents)}</p>
              <p className="t-caption text-lavender/70">pagamento único · acesso permanente</p>
            </div>
            <ul className="t-body mt-5 flex-1 space-y-2.5 text-lavender">
              {(MAIN_PRODUCT_FEATURES[p.id] ?? []).map((i) => (
                <li key={i} className="flex gap-2.5"><span className="text-gold">✦</span><span>{i}</span></li>
              ))}
            </ul>
            <Button className="mt-7" variant={p.id === 'essencia' ? 'default' : 'outline'} asChild>
              <Link to="/calcular">Começar pela matriz</Link>
            </Button>
          </div>
        ))}
      </div>

      <SoulConnectionCard products={products} />

      <div className="mm-editorial-panel rounded-2xl border p-6 text-center" data-tilt={4}>
        <p className="t-ui text-ivory">Já tem um nível?</p>
        <p className="t-body mt-2 text-lavender">
          O upgrade abate o que você já adquiriu — você nunca paga duas vezes pela
          mesma leitura. A assinatura Meu Universo é oferecida dentro da plataforma,
          como continuidade da experiência.
        </p>
      </div>
    </div>
  );
}

/* ---------- Perfil ---------- */

export function PerfilPage() {
  const { user, signOut } = useAuth();
  const [profileTab,setProfileTab]=React.useState<'account'|'library'>('account');
  return (
    <div className="mm-profile mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Perfil</p>
        <h1 className="t-h1 mt-2 text-ivory">Seu espaço pessoal</h1><p className="t-body mt-3 text-lavender">Gerencie sua conta, seu acesso e suas preferências de privacidade.</p>
      </header>
      <div className="mm-profile-tabs" role="group" aria-label="Áreas do perfil"><Button variant={profileTab==='account'?'secondary':'ghost'} aria-pressed={profileTab==='account'} onClick={()=>setProfileTab('account')}>Minha conta</Button><Button variant={profileTab==='library'?'secondary':'ghost'} aria-pressed={profileTab==='library'} onClick={()=>setProfileTab('library')}>Minha Biblioteca</Button></div>
      {profileTab==='library'?<PersonalLibrary key={user?.id??'guest'}/>:<>
      <div className="mm-profile-card mm-editorial-panel rounded-2xl border p-6 sm:p-8" data-tilt={4}>
        <div className="mb-5 flex items-center gap-3"><span className="mm-profile-avatar"><UserRound className="h-7 w-7" /></span><div><p className="t-eyebrow text-gold">Minha conta</p><p className="t-caption text-lavender">Dados de acesso</p></div></div>
        {user ? (
          <>
            <p className="t-ui text-ivory">{(user.user_metadata?.display_name as string | undefined) ?? 'Pessoa exploradora'}</p>
            <p className="t-caption mt-1 text-lavender">{user.email}</p>
            <Separator className="my-4" />
            <Button variant="outline" onClick={() => signOut()}>Sair</Button>
          </>
        ) : (
          <>
            <p className="t-body text-lavender">Sessão local — autenticação ainda não configurada neste ambiente.</p>
            <Separator className="my-4" />
            <Button asChild><Link to="/entrar">Entrar</Link></Button>
          </>
        )}
      </div>
      {user && <QuotaPanel />}
      <div className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-gold" /><h2 className="t-h3 text-ivory">Privacidade e consentimentos</h2></div>
      <ConsentsPanel />
      </>}
    </div>
  );
}

function QuotaPanel() {
  const { user } = useAuth();
  const { data: balance } = useCreditBalance();
  const { data: sub } = useMySubscription();

  if (!user) return null;
  return (
    <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-5">
      <div className="flex items-center justify-between">
        <p className="t-ui text-ivory">Créditos do Oráculo</p>
        {sub && <Badge variant="gold">{sub.plan_id === 'meu_universo' ? 'Meu Universo' : sub.plan_id}</Badge>}
      </div>
      <p className="t-body mt-3 text-ivory">
        {balance ?? 0} {balance === 1 ? 'crédito disponível' : 'créditos disponíveis'}
      </p>
      <p className="t-caption mt-2 text-lavender">
        Cada consulta comum consome 1 crédito. Pacotes avulsos e benefícios em{' '}
        <Link to="/app/planos" className="text-gold underline-offset-2 hover:underline">Jornadas</Link>.
      </p>
    </div>
  );
}

/* ---------- Consentimentos granulares ---------- */

const CONSENT_ITEMS = [
  ['analytics', 'Análises de uso', 'Métricas anônimas de navegação para melhorar o produto.'],
  ['sensitive_data', 'Dados sensíveis', 'Guardar relatos pessoais para contextualizar a Jornada.'],
  ['journal_for_ai', 'Diário para a Jornada', 'Permitir que suas anotações do diário entrem nas leituras com IA.'],
  ['marketing', 'Comunicações', 'Novidades e lançamentos por e-mail.'],
] as const;

function ConsentsPanel() {
  const { user } = useAuth();
  const [consents, setConsents] = React.useState<Record<string, boolean>>({});
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!user) return;
    void (async () => {
      const { supabase } = await import('@/lib/supabase');
      if (!supabase) return;
      const { data } = await supabase.from('consents').select('kind, granted');
      if (data) setConsents(Object.fromEntries(data.map((c) => [c.kind, c.granted])));
    })();
  }, [user]);

  const toggle = async (kind: string) => {
    if (!user) return;
    const next = { ...consents, [kind]: !consents[kind] };
    setConsents(next);
    setSaving(true);
    const { supabase } = await import('@/lib/supabase');
    await supabase?.from('consents').upsert({
      user_id: user.id, kind, granted: next[kind],
      granted_at: next[kind] ? new Date().toISOString() : null,
      revoked_at: next[kind] ? null : new Date().toISOString(),
    });
    setSaving(false);
  };

  if (!user) {
    return (
      <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-5">
        <p className="t-ui text-ivory">Privacidade</p>
        <p className="t-caption mt-2 text-lavender">Consentimentos granulares ficam disponíveis com a conta conectada.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-5">
      <div className="flex items-center justify-between">
        <p className="t-ui text-ivory">Privacidade e consentimentos</p>
        {saving && <span className="t-caption text-lavender">salvando…</span>}
      </div>
      <ul className="mt-3 space-y-3">
        {CONSENT_ITEMS.map(([kind, label, desc]) => (
          <li key={kind} className="flex items-start justify-between gap-3">
            <div>
              <p className="t-ui text-[0.85rem] text-ivory">{label}</p>
              <p className="t-caption text-lavender">{desc}</p>
            </div>
            <button
              type="button" role="switch" aria-checked={!!consents[kind]} aria-label={label}
              onClick={() => void toggle(kind)}
              className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${consents[kind] ? 'bg-gold' : 'bg-plum'}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-ivory transition-all ${consents[kind] ? 'left-5.5' : 'left-0.5'}`} />
            </button>
          </li>
        ))}
      </ul>
      <p className="t-caption mt-4 text-lavender/70">Tudo desativado por padrão. Você pode revogar a qualquer momento.</p>
    </div>
  );
}

/* ---------- Onboarding ---------- */

export function OnboardingPage() {
  const { result } = useMatrix();
  const [step, setStep] = React.useState(0);
  const stages = [
    { pillar:'Descobrir', title:'Toda jornada começa com um encontro consigo.', text:'Bem-vinda(o) à Minha Matriz. Um espaço para explorar símbolos e novas perspectivas sobre si.' },
    { pillar:'Compreender', title:'Existe mais em você.', text:'Conheça a linguagem da Matriz do Destino e explore seus significados no seu ritmo.' },
    { pillar:'Integrar', title:'O caminho de volta a si.', text:'Reserve um espaço para suas perguntas, reflexões e descobertas.' },
  ];
  const stage = stages[step]!;
  return (
    <div className="mm-welcome mx-auto flex max-w-2xl flex-col items-center gap-6 px-4 py-10 text-center">
      <div className="mm-welcome-symbol" aria-hidden="true"><LogoSymbol className="h-full w-full text-gold" strokeWidth={1.1}/></div>
      <div key={step} className="mm-welcome-copy" aria-live="polite">
        <p className="t-eyebrow text-gold">{stage.pillar} · {step+1} de 3</p>
        <h1 className="t-h1 mt-4 text-ivory">{stage.title}</h1>
        <p className="t-lead mt-4 text-lavender">{stage.text}</p>
      </div>
      <div className="flex justify-center gap-2" role="group" aria-label="Etapas da introdução">
        {stages.map((s,i)=><button key={s.pillar} type="button" aria-label={s.pillar} aria-current={step===i?'step':undefined} onClick={()=>setStep(i)} className="mm-welcome-dot"/>)}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {step>0 && <Button variant="outline" onClick={()=>setStep(v=>v-1)}>Voltar</Button>}
        {step<2 ? <Button size="lg" onClick={()=>setStep(v=>v+1)}>Continuar</Button> : <Button size="lg" asChild><Link to={result?'/app':'/calcular'}>{result?'Ir para o Meu Universo':'Calcular minha matriz'}</Link></Button>}
      </div>
      <Link to={result?'/app':'/calcular'} className="t-caption text-lavender hover:text-ivory">Pular introdução</Link>
    </div>
  );
}
/* ---------- Leituras premium (Essência / Jornada) — livro digital ---------- */

const READING_STATUS_LABEL: Record<string, string> = {
  queued: 'Sua leitura entrou na fila…',
  planning: 'Analisando como suas energias se conectam…',
  generating: 'Escrevendo os capítulos…',
  auditing: 'Revisão editorial final…',
};

function md(text: string): string[] {
  return text
    .replace(/^#{1,4}\s*/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
}

function ChapterView({ chapter, total, onBack, onPrev, onNext }: {
  chapter: ReadingChapter;
  total?: number;
  onBack: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const c = chapter.content ?? {};
  const connType: Record<string, string> = {
    complementarity: 'complementaridade', polarity: 'dualidade', pattern: 'padrão', axis: 'eixo',
  };
  return (
    <article className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className="t-caption text-gold hover:underline">← Índice</button>
        <span className="t-caption text-lavender/60">Capítulo {chapter.chapter_number}{total ? ` de ${total}` : ''}</span>
      </div>
      <header>
        {c.book && <p className="t-eyebrow text-gold/70">{c.book}</p>}
        <p className="t-eyebrow text-gold">{chapter.subtitle || `Capítulo ${chapter.chapter_number}`}</p>
        <h2 className="t-h1 mt-2 text-ivory"><StaggerWords>{chapter.title}</StaggerWords></h2>
      </header>
      {c.introduction && (
        <div className="prose-reading">{md(c.introduction).map((p, i) => <p key={i} className="t-body text-ivory">{p}</p>)}</div>
      )}
      {(c.sections ?? []).map((s, i) => (
        <section key={i} className="flex flex-col gap-3">
          <h3 className="t-h3 text-gold">{s.heading}</h3>
          <div className="prose-reading flex flex-col gap-3">
            {md(s.content_markdown).map((p, j) => <p key={j} className="t-body text-ivory">{p}</p>)}
          </div>
        </section>
      ))}
      {(c.energy_connections ?? []).length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="t-eyebrow text-gold">Conexões energéticas</p>
          {c.energy_connections!.map((conn, i) => (
            <div key={i} className="rounded-xl border border-line bg-plum-deep/50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="t-card text-ivory">{conn.title}</p>
                {connType[conn.type] && <Badge variant="muted">{connType[conn.type]}</Badge>}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(conn.positions ?? []).map((p, j) => (
                  <span key={j} className="t-caption rounded-full border border-gold/40 px-2.5 py-0.5 text-gold">
                    {p.house_code} · {arcanaRoman(p.arcana_id)}
                  </span>
                ))}
              </div>
              <div className="prose-reading mt-2 flex flex-col gap-2">
                {md(conn.interpretation ?? '').map((p, j) => <p key={j} className="t-caption text-lavender">{p}</p>)}
              </div>
            </div>
          ))}
        </div>
      )}
      {((c.light_manifestations ?? []).length + (c.shadow_manifestations ?? []).length) > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {(c.light_manifestations ?? []).length > 0 && (
            <div className="rounded-xl border border-gold/30 bg-gold/5 p-4">
              <p className="t-eyebrow text-gold">Em luz</p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {c.light_manifestations!.map((m, i) => <li key={i} className="t-caption text-ivory">✦ {m}</li>)}
              </ul>
            </div>
          )}
          {(c.shadow_manifestations ?? []).length > 0 && (
            <div className="rounded-xl border border-line bg-obsidian-sunken/60 p-4">
              <p className="t-eyebrow text-lavender">Em sombra</p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {c.shadow_manifestations!.map((m, i) => <li key={i} className="t-caption text-lavender">◦ {m}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
      {(c.daily_life_examples ?? []).length > 0 && (
        <div className="rounded-xl border border-line bg-plum-deep/40 p-4">
          <p className="t-eyebrow text-gold">No cotidiano</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {c.daily_life_examples!.map((m, i) => <li key={i} className="t-caption text-lavender">— {m}</li>)}
          </ul>
        </div>
      )}
      {(c.integration_paths ?? []).length > 0 && (
        <div className="rounded-xl border border-line bg-plum-deep/40 p-4">
          <p className="t-eyebrow text-gold">Caminhos de integração</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {c.integration_paths!.map((m, i) => <li key={i} className="t-caption text-lavender">— {m}</li>)}
          </ul>
        </div>
      )}
      {(c.reflection_questions ?? []).length > 0 && (
        <div className="rounded-xl border border-gold/25 bg-obsidian-sunken/60 p-5">
          <p className="t-eyebrow text-gold">Para refletir</p>
          <ul className="mt-3 flex flex-col gap-2.5">
            {c.reflection_questions!.map((q, i) => <li key={i} className="t-ui italic text-ivory">{q}</li>)}
          </ul>
          <Button asChild variant="ghost" size="sm" className="mt-3 px-0 text-gold">
            <Link to="/app/diario">Responder no Diário →</Link>
          </Button>
        </div>
      )}
      {c.closing && (
        <footer className="border-t border-line pt-5">
          {md(c.closing).map((p, i) => <p key={i} className="t-lead italic text-ivory">{p}</p>)}
        </footer>
      )}
      <div className="flex items-center justify-between border-t border-line pt-4">
        {onPrev
          ? <Button variant="ghost" size="sm" onClick={onPrev}>← Capítulo anterior</Button>
          : <span />}
        {onNext && <Button variant="ghost" size="sm" onClick={onNext}>Próximo capítulo →</Button>}
      </div>
    </article>
  );
}
function ReadingBook({ kind }: { kind: 'minha_essencia' | 'minha_jornada' }) {
  const { user } = useAuth();
  const reading = useMyReading(kind);
  const start = useStartReading(kind);
  const resume = useResumeReading(reading.data);
  const published = reading.data?.status === 'published';
  const celebratedRef = React.useRef(false);
  React.useEffect(() => {
    if (published && !celebratedRef.current) { celebratedRef.current = true; sparkCelebration(); }
  }, [published]);
  const chapters = useReadingChapters(reading.data?.id, published);
  const [selected, setSelected] = React.useState<number | null>(null);
  const bio = useBiography();
  const [editContext, setEditContext] = React.useState(false);
  const bioDone = !!bio.data?.meta.completed_at;

  const lastKey = `mm:reading:last:${reading.data?.id}`;
  React.useEffect(() => {
    if (published && selected === null) {
      const last = Number(localStorage.getItem(lastKey) ?? 0);
      const maxCh = reading.data?.chapters_total ?? 16;
      if (last >= 1 && last <= maxCh) setSelected(last);
    }
  }, [published, lastKey]);
  const pick = (n: number | null) => {
    setSelected(n);
    if (n) localStorage.setItem(lastKey, String(n));
  };

  const resumedRef = React.useRef('');
  React.useEffect(() => {
    const r = reading.data;
    if (!r || r.status === 'published' || r.status === 'failed' || resumedRef.current === r.id) return;
    const stale = Date.now() - new Date(r.updated_at).getTime() > 20_000;
    if (stale) { resumedRef.current = r.id; resume.mutate(); }
  }, [reading.data]);

  if (reading.isLoading) return <CentelhaLoading compact message="Abrindo sua leitura…" />;
  const r = reading.data;

  // Minha Jornada: o questionário biográfico antecede a geração.
  if (kind === 'minha_jornada' && user) {
    if (editContext || (!r && bio.data && !bioDone)) {
      return (
        <BiographyWizard
          onDone={() => { setEditContext(false); void bio.refetch(); }}
          onClose={editContext ? () => setEditContext(false) : undefined}
        />
      );
    }
  }

  if (r?.status === 'failed') {
    return (
      <div className="mx-auto w-full max-w-4xl rounded-2xl border border-line bg-plum-deep/60 p-6">
        <ErrorState description={
          r.error === 'NO_MATRIX' ? 'Calcule e salve sua matriz primeiro.'
          : r.error === 'BIOGRAPHY_REQUIRED' ? 'Complete seu contexto biográfico para gerar a leitura.'
          : 'A geração foi interrompida — você pode continuar de onde parou.'} />
        {r.error === 'BIOGRAPHY_REQUIRED' && kind === 'minha_jornada' && user ? (
          <Button className="mt-4" onClick={() => setEditContext(true)}>Completar meu contexto</Button>
        ) : (
          <Button className="mt-4" onClick={() => start.mutate({})} disabled={start.isPending}>
            {start.isPending ? 'Retomando…' : 'Continuar geração'}
          </Button>
        )}
      </div>
    );
  }

  if (r && r.status !== 'published') {
    return (
      <div className="mx-auto w-full max-w-4xl rounded-2xl border border-line bg-plum-deep/60 p-8 text-center">
        <CentelhaLoading compact message={READING_STATUS_LABEL[r.status] ?? 'Preparando…'} />
        <div className="mx-auto mt-5 h-1.5 max-w-sm overflow-hidden rounded-full bg-obsidian-sunken">
          <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${(r.chapters_done / r.chapters_total) * 100}%` }} />
        </div>
        <p className="t-caption mt-3 text-lavender">
          {r.chapters_done} de {r.chapters_total} capítulos concluídos — a leitura continua sendo escrita mesmo se você sair desta página.
        </p>
      </div>
    );
  }

  if (r && published) {
    const list = chapters.data ?? [];
    const current = selected != null ? list.find((c) => c.chapter_number === selected) : null;
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        {current ? (
          <div className="rounded-2xl border border-line bg-plum-deep/60 p-6 sm:p-8">
            <ChapterView
              chapter={current}
              total={list.length}
              onBack={() => pick(null)}
              onPrev={current.chapter_number > 1 ? () => pick(current.chapter_number - 1) : undefined}
              onNext={current.chapter_number < list.length ? () => pick(current.chapter_number + 1) : undefined}
            />
          </div>
        ) : (
          <>
            <div className="mm-border-flow rounded-2xl border border-gold/25 bg-gradient-to-br from-plum-deep to-obsidian-sunken p-8 text-center">
              <p className="t-eyebrow text-gold">{kind === 'minha_essencia' ? 'Leitura integrada' : 'Leitura integrada à sua história'}</p>
              <h2 className="t-h1 mt-3 text-ivory">{list[0]?.title ?? 'Sua leitura'}</h2>
              {list[0]?.subtitle && <p className="t-body mt-2 text-lavender">{list[0].subtitle}</p>}
              <p className="t-caption mt-4 text-lavender/70">
                {list.length} capítulos · gerada em {new Date(r.updated_at).toLocaleDateString('pt-BR')}
              </p>
              <Button className="mt-5" onClick={() => pick(1)}>
                <BookOpen className="h-4 w-4" /> Começar a ler
              </Button>
              {kind === 'minha_jornada' && (
                <button type="button" onClick={() => setEditContext(true)} className="t-caption mt-4 block text-lavender/70 underline-offset-2 hover:text-gold hover:underline">
                  Meu Contexto Pessoal
                </button>
              )}
            </div>
            {(() => {
              // Jornada: capítulos agrupados pelos cinco livros quando o conteúdo os declara.
              const groups = new Map<string, typeof list>();
              for (const c of list) {
                const g = c.content?.book ?? '';
                if (!groups.has(g)) groups.set(g, []);
                groups.get(g)!.push(c);
              }
              return [...groups.entries()].map(([book, items]) => (
                <div key={book || 'all'} className="flex flex-col gap-2">
                  {book && <p className="t-eyebrow text-gold/80">{book}</p>}
                  <div className="grid gap-2 sm:grid-cols-2">
                    {items.map((c) => {
                      const pending = c.status === 'pending_source' || c.status === 'failed';
                      return (
                        <button
                          key={c.id} type="button" onClick={() => !pending && pick(c.chapter_number)}
                          disabled={pending}
                          className={`mm-chapter-tile group rounded-xl border border-line bg-plum-deep/40 p-4 text-left transition-colors ${pending ? 'opacity-50' : 'hover:border-gold/50'}`}
                        >
                          <span className="t-matrix-number text-[0.72rem] text-gold">{String(c.chapter_number).padStart(2, '0')}</span>
                          <span className="t-ui mt-1 block text-ivory group-hover:text-gold">{c.title}</span>
                          {pending
                            ? <span className="t-caption mt-0.5 block text-lavender">Em elaboração — será liberado em breve</span>
                            : c.subtitle && <span className="t-caption mt-0.5 block text-lavender">{c.subtitle}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ));
            })()}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl rounded-2xl border border-line bg-plum-deep/60 p-6">
      <ContentPending
        description={user
          ? `Sua leitura é gerada em etapas: análise global da matriz, capítulos com cruzamentos fundamentados e revisão editorial. Fica salva para você revisitar quando quiser.`
          : 'Entre na sua conta para gerar a leitura personalizada.'}
      />
      {kind === 'minha_jornada' && user && bioDone && (
        <div className="mt-5">
          <button type="button" onClick={() => setEditContext(true)} className="t-caption text-gold underline-offset-2 hover:underline">
            Meu Contexto Pessoal — revisar respostas, relato e acontecimentos
          </button>
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button
          disabled={!user || start.isPending}
          onClick={() => start.mutate({})}
        >
          {start.isPending ? 'Iniciando…' : 'Gerar minha leitura'}
        </Button>
        {!user && <Button variant="outline" asChild><Link to="/entrar">Entrar</Link></Button>}
        {start.isError && <p role="alert" className="t-caption text-red-300">{(start.error as Error).message}</p>}
      </div>
    </div>
  );
}

export function EssenciaPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Nível 2</p>
        <h1 className="t-h1 mt-2 text-ivory">Minha Essência</h1>
        <p className="t-body mt-3 text-lavender">
          Tudo em você está conectado. Uma leitura que revela como as energias da sua matriz se relacionam — salva para você revisitar sempre.
        </p>
      </header>
      <Gate
        feature="essence.report"
        productId="essencia"
        title="Minha Essência"
        description="Descubra como todas as partes de você se conectam — a leitura integrada da sua matriz."
      >
        <ReadingBook kind="minha_essencia" />
      </Gate>
    </div>
  );
}

export function JornadaPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Nível 3</p>
        <h1 className="t-h1 mt-2 text-ivory">Minha Jornada</h1>
        <p className="t-body mt-3 text-lavender">
          Nenhuma história é igual à sua. Integre as energias da sua matriz às experiências que decidir contar.
        </p>
      </header>
      <Gate
        feature="journey.report"
        productId="jornada"
        title="Minha Jornada"
        description="Sua matriz encontra a história que você viveu — a leitura completa integrada à sua biografia e aos seus ciclos."
      >
        <ReadingBook kind="minha_jornada" />
        <Button asChild variant="outline" className="self-start">
          <Link to="/app/diario">Abrir o Diário</Link>
        </Button>
      </Gate>
    </div>
  );
}
