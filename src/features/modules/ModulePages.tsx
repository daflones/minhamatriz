import * as React from 'react';
import { Link } from 'react-router-dom';
import { ARCANA, arcanaRoman } from '@domain/index';
import { useMatrix } from '@/features/matrix/matrix-context';
import { useAuth } from '@/features/auth/auth-context';
import { persistJournalEntry } from '@/features/matrix/matrix-persistence';
import { useArcanaRepresentation, usePublishedPractices } from '@/features/reading/content-service';
import { EnergyManifestations } from './EnergyManifestations';
import {
  BreathingCircle, ArchetypeHalo,
} from '@/components/geometria';
import { Button } from '@/components/ui/button';
import { Badge, ContentPending, EmptyState, ErrorState } from '@/components/ui/feedback';
import { Separator } from '@/components/ui/primitives';
import { useParams } from 'react-router-dom';
import { ArchetypeGallery } from './ArchetypeGallery';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { ArrowUp, BookOpen, PenLine, ShieldCheck, UserRound, Sparkles } from 'lucide-react';

/* ---------- Arquetipos ---------- */

const REPRESENTATIONS: { key: 'mitologia' | 'cosmovisao' | 'indigena' | 'natureza'; label: string }[] = [
  { key: 'mitologia', label: 'Mitologia' },
  { key: 'cosmovisao', label: 'Cosmovisão' },
  { key: 'indigena', label: 'Inspiração indígena' },
  { key: 'natureza', label: 'Forças da natureza' },
];

export function ArquetiposPage() {
  return <ArchetypeGallery />;
}

