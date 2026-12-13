import * as React from 'react';
import { Link } from 'react-router-dom';
import { ARCANA, arcanaRoman } from '@domain/index';
import { useMatrix } from '@/features/matrix/matrix-context';
import { useAuth } from '@/features/auth/auth-context';
import { persistJournalEntry } from '@/features/matrix/matrix-persistence';
import { Button } from '@/components/ui/button';
import { Badge, ContentPending, EmptyState } from '@/components/ui/feedback';
import { Separator } from '@/components/ui/primitives';
import { useParams } from 'react-router-dom';

/* ---------- Arquetipos ---------- */

const REPRESENTATIONS: { key: 'mitologia' | 'cosmovisao' | 'indigena' | 'natureza'; label: string }[] = [
  { key: 'mitologia', label: 'Mitologia' },
  { key: 'cosmovisao', label: 'Cosmovisão' },
  { key: 'indigena', label: 'Inspiração indígena' },
  { key: 'natureza', label: 'Forças da natureza' },
];

export function ArquetiposPage() {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Arquetipos</p>
        <h1 className="t-h1 mt-2 text-ivory">Os 22 Arcanos</h1>
        <p className="t-body mt-3 max-w-2xl text-lavender">
          Cada arcano é um prisma vivo — quatro formas de contemplá-lo: mitologia,
          cosmovisão, inspiração indígena e forças da natureza. As representações
          de 1750 inspiram; as de 2026 recriam.
        </p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ARCANA.map((a) => (
          <li key={a.id}>
            <Link
              to={`/app/arquetipos/${a.id}`}
              className="group flex items-center gap-3 rounded-xl border border-line bg-plum-deep/60 p-4 transition-colors hover:border-gold/50"
            >
              <span className="t-matrix-number flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 text-lg text-ivory">{a.id}</span>
              <div>
                <p className="t-ui text-ivory">{a.name}</p>
                <p className="t-caption text-lavender">{arcanaRoman(a.id)}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ArcanoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { result } = useMatrix();
  const arcana = ARCANA.find((a) => a.id === Number(id));
  const [rep, setRep] = React.useState<string>('mitologia');

  if (!arcana) return <EmptyState title="Arcano inexistente" />;

  const myHouses = result
    ? Object.entries(result.positions).filter(([, v]) => v === arcana.id).map(([k]) => k)
    : [];

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="text-center">
        <p className="t-matrix-number text-6xl text-gold">{arcana.id}</p>
        <h1 className="t-h1 mt-2 text-ivory">{arcanaRoman(arcana.id)} — {arcana.name}</h1>
      </header>

      {myHouses.length > 0 && (
        <p className="t-caption rounded-lg border border-gold/25 bg-gold/5 p-3 text-center text-lavender">
          Presente na sua matriz: {myHouses.join(' · ')}
        </p>
      )}

      <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label="Representações">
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

      <div className="rounded-2xl border border-line bg-plum-deep/60 p-6">
        <ContentPending
          description={`A representação “${REPRESENTATIONS.find((r) => r.key === rep)?.label}” de ${arcana.name} está em ilustração e redação editorial. Cada arcano terá quatro versões — e a coleção completa de cartas chega em 2026.`}
        />
      </div>
    </article>
  );
}

/* ---------- Templo Interior ---------- */

export function TemploPage() {
  const { result } = useMatrix();
  const practices = [
    ['Meditações', 'Práticas guiadas de presença para contemplar posições da matriz.'],
    ['Mantras', 'Sons e repetições vinculados aos arcanos.'],
    ['Afirmações', 'Declarações de integração para trabalhar padrões.'],
    ['Conexão Arquetípica', 'Prática de contato com a representação do arcano.'],
    ['Rituais', 'Gestos simbólicos de passagem e intenção.'],
    ['Respirações', 'Práticas somáticas de ancoragem.'],
  ];
  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Templo Interior</p>
        <h1 className="t-h1 mt-2 text-ivory">Práticas de integração</h1>
        <p className="t-body mt-3 max-w-2xl text-lavender">
          Espaço de contemplação para transformar a leitura em vivência —
          meditações, mantras, afirmações e rituais vinculados à sua matriz.
        </p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {practices.map(([title, desc]) => (
          <div key={title} className="rounded-xl border border-line bg-plum-deep/60 p-5">
            <h3 className="t-card text-ivory">{title}</h3>
            <p className="t-caption mt-2 text-lavender">{desc}</p>
            <Badge variant="muted" className="mt-3">Em preparação editorial</Badge>
          </div>
        ))}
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
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Diário da Jornada</p>
        <h1 className="t-h1 mt-2 text-ivory">Sua história, guardada com sigilo</h1>
        <p className="t-body mt-3 text-lavender">
          Escreva livremente. Suas anotações são privadas por padrão e nunca
          alimentam leituras ou anúncios sem consentimento explícito.
          {!entries.length && ' Neste ambiente local, são guardadas apenas neste navegador.'}
        </p>
      </header>
      <form onSubmit={add} className="flex flex-col gap-3">
        <label htmlFor="journal-entry" className="sr-only">Nova entrada do diário</label>
        <textarea
          id="journal-entry"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          placeholder="O que está vivo em você hoje?"
          className="w-full rounded-xl border border-line bg-plum-deep/60 p-4 text-ivory placeholder:text-lavender/40 focus-visible:outline-2 focus-visible:outline-gold"
        />
        <Button type="submit" className="self-end" disabled={!text.trim()}>Guardar entrada</Button>
      </form>
      <ul className="space-y-3">
        {entries.map((en) => (
          <li key={en.id} className="rounded-xl border border-line bg-plum-deep/40 p-4">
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

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setBusy(true);
    try {
      const { askOracle } = await import('@/features/ai/ai-service');
      const result = await askOracle(question.trim());
      setAnswer({ text: result.text, citations: result.citations, provider: result.provider });
    } catch (err) {
      setAnswer({ text: err instanceof Error ? err.message : 'Erro ao consultar.', citations: [], provider: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Oráculo</p>
        <h1 className="t-h1 mt-2 text-ivory">Pergunte à base viva</h1>
        <p className="t-body mt-3 text-lavender">
          Responde exclusivamente a partir das fichas editoriais publicadas,
          citando as fontes — nunca de memória de modelo.
        </p>
      </header>
      <form onSubmit={ask} className="flex flex-col gap-3">
        <label htmlFor="oracle-q" className="sr-only">Sua pergunta</label>
        <textarea
          id="oracle-q" value={question} onChange={(e) => setQuestion(e.target.value)} rows={3}
          placeholder="Ex.: o que significa a casa E na minha matriz?"
          className="w-full rounded-xl border border-line bg-plum-deep/60 p-4 text-ivory placeholder:text-lavender/40 focus-visible:outline-2 focus-visible:outline-gold"
        />
        <Button type="submit" className="self-end" disabled={busy || !question.trim()}>
          {busy ? 'Consultando…' : 'Perguntar'}
        </Button>
      </form>
      {answer && (
        <div className="rounded-2xl border border-line bg-plum-deep/60 p-5">
          <p className="t-body whitespace-pre-wrap text-ivory">{answer.text}</p>
          {answer.citations.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {answer.citations.map((c) => (
                <Badge key={c.ref} variant="muted">{c.ref} · {c.title}</Badge>
              ))}
            </div>
          )}
          <p className="t-caption mt-3 text-lavender/60">provedor: {answer.provider}</p>
        </div>
      )}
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

/* ---------- Planos ---------- */

export function PlanosPage() {
  const plans = [
    {
      name: 'Gratuito',
      items: ['Matriz completa (32 posições)', 'Roda da vida e 16 capítulos', 'Propósitos, canais e chakras', '1 conexão de compatibilidade'],
      cta: 'Começar grátis', to: '/calcular',
    },
    {
      name: 'Minha Essência',
      items: ['Tudo do gratuito', 'Leitura aprofundada das casas', 'Essência com IA sobre a base editorial', 'Práticas do Templo Interior'],
      cta: 'Em breve', to: null, badge: 'Nível 2',
    },
    {
      name: 'Minha Jornada',
      items: ['Tudo da Essência', 'Jornada com IA + sua história', 'Perguntas ilimitadas ao Oráculo', 'Leituras tradicionais completas'],
      cta: 'Em breve', to: null, badge: 'Nível 3',
    },
  ];
  return (
    <div className="flex flex-col gap-6">
      <header className="text-center">
        <p className="t-eyebrow text-gold">Planos</p>
        <h1 className="t-h1 mt-2 text-ivory">Escolha a sua profundidade</h1>
        <p className="t-body mx-auto mt-3 max-w-xl text-lavender">
          Valores ainda não confirmados — a monetização será ativada junto do
          lançamento comercial, sem cobranças neste ambiente.
        </p>
      </header>
      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((p) => (
          <div key={p.name} className="flex flex-col rounded-2xl border border-line bg-plum-deep/60 p-6">
            <div className="flex items-center justify-between">
              <h2 className="t-card text-ivory">{p.name}</h2>
              {p.badge && <Badge variant="gold">{p.badge}</Badge>}
            </div>
            <ul className="t-body mt-4 flex-1 list-inside list-disc space-y-2 text-lavender">
              {p.items.map((i) => <li key={i}>{i}</li>)}
            </ul>
            {p.to ? (
              <Button className="mt-6" asChild><Link to={p.to}>{p.cta}</Link></Button>
            ) : (
              <Button className="mt-6" variant="outline" disabled>{p.cta}</Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Perfil ---------- */

export function PerfilPage() {
  const { user, signOut } = useAuth();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Perfil</p>
        <h1 className="t-h1 mt-2 text-ivory">Sua conta</h1>
      </header>
      <div className="rounded-2xl border border-line bg-plum-deep/60 p-5">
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
      <ConsentsPanel />
    </div>
  );
}

/* ---------- Consentimentos granulares ---------- */

const CONSENT_ITEMS = [
  ['analytics', 'Análises de uso', 'Métricas anônimas de navegação para melhorar o produto.'],
  ['ai_reading', 'Leituras com IA', 'Permitir que a IA cruze sua matriz com a base editorial.'],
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

export function EssenciaPage() {
  const { result } = useMatrix();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header>
        <p className="t-eyebrow text-gold">Nível 2</p>
        <h1 className="t-h1 mt-2 text-ivory">Minha Essência</h1>
        <p className="t-body mt-3 text-lavender">
          Sínteses com IA que cruzam exclusivamente as posições da sua matriz
          com a biblioteca editorial — com citação das fichas.
        </p>
      </header>
      <div className="rounded-2xl border border-line bg-plum-deep/60 p-6">
        <ContentPending
          description="O motor de leitura com IA depende da base editorial publicada e dos adapters de provedor — contratos já definidos em packages/domain/contracts. Sem conteúdo publicado, não geramos texto inventado."
        />
        {result && (
          <p className="t-caption mt-4 text-lavender">
            Enquanto isso, explore a <Link to="/app/matriz" className="text-gold underline-offset-2 hover:underline">leitura tradicional da sua matriz</Link>.
          </p>
        )}
      </div>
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
          A leitura mais profunda — cruza sua matriz, a base editorial e a história
          que você escolher contar. Nunca usa dados de outras pessoas.
        </p>
      </header>
      <div className="rounded-2xl border border-line bg-plum-deep/60 p-6">
        <ContentPending
          description="O fluxo de entrevista guiada, consentimentos granulares e a geração supervisionada da Jornada serão ativados com o backend e a base de conhecimento. O diário já está disponível para registrar sua história."
        />
        <Button asChild variant="outline" className="mt-4">
          <Link to="/app/diario">Abrir o Diário</Link>
        </Button>
      </div>
    </div>
  );
}
