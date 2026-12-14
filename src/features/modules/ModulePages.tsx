import * as React from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { arcanaRoman } from '@domain/index';
import { useMatrix } from '@/features/matrix/matrix-context';
import { useAuth } from '@/features/auth/auth-context';
import { usePublishedPractices } from '@/features/reading/content-service';
import { supabase } from '@/lib/supabase';
import {
  useProducts, useProductQuote, usePurchase, useCreditBalance,
  useMySubscription, formatBRL, type CommerceProduct,
} from '@/features/commerce/commerce-service';
import {
  BreathingCircle,
} from '@/components/geometria';
import { Button } from '@/components/ui/button';
import { Badge, ContentPending, ErrorState, CentelhaLoading } from '@/components/ui/feedback';
import { Separator } from '@/components/ui/primitives';
import { ArchetypeGallery } from './ArchetypeGallery';
import { PersonalLibrary } from './PersonalLibrary';
import { TempleArtwork } from './TempleArtwork';
import { JourneyCardFrame, JourneyDivider, JourneyBenefits, JourneyWaves, JourneyMark } from './JourneyVisuals';
import { ORACLE_QUESTIONS } from './oracle-questions';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { ArrowUp, ShieldCheck, UserRound, Sparkles } from 'lucide-react';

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
      const result = await askOracle(question.trim());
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
          <p className="t-body mt-3 whitespace-pre-wrap break-words text-ivory">{answer.text}</p>
          {answer.citations.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{answer.citations.map(c => <Badge key={c.ref} variant="muted">{c.ref} · {c.title}</Badge>)}</div>}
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
    </div>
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
  const owned = !!(quote && !quote.eligible && quote.reason === 'você já possui este nível');
  const recommended = product.id === 'essencia';

  return (
    <JourneyCardFrame kind={product.id} highlight={recommended} owned={owned}>
      <div className="mm-journey-card-heading">
        <p className="t-eyebrow text-gold">{product.pillar}</p>
        <h2 className="t-h3 text-ivory">{product.name}</h2>
        {owned ? <span className="mm-journey-tag">Sua jornada</span> : recommended ? <span className="mm-journey-tag">Leitura integrada</span> : null}
        {product.copy && <p className="mm-journey-copy t-caption text-lavender">{product.copy}</p>}
      </div>
      {quote?.eligible && !owned && (
        <div className="mm-journey-price">
          <p className="t-h2 text-ivory">{formatBRL(quote.final_cents ?? product.price_cents)}</p>
          {quote.is_upgrade && !!quote.deduction_cents && <p className="t-caption text-lavender line-through">{formatBRL(quote.price_cents ?? 0)}</p>}
          <p className="t-caption text-lavender">Pagamento único · acesso permanente</p>
          {quote.is_upgrade && !!quote.deduction_cents && <p className="t-caption text-gold">Abatimento de {formatBRL(quote.deduction_cents)}</p>}
        </div>
      )}
      <JourneyDivider/>
      <ul className="mm-journey-features t-body text-lavender">
        {(MAIN_PRODUCT_FEATURES[product.id] ?? []).map(i => <li key={i}><span aria-hidden="true">✦</span><span>{i}</span></li>)}
      </ul>
      <div className="mm-journey-action">
        {!user ? (
          <Button className="w-full" variant={recommended?'default':'outline'} asChild><Link to="/entrar">Entrar para adquirir</Link></Button>
        ) : !quote ? (
          <p role="status" className="t-caption text-lavender">Carregando…</p>
        ) : owned ? (
          <Button className="w-full" variant="outline" disabled>Adquirido · acesso permanente</Button>
        ) : quote.eligible ? (
          <Button
            className="w-full"
            variant={recommended?'default':'outline'}
            disabled={purchase.isPending}
            onClick={() => {
              setError(null);
              purchase.mutate({ productId: product.id }, { onError: (e) => setError(e.message) });
            }}
          >
            {purchase.isPending ? 'Processando…' : quote.is_upgrade ? `Fazer upgrade · ${formatBRL(quote.final_cents ?? 0)}` : 'Adquirir'}
          </Button>
        ) : (
          <p className="t-caption text-lavender">{quote.reason}</p>
        )}
        {error && <p role="alert" className="t-caption mt-2 text-red-300">{error}</p>}
      </div>
    </JourneyCardFrame>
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
    <section className="mm-journey-universe">
      <JourneyWaves wide/>
      <div className="mm-journey-universe-content">
      <div className="mm-journey-universe-head">
        <JourneyMark kind="universo"/>
        <div className="min-w-0">
          <p className="t-eyebrow text-gold">{product.pillar}</p>
          <h2 className="t-h2 mt-1 text-ivory">{product.name}</h2>
          <p className="t-body mt-2 max-w-xl text-lavender">{product.copy}</p>
        </div>
        <p className="mm-journey-universe-price t-h2 text-ivory">{formatBRL(product.price_cents)}<span className="t-caption text-lavender">/mês</span></p>
      </div>
      <ul className="mm-journey-universe-features t-body mt-5 grid gap-2 text-lavender sm:grid-cols-2">
        <li>30 créditos mensais para o Oráculo</li>
        <li>Uma Conexão de Almas por mês</li>
        <li>Catálogo exclusivo do Templo Interior</li>
        <li>Conteúdos arquetípicos aprofundados</li>
      </ul>
      <p className="t-caption mt-3 text-lavender">
        Exige uma leitura individual (Minha Matriz Completa ou superior). Créditos e
        conexão mensais não acumulam entre ciclos. Cancele quando quiser. Suas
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
    </section>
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
  const main = (products ?? []).filter((p) => p.kind === 'one_time' && p.rank > 0).sort((a,b)=>a.rank-b.rank);
  const universo = (products ?? []).find((p) => p.id === 'meu_universo');

  return (
    <div className="mm-journeys mm-journeys-private">
      <header className="mm-journey-page-heading text-center">
        <p className="mm-journey-kicker t-eyebrow text-gold"><span aria-hidden="true">✦</span> Jornadas <span aria-hidden="true">✦</span></p>
        <h1 className="t-h1 mt-2 text-ivory">Descobrir · Compreender · <em className="editorial-accent">Integrar.</em></h1>
        <p className="t-body mx-auto mt-3 max-w-xl text-lavender">
          Três níveis cumulativos de leitura. Pagamento único, acesso permanente.
          Quem já tem um nível paga só a diferença no upgrade.
        </p>
        <p className="t-caption mt-2 text-lavender/60">Ambiente sandbox · sem cobrança real.</p>
      </header>

      <div className="mm-journey-grid">
        {main.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>

      <JourneyBenefits/>

      {universo && <UniversoCard product={universo} />}

      {user && <CreditPacks />}

      <p className="t-caption mx-auto max-w-2xl text-center text-lavender/70">
        Produtos relacionais (Conexão de Almas, Nossa Conexão…) aparecem dentro de
        Conexões. Mesas da Vida avulsas aparecem na Roda da Vida. Memórias da Alma
        avulsas aparecem na página de Memórias.
      </p>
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
    <div className="mm-journeys mm-journeys-public">
      <header className="mm-journey-page-heading text-center">
        <p className="mm-journey-kicker t-eyebrow text-gold"><span aria-hidden="true">✦</span> Jornadas <span aria-hidden="true">✦</span></p>
        <h1 className="t-h1 mt-3 text-ivory">Descobrir · Compreender · <em className="editorial-accent">Integrar.</em></h1>
        <p className="t-body mx-auto mt-4 max-w-2xl text-lavender">
          Visualize gratuitamente as 32 posições da sua matriz. Depois, escolha a
          profundidade da sua leitura: pagamento único, acesso permanente, e cada
          nível contempla o anterior.
        </p>
      </header>

      <div className="mm-journey-grid">
        {display.map(p => (
          <JourneyCardFrame key={p.id} kind={p.id} highlight={p.id==='essencia'}>
            <div className="mm-journey-card-heading">
              <p className="t-eyebrow text-gold">{p.pillar}</p>
              <h2 className="t-h3 text-ivory">{p.name}</h2>
              {p.id==='essencia' && <span className="mm-journey-tag">Leitura integrada</span>}
              {p.copy && <p className="mm-journey-copy t-caption text-lavender">{p.copy}</p>}
            </div>
            <div className="mm-journey-price">
              <p className="t-h2 text-ivory">{formatBRL(p.price_cents)}</p>
              <p className="t-caption text-lavender">Pagamento único · acesso permanente</p>
            </div>
            <JourneyDivider/>
            <ul className="mm-journey-features t-body text-lavender">
              {(MAIN_PRODUCT_FEATURES[p.id] ?? []).map(i => <li key={i}><span aria-hidden="true">✦</span><span>{i}</span></li>)}
            </ul>
            <div className="mm-journey-action">
              <Button className="w-full" variant={p.id==='essencia'?'default':'outline'} asChild><Link to="/calcular">Começar pela matriz</Link></Button>
            </div>
          </JourneyCardFrame>
        ))}
      </div>
      <JourneyBenefits/>

      <section className="mm-journey-universe mm-journey-connection">
        <JourneyWaves wide/>
        <div className="mm-journey-universe-content mm-journey-universe-head">
          <JourneyMark kind="universo"/>
          <div className="min-w-0">
            <p className="t-eyebrow text-gold">Experiência complementar</p>
            <h2 className="t-h2 mt-1 text-ivory">Conexão de Almas</h2>
          </div>
          <p className="t-body text-lavender">Explore os vínculos e aprendizados compartilhados. Disponível por conexão para quem já possui uma leitura individual.</p>
        </div>
      </section>

      <div className="mm-journey-universe mm-journey-upgrade text-center"><JourneyWaves wide/><div className="mm-journey-universe-content">
        <p className="t-ui text-ivory">Já tem um nível?</p>
        <p className="t-body mt-2 text-lavender">
          O upgrade abate o que você já adquiriu. Você nunca paga duas vezes pela
          mesma leitura. A assinatura Meu Universo é oferecida dentro da plataforma,
          como continuidade da experiência.
        </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Perfil ---------- */

export function PerfilPage() {
  const { user, signOut } = useAuth();
  const [profileTab,setProfileTab]=React.useState<'account'|'library'>('account');
  return (
    <div className="mm-profile mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Perfil</p>
        <h1 className="t-h1 mt-2 text-ivory">Seu espaço pessoal</h1><p className="t-body mt-3 text-lavender">Gerencie sua conta, seu acesso e suas preferências de privacidade.</p>
      </header>
      <div className="mm-profile-tabs" role="group" aria-label="Áreas do perfil"><Button variant={profileTab==='account'?'secondary':'ghost'} aria-pressed={profileTab==='account'} onClick={()=>setProfileTab('account')}>Minha conta</Button><Button variant={profileTab==='library'?'secondary':'ghost'} aria-pressed={profileTab==='library'} onClick={()=>setProfileTab('library')}>Minha Biblioteca</Button></div>
      {profileTab==='library'?<PersonalLibrary key={user?.id??'guest'}/>:<>
      <div className="mm-profile-card mm-editorial-panel rounded-2xl border p-6 sm:p-8">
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

/* ---------- Essência / Jornada (níveis IA) ---------- */

const INTERVIEW_QUESTIONS = [
  'Que fase da vida você sente que está atravessando agora?',
  'O que você gostaria de compreender melhor sobre si mesma(o)?',
  'Há algum padrão que se repete nas suas relações ou escolhas?',
];

function AiReadingPanel({ kind }: { kind: 'minha_essencia' | 'minha_jornada' }) {
  const { user } = useAuth();
  const { result } = useMatrix();
  const [reading, setReading] = React.useState<{ text: string; citations: { ref: string; title: string }[]; provider: string } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [showInterview, setShowInterview] = React.useState(false);
  const [answers, setAnswers] = React.useState<string[]>(INTERVIEW_QUESTIONS.map(() => ''));

  const run = async () => {
    setBusy(true); setError(null);
    try {
      const { generateReading } = await import('@/features/ai/ai-service');
      const interview = kind === 'minha_jornada'
        ? INTERVIEW_QUESTIONS.map((q, i) => ({ q, a: answers[i] })).filter((i) => i.a.trim())
        : undefined;
      const r = await generateReading(kind, interview?.length ? { interview } : {});
      setReading({ text: r.text, citations: r.citations, provider: r.provider });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao gerar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-line bg-plum-deep/60 p-6">
      {!reading && !error && (
        <ContentPending
          description={user
            ? 'Pronto para gerar — a leitura cruza sua matriz salva com a biblioteca editorial publicada e cita as fichas utilizadas.'
            : 'Entre na sua conta para gerar a leitura personalizada.'}
        />
      )}
      {error && <ErrorState description={error} />}
      {reading && (
        <div className="prose-reading">
          <p className="t-body whitespace-pre-wrap text-ivory">{reading.text}</p>
          {reading.citations.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {reading.citations.map((c) => <Badge key={c.ref} variant="muted">{c.ref} · {c.title}</Badge>)}
            </div>
          )}
        </div>
      )}
      {kind === 'minha_jornada' && user && (
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setShowInterview((v) => !v)}
            className="t-caption text-gold underline-offset-2 hover:underline"
          >
            {showInterview ? 'Ocultar entrevista guiada' : 'Responder entrevista guiada (opcional, aprofunda a leitura)'}
          </button>
          {showInterview && (
            <div className="mt-3 flex flex-col gap-3">
              {INTERVIEW_QUESTIONS.map((q, i) => (
                <div key={q} className="flex flex-col gap-1.5">
                  <label htmlFor={`iv-${i}`} className="t-caption text-lavender">{q}</label>
                  <textarea
                    id={`iv-${i}`}
                    value={answers[i]}
                    onChange={(e) => setAnswers((a) => a.map((v, j) => (j === i ? e.target.value : v)))}
                    rows={2}
                    className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold"
                  />
                </div>
              ))}
              <p className="t-caption text-lavender/70">
                Suas respostas entram apenas nesta leitura — não ficam salvas nem treinam modelos.
              </p>
            </div>
          )}
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button onClick={run} disabled={busy || !user}>
          {busy ? 'Gerando…' : reading ? 'Gerar novamente' : 'Gerar minha leitura'}
        </Button>
        {!user && <Button variant="outline" asChild><Link to="/entrar">Entrar</Link></Button>}
        {user && !result && (
          <Button variant="outline" asChild><Link to="/calcular">Calcular matriz</Link></Button>
        )}
      </div>
      <p className="t-caption mt-3 text-lavender/70">
        Consome cota mensal do seu plano.
      </p>
    </div>
  );
}

export function EssenciaPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Nível 2</p>
        <h1 className="t-h1 mt-2 text-ivory">Minha Essência</h1>
        <p className="t-body mt-3 text-lavender">
          Tudo em você está conectado. Explore como as energias da sua matriz se relacionam e descubra novas perspectivas sobre sua essência.
        </p>
      </header>
      <AiReadingPanel kind="minha_essencia" />
    </div>
  );
}

export function JornadaPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Nível 3</p>
        <h1 className="t-h1 mt-2 text-ivory">Minha Jornada</h1>
        <p className="t-body mt-3 text-lavender">
          Nenhuma história é igual à sua. Integre as energias da sua matriz às experiências que escolher compartilhar, com respeito à sua privacidade.
        </p>
      </header>
      <AiReadingPanel kind="minha_jornada" />
      <Button asChild variant="outline" className="self-start">
        <Link to="/app/diario">Abrir o Diário</Link>
      </Button>
    </div>
  );
}