export function ArcanoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { result } = useMatrix();
  const arcana = ARCANA.find((a) => a.id === Number(id));
  const [rep, setRep] = React.useState<string>('mitologia');

  if (!arcana) return <EmptyState title="Energia inexistente" />;

  const myHouses = result
    ? Object.entries(result.positions).filter(([, v]) => v === arcana.id).map(([k]) => k)
    : [];

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="relative text-center">
        <ArchetypeHalo size={220} intensity={0.8} className="absolute left-1/2 top-0 -translate-x-1/2 -z-10 opacity-80" />
        <p className="t-matrix-number text-6xl text-gold">{arcana.id}</p>
        <h1 className="t-h1 mt-2 text-ivory">{arcanaRoman(arcana.id)} — {arcana.name}</h1>
        <p className="t-lead mt-2 text-gold">{arcana.essence}</p>
      </header>

      {myHouses.length > 0 && (
        <p className="t-caption rounded-lg border border-gold/25 bg-gold/5 p-3 text-center text-lavender">
          Presente na sua matriz: {myHouses.join(' · ')}
        </p>
      )}

      <section className="flex flex-col gap-4">
        <p className="t-eyebrow text-center text-lavender">Simbolismo arquetípico</p>
        <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label="Lentes de contemplação">
          {REPRESENTATIONS.map((r) => (
            <button
              key={r.key}
              role="tab"
              aria-selected={rep === r.key}
              onClick={() => setRep(r.key)}
              className={`rounded-full border px-4 py-1.5 text-[0.78rem] transition-colors ${
                rep === r.key ? 'border-gold bg-gold/15 text-gold' : 'border-line text-lavender hover:border-line-strong'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <ArcanaRepPanel arcanaId={arcana.id} representation={rep} repLabel={REPRESENTATIONS.find((r) => r.key === rep)?.label ?? rep} arcanaName={arcana.name} />
      </section>

      <EnergyManifestations energyId={arcana.id} energyName={arcana.name} />

      <EnergyPractices arcanaId={arcana.id} />
    </article>
  );
}

function EnergyPractices({ arcanaId }: { arcanaId: number }) {
  const published = usePublishedPractices();
  const items = (published.data ?? []).filter((p) => p.arcanaId === arcanaId);
  if (!items.length) return null;
  return (
    <section className="flex flex-col gap-4">
      <Separator />
      <h2 className="t-card text-center text-ivory">Práticas de integração</h2>
      <ul className="flex flex-col gap-3">
        {items.map((p) => (
          <li key={p.id} className="rounded-xl border border-line bg-plum-deep/60 p-4">
            <p className="t-ui text-ivory">{p.title}</p>
            <p className="t-caption mt-2 whitespace-pre-wrap text-lavender">{p.bodyText}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ArcanaRepPanel({ arcanaId, representation, repLabel, arcanaName }: { arcanaId: number; representation: string; repLabel: string; arcanaName: string }) {
  const rep = useArcanaRepresentation(arcanaId, representation);
  return (
    <div className="rounded-2xl border border-line bg-plum-deep/60 p-6">
      {rep.data ? (
        <div className="prose-reading">
          <h3 className="t-card text-ivory">{rep.data.title}</h3>
          <p className="t-body mt-3 whitespace-pre-wrap text-lavender">{rep.data.bodyText}</p>
        </div>
      ) : (
        <ContentPending
          description={`A representação “${repLabel}” de ${arcanaName} está em redação editorial. Esta lente oferece uma forma de contemplar a energia — as manifestações artísticas da coleção chegam em 2026.`}
        />
      )}
    </div>
  );
}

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
            <div className="mm-temple-art" data-kind={kind} aria-hidden="true"><span /><span /><span /></div>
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

interface JournalEntry { id: string; text: string; createdAt: string }
const JOURNAL_KEY = 'mm:diario';

export function DiarioPage() {
  const { user } = useAuth();
  const [entries, setEntries] = React.useState<JournalEntry[]>(() => {
    try { return JSON.parse(localStorage.getItem(JOURNAL_KEY) ?? '[]'); } catch { return []; }
  });
  const [text, setText] = React.useState('');

  // Load from journal_entries when authed; localStorage is the offline fallback.
  React.useEffect(() => {
    if (!user) return;
    void (async () => {
      const { supabase } = await import('@/lib/supabase');
      if (!supabase) return;
      const { data } = await supabase
        .from('journal_entries')
        .select('id, body, created_at')
        .order('created_at', { ascending: false })
        .limit(200);
      if (data && data.length) {
        setEntries(data.map((r) => ({ id: r.id as string, text: r.body as string, createdAt: r.created_at as string })));
      }
    })();
  }, [user]);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const body = text.trim();
    const next = [{ id: crypto.randomUUID(), text: body, createdAt: new Date().toISOString() }, ...entries];
    setEntries(next);
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(next));
    void persistJournalEntry(body);
    setText('');
  };

  return (
    <div className="mm-journal mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Diário da Jornada</p>
        <h1 className="t-h1 mt-2 text-ivory">As páginas da sua história.</h1>
        <p className="t-body mt-3 text-lavender">
          Escreva livremente. Suas anotações são privadas por padrão e nunca
          alimentam leituras ou anúncios sem consentimento explícito.
          {!entries.length && ' Neste ambiente local, são guardadas apenas neste navegador.'}
        </p>
      </header>
      <form onSubmit={add} className="mm-journal-paper flex flex-col gap-3 rounded-2xl border p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="t-eyebrow flex items-center gap-2 text-gold"><PenLine className="h-4 w-4" /> Nova página</p><time className="t-caption text-lavender">{new Date().toLocaleDateString("pt-BR", {day:"numeric", month:"long",year:"numeric"})}</time></div>
        <label htmlFor="journal-entry" className="sr-only">Nova entrada do diário</label>
        <textarea
          id="journal-entry"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder="O que está vivo em você hoje?"
          className="mm-journal-input w-full rounded-xl p-4 text-ivory placeholder:text-lavender/60 focus-visible:outline-2 focus-visible:outline-gold"
        />
        <Button type="submit" className="self-end" disabled={!text.trim()}>Guardar entrada</Button>
      </form>
      <h2 className="t-h3 flex items-center gap-3 text-ivory"><BookOpen className="h-5 w-5 text-gold" /> Minhas páginas</h2>
      <ul className="mm-journal-entries space-y-3">
        {entries.map((en) => (
          <li key={en.id} className="mm-journal-entry mm-editorial-panel rounded-xl border p-5">
            <p className="t-caption text-lavender/70">{new Date(en.createdAt).toLocaleString('pt-BR')}</p>
            <p className="t-body mt-2 whitespace-pre-wrap text-ivory">{en.text}</p>
          </li>
        ))}
      </ul>
      {entries.length === 0 && <EmptyState title="O diário ainda está em branco" description="A primeira página espera por você." />}
    </div>
  );
}

/* ---------- Oráculo ---------- */

export function OraculoPage() {
  const { user } = useAuth();
  const [question, setQuestion] = React.useState('');
  const [answer, setAnswer] = React.useState<{ text: string; citations: { ref: string; title: string }[]; provider: string } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [asked, setAsked] = React.useState('');
  const suggestions = ['Como funciona a Matriz do Destino?', 'O que são as energias arquetípicas?', 'Como posso explorar minha matriz?'];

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
        <p className="t-body mt-3 text-lavender">Um espaço para suas perguntas, descobertas e reflexões, fundamentado nas leituras publicadas.</p>
      </header>
      <section className="mm-oracle-surface mm-editorial-panel rounded-2xl border p-5 sm:p-7" aria-label="Conversa com seu Oráculo">
        {!asked && <div className="grid gap-2">
          <p className="t-eyebrow mb-2 text-gold">Comece por aqui</p>
          {suggestions.map(q => <button key={q} type="button" onClick={() => setQuestion(q)} className="mm-oracle-suggestion"><Sparkles className="h-4 w-4 shrink-0 text-gold" /><span>{q}</span><ArrowUp className="ml-auto h-4 w-4 shrink-0 text-lavender" /></button>)}
        </div>}
        {asked && <div className="mm-oracle-question"><p className="t-eyebrow mb-2 text-gold">Você</p><p className="whitespace-pre-wrap break-words text-ivory">{asked}</p></div>}
        {busy && <div className="mm-oracle-reply" role="status"><span className="mm-oracle-dot" /> Seu Oráculo está preparando a resposta…</div>}
        {answer && <div className="mm-oracle-reply" role={answer.provider === 'error' ? 'alert' : undefined}>
          <div className="flex items-center gap-3"><LogoSymbol className="h-7 w-7 text-gold" /><p className="t-eyebrow text-gold">Seu Oráculo</p></div>
          <p className="t-body mt-3 whitespace-pre-wrap break-words text-ivory">{answer.text}</p>
          {answer.citations.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{answer.citations.map(c => <Badge key={c.ref} variant="muted">{c.ref} · {c.title}</Badge>)}</div>}
        </div>}
        <form onSubmit={ask} className="mm-oracle-composer">
          <label htmlFor="oracle-q" className="sr-only">Sua pergunta</label>
          <textarea id="oracle-q" value={question} onChange={e => setQuestion(e.target.value)} rows={3} placeholder="Converse com seu Oráculo…" disabled={busy} className="w-full resize-y bg-transparent p-3 text-ivory placeholder:text-lavender/60 focus-visible:outline-2 focus-visible:outline-gold" />
          <div className="flex items-center justify-between gap-3 px-3 pb-3"><span className="t-caption text-lavender">Uma pergunta de cada vez</span><Button type="submit" size="icon" aria-label="Enviar pergunta" disabled={busy || !question.trim()}><ArrowUp /></Button></div>
        </form>
      </section>
      {!user && (
        <aside className="rounded-xl border border-line bg-obsidian-sunken/60 p-4">
          <p className="t-caption text-lavender">
            Sem conta conectada, o Oráculo responde apenas com a base pública.
            Cotas, histórico e leituras personalizadas exigem login.
          </p>
        </aside>
      )}
    </div>
  );
}

/* ---------- Planos + checkout sandbox ---------- */

const SANDBOX_PLANS = [
  {
    id: 'free' as const, name: 'Gratuito', quota: 0,
    items: ['Matriz completa (32 posições)', 'Roda da vida e 16 capítulos', 'Propósitos, canais e chakras', '1 conexão de compatibilidade'],
  },
  {
    id: 'essencia' as const, name: 'Minha Essência', quota: 50, badge: 'Nível 2',
    items: ['Tudo do gratuito', 'Leitura aprofundada das casas', 'Essência com IA sobre a base editorial', '50 leituras com IA/mês', '10 conexões'],
  },
  {
    id: 'jornada' as const, name: 'Minha Jornada', quota: 300, badge: 'Nível 3',
    items: ['Tudo da Essência', 'Jornada com IA + sua história', 'Perguntas ao Oráculo', '300 leituras com IA/mês', '50 conexões'],
  },
];

export function PlanosPage() {
  const { user } = useAuth();
  const [active, setActive] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!user) return;
    void (async () => {
      const { supabase } = await import('@/lib/supabase');
      const { data } = await supabase!
        .from('subscriptions').select('plan_id')
        .eq('status', 'active').order('created_at', { ascending: false }).limit(1);
      setActive(data?.[0]?.plan_id ?? 'free');
    })();
  }, [user]);

  /** Checkout sandbox: RPC sandbox_checkout (provider 'manual') — troca por sessão Stripe quando houver chaves. */
  const checkoutSandbox = async (planId: string) => {
    if (!user) return;
    setBusy(planId); setMessage(null);
    const { supabase } = await import('@/lib/supabase');
    const { error } = await supabase!.rpc('sandbox_checkout', { p_plan_id: planId });
    setBusy(null);
    if (error) setMessage(`Erro: ${error.message}`);
    else { setActive(planId); setMessage(`Plano ${planId} ativado (sandbox — sem cobrança).`); }
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="text-center">
        <p className="t-eyebrow text-gold">Planos</p>
        <h1 className="t-h1 mt-2 text-ivory">Escolha a sua profundidade</h1>
        <p className="t-body mx-auto mt-3 max-w-xl text-lavender">
          Ambiente de desenvolvimento — checkout em modo <strong>sandbox</strong>
          {' '}(provider manual, sem cobrança). O checkout Stripe entra com as chaves.
        </p>
      </header>
      {message && <p role="status" className="t-caption mx-auto rounded-lg border border-gold/25 bg-gold/5 px-4 py-2 text-gold">{message}</p>}
      <div className="grid gap-4 lg:grid-cols-3">
        {SANDBOX_PLANS.map((p) => {
          const isActive = active === p.id;
          return (
            <div key={p.id} className={`flex flex-col rounded-2xl border p-6 ${isActive ? 'border-gold bg-gold/5' : 'border-line bg-plum-deep/60'}`}>
              <div className="flex items-center justify-between">
                <h2 className="t-card text-ivory">{p.name}</h2>
                {isActive ? <Badge variant="gold">ativo</Badge> : p.badge && <Badge variant="muted">{p.badge}</Badge>}
              </div>
              <ul className="t-body mt-4 flex-1 list-inside list-disc space-y-2 text-lavender">
                {p.items.map((i) => <li key={i}>{i}</li>)}
              </ul>
              {p.id === 'free' ? (
                <Button className="mt-6" variant="outline" asChild={!user}>
                  {user ? <span>Plano base</span> : <Link to="/calcular">Começar grátis</Link>}
                </Button>
              ) : user ? (
                <Button
                  className="mt-6" variant={isActive ? 'outline' : 'default'}
                  disabled={isActive || busy === p.id}
                  onClick={() => void checkoutSandbox(p.id)}
                >
                  {busy === p.id ? 'Ativando…' : isActive ? 'Plano atual' : 'Ativar (sandbox)'}
                </Button>
              ) : (
                <Button className="mt-6" variant="outline" asChild>
                  <Link to="/entrar">Entrar para assinar</Link>
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Perfil ---------- */

export function PerfilPage() {
  const { user, signOut } = useAuth();
  return (
    <div className="mm-profile mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Perfil</p>
        <h1 className="t-h1 mt-2 text-ivory">Seu espaço pessoal</h1><p className="t-body mt-3 text-lavender">Gerencie sua conta, seu acesso e suas preferências de privacidade.</p>
      </header>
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
    </div>
  );
}

function QuotaPanel() {
  const { user } = useAuth();
  const [info, setInfo] = React.useState<{ plan: string; quota: number; used: number } | null>(null);

  React.useEffect(() => {
    if (!user) return;
    void (async () => {
      const { supabase } = await import('@/lib/supabase');
      if (!supabase) return;
      const month = new Date().toISOString().slice(0, 7) + '-01';
      const [{ data: sub }, { data: usage }] = await Promise.all([
        supabase.from('subscriptions').select('plan_id').eq('status', 'active').limit(1),
        supabase.from('ai_usage_monthly').select('requests').eq('month', month).limit(1),
      ]);
      const planId = (sub?.[0]?.plan_id as string | undefined) ?? 'free';
      const { data: plan } = await supabase.from('plans').select('ai_monthly_quota').eq('id', planId).single();
      setInfo({ plan: planId, quota: plan?.ai_monthly_quota ?? 0, used: usage?.[0]?.requests ?? 0 });
    })();
  }, [user]);

  if (!info) return null;
  const pct = info.quota > 0 ? Math.min(100, Math.round((info.used / info.quota) * 100)) : 0;
  return (
    <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-5">
      <div className="flex items-center justify-between">
        <p className="t-ui text-ivory">Leituras com IA</p>
        <Badge variant={info.plan === 'free' ? 'muted' : 'gold'}>{info.plan}</Badge>
      </div>
      {info.quota > 0 ? (
        <>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-plum">
            <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="t-caption mt-2 text-lavender">
            {info.used} de {info.quota} leituras este mês
          </p>
        </>
      ) : (
        <p className="t-caption mt-2 text-lavender">
          O plano gratuito não inclui leituras com IA —{' '}
          <Link to="/app/planos" className="text-gold underline-offset-2 hover:underline">ver planos</Link>.
        </p>
      )}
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
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 py-10 text-center">
      <p className="t-eyebrow text-gold">Boas-vindas</p>
      <h1 className="t-h1 text-ivory">Seu universo está <em className="editorial-accent">desenhado.</em></h1>
      <p className="t-lead text-lavender">
        {result
          ? 'Sua matriz foi calculada e vinculada à sua conta. Comece pela essência — e siga o mapa no seu ritmo.'
          : 'Para completar seu universo, calcule sua matriz a partir da data de nascimento.'}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg" asChild>
          <Link to={result ? '/app' : '/calcular'}>{result ? 'Ir para o Meu Universo' : 'Calcular minha matriz'}</Link>
        </Button>
      </div>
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
