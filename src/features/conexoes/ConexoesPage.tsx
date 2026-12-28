import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Gem, HeartHandshake, Plus, Route, Sparkles, Trash2 } from 'lucide-react';
import {
  computePrimary, computeNatalMatrix, parseBirthDate, arcanaById, arcanaRoman,
  jointResult, findJointProgram, karmicKeyString, computeWheelIntervals, type RelationType, RELATION_TYPES,
} from '@domain/index';
import { useMatrix } from '@/features/matrix/matrix-context';
import { persistConnection } from '@/features/matrix/matrix-persistence';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/auth-context';
import { DateField } from '@/components/domain/DateField';
import { MatrixDiagram } from '@/components/domain/MatrixDiagram';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { SoulConnectionHero } from '@/components/geometria/SoulConnection';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/primitives';
import { SectionBody } from '@/features/matrix/HouseReadingPage';
import { useRelationshipCore, useKarmicProgram } from '@/features/reading/content-service';
import { useEntitled } from '@/features/commerce/Gate';
import {
  useConnectionBenefits, useProductQuote, usePurchase, formatBRL,
} from '@/features/commerce/commerce-service';

interface SavedConnection {
  id: string;
  name: string;
  birthDateIso: string;
  role: RelationType;
  createdAt: string;
}

const ROLE_LABELS: Record<string, string> = Object.fromEntries(
  RELATION_TYPES.map((r) => [r.id, r.label]),
);

/** Posições da matriz conjunta que têm núcleo editorial em relationship_cores. */
const JOINT_POSITIONS = [
  ['E', 'Essência do vínculo'],
  ['A', 'Retrato em conjunto'],
  ['B', 'Essência superior'],
  ['W', 'Céu do vínculo'],
  ['K', 'Terra do vínculo'],
  ['AMOR', 'Canal relacional'],
  ['R', 'Interseção'],
  ['DINHEIRO', 'Canal material'],
  ['Y', 'Recursos'],
] as const;

/** As 13 posições com núcleo editorial em relationship_cores (zonas da conexão). */
const CORE_POSITIONS = [
  ['E', 'Essência do vínculo'],
  ['A', 'Retrato em conjunto'],
  ['B', 'Essência superior'],
  ['W', 'Céu do vínculo'],
  ['K', 'Terra do vínculo'],
  ['J', 'Carma relacional'],
  ['S', 'Bagagem kármica'],
  ['D', 'Bagagem do vínculo'],
  ['AMOR', 'Canal relacional'],
  ['R', 'Interseção'],
  ['M', 'Como gastávamos juntos'],
  ['DINHEIRO', 'Canal material'],
  ['Y', 'Recursos'],
] as const;

/** relation_type → chave de contexto editorial em relationship_cores.body.contexts. */
const CORE_CONTEXT_KEY: Record<RelationType, string> = {
  romantic: 'amorosa',
  friendship: 'amizade',
  parent_child: 'pais_filhos',
  family: 'familiar',
  professional: 'profissional',
  partnership: 'sociedade_empresarial',
  other: 'outras',
};

const STORE_KEY = 'mm:conexoes';

function loadConnections(): SavedConnection[] {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) ?? '[]'); } catch { return []; }
}
function saveConnections(list: SavedConnection[]) {
  localStorage.setItem(STORE_KEY, JSON.stringify(list));
}

export function ConexoesPage() {
  const { result } = useMatrix();
  const { user } = useAuth();
  const [connections, setConnections] = React.useState<SavedConnection[]>(() => loadConnections());
  const [creating, setCreating] = React.useState(false);
  const navigate = useNavigate();

  // Sync from DB when authed (localStorage is the offline fallback).
  React.useEffect(() => {
    if (!user || !supabase) return;
    void supabase
      .from('connections')
      .select('id, display_name, other_birth_date, relation_type, created_at')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        // Autenticado: o banco é a fonte da verdade — substitui a lista
        // mesmo quando vier vazia (senão conexões excluídas "voltam"
        // por sobra do localStorage).
        const rows = (data ?? []).map((r) => ({
          id: r.id as string,
          name: r.display_name as string,
          birthDateIso: r.other_birth_date as string,
          role: r.relation_type as RelationType,
          createdAt: r.created_at as string,
        }));
        setConnections(rows);
        saveConnections(rows);
      });
  }, [user]);

  if (!result) {
    return (
      <EmptyState
        icon={<HeartHandshake className="h-8 w-8" />}
        title="Calcule sua matriz para criar conexões"
        description="A compatibilidade compara a sua matriz com a da outra pessoa."
        action={<Button asChild><Link to="/calcular">Calcular</Link></Button>}
      />
    );
  }

  const create = (c: SavedConnection) => {
    const next = [...connections, c];
    setConnections(next);
    saveConnections(next);
    setCreating(false);
    navigate(`/app/conexoes/${c.id}`);
  };

  const remove = (c: SavedConnection) => {
    const prev = connections;
    const next = connections.filter((x) => x.id !== c.id);
    setConnections(next);
    saveConnections(next);
    if (user && supabase) {
      void supabase.from('connections').delete().eq('id', c.id).then(({ error }) => {
        if (error) {
          setConnections(prev);
          saveConnections(prev);
          window.alert('Não foi possível excluir a conexão. Tente novamente.');
        }
      });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="t-eyebrow text-gold">Nossa Conexão</p>
          <h1 className="t-h1 mt-2 text-ivory">Conexões</h1>
          <p className="t-caption mt-2 text-lavender">
            Sobreposição simbólica de duas matrizes — vínculos amorosos, familiares, de amizade ou sociedades.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> Nova conexão</Button>
      </header>

      {creating && <NewConnectionForm onCreate={create} onCancel={() => setCreating(false)} />}

      {connections.length === 0 && !creating && (
        <EmptyState
          icon={<HeartHandshake className="h-8 w-8" />}
          title="Nenhuma conexão ainda"
          description="Informe a data de nascimento da outra pessoa para revelar a essência do vínculo."
          action={<Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> Criar conexão</Button>}
        />
      )}

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {connections.map((c) => (
          <li key={c.id} className="relative">
            <Link to={`/app/conexoes/${c.id}`} className="block rounded-xl border border-line bg-plum-deep/60 p-4 pr-10 transition-colors hover:border-gold/50" data-tilt={6}>
              <p className="t-ui text-ivory">{c.name}</p>
              <p className="t-caption mt-1 text-lavender">{ROLE_LABELS[c.role]}</p>
            </Link>
            <button
              type="button"
              onClick={() => remove(c)}
              aria-label={`Excluir conexão ${c.name}`}
              title="Excluir conexão"
              className="absolute right-2 top-2 rounded-md p-1.5 text-lavender/50 transition-colors hover:bg-red-500/10 hover:text-red-300"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NewConnectionForm({ onCreate, onCancel }: { onCreate: (c: SavedConnection) => void; onCancel: () => void }) {
  const { birthDateIso: myBirthIso } = useMatrix();
  const [name, setName] = React.useState('');
  const [iso, setIso] = React.useState('');
  const [role, setRole] = React.useState<RelationType>('romantic');
  const [error, setError] = React.useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      parseBirthDate(iso);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Data inválida.');
      return;
    }
    if (!name.trim()) { setError('Informe o nome da pessoa.'); return; }
    const localId = crypto.randomUUID();
    const trimmed = name.trim();
    // Persist to DB when authed; fall back to local id offline.
    void (async () => {
      try {
        if (!myBirthIso) throw new Error('no own matrix');
        const theirs = computeNatalMatrix(parseBirthDate(iso));
        const mine2 = computeNatalMatrix(parseBirthDate(myBirthIso));
        const joint = jointResult(computePrimary(mine2.birthDate), computePrimary(theirs.birthDate));
        const dbId = await persistConnection(trimmed, iso, role, joint);
        if (dbId) {
          onCreate({ id: dbId, name: trimmed, birthDateIso: iso, role, createdAt: new Date().toISOString() });
          return;
        }
      } catch { /* offline mode */ }
      onCreate({ id: localId, name: trimmed, birthDateIso: iso, role, createdAt: new Date().toISOString() });
    })();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-gold/25 bg-plum-deep/60 p-5" noValidate>
      <p className="t-ui text-ivory">Nova conexão</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="conn-name" className="t-caption text-lavender">Nome ou iniciais</label>
          <input
            id="conn-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="conn-role" className="t-caption text-lavender">Tipo de vínculo</label>
          <select
            id="conn-role"
            value={role}
            onChange={(e) => setRole(e.target.value as RelationType)}
            className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold"
          >
            {RELATION_TYPES.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="conn-date" className="t-caption text-lavender">Data de nascimento da pessoa</label>
        <div className="mt-1.5 max-w-sm">
          <DateField id="conn-date" value={iso} onChange={setIso} error={error ?? undefined} required />
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit">Revelar compatibilidade</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  );
}

export function ConexaoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { result: mine, birthDateIso: myBirth } = useMatrix();
  const { user } = useAuth();
  const connections = React.useMemo(loadConnections, []);
  const conn = connections.find((c) => c.id === id);
  const navigate = useNavigate();

  const jointCode = React.useMemo(() => {
    if (!mine || !myBirth || !conn) return '';
    try {
      const t = computeNatalMatrix(parseBirthDate(conn.birthDateIso));
      return karmicKeyString(jointResult(computePrimary(mine.birthDate), computePrimary(t.birthDate)).karmicKey);
    } catch { return ''; }
  }, [mine, myBirth, conn]);
  const jointKarmic = useKarmicProgram(jointCode, 'joint');

  if (!mine || !myBirth) {
    return <EmptyState title="Calcule sua matriz primeiro" action={<Button asChild><Link to="/calcular">Calcular</Link></Button>} />;
  }
  if (!conn) {
    return <EmptyState title="Conexão não encontrada" action={<Button asChild><Link to="/app/conexoes">Ver conexões</Link></Button>} />;
  }

  const theirs = computeNatalMatrix(parseBirthDate(conn.birthDateIso));
  const joint = jointResult(
    computePrimary(mine.birthDate),
    computePrimary(theirs.birthDate),
  );
  const jointProgram = findJointProgram(joint.karmicKey);

  const removeConn = () => {
    saveConnections(connections.filter((x) => x.id !== conn.id));
    if (user && supabase) {
      void supabase.from('connections').delete().eq('id', conn.id).then(({ error }) => {
        if (error) window.alert('Não foi possível excluir a conexão. Tente novamente.');
      });
    }
    navigate('/app/conexoes');
  };

  return (
    <article className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" className="self-start" onClick={() => navigate('/app/conexoes')}>
          <ArrowLeft className="h-4 w-4" /> Conexões
        </Button>
        <Button variant="ghost" size="sm" className="text-lavender/70 hover:text-red-300" onClick={removeConn}>
          <Trash2 className="h-4 w-4" /> Excluir
        </Button>
      </div>
      <header className="mm-connection-header">
        <div className="min-w-0">
          <p className="t-eyebrow text-gold">{ROLE_LABELS[conn.role]}</p>
          <h1 className="t-h1 mt-2 break-words text-ivory">Você × {conn.name}</h1>
          <p className="t-caption mt-2 text-lavender">
            Matriz conjunta — nove pontos sobrepostos mais a bagagem compartilhada.
          </p>
        </div>
        <SoulConnectionHero />
      </header>

      {/* Nove pontos — cálculo gratuito, como a matriz pessoal */}
      <section className="rounded-2xl border border-line bg-plum-deep/60 p-5">
        <p className="t-eyebrow mb-4 text-gold">Nove pontos do vínculo</p>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {JOINT_POSITIONS.map(([key, label]) => (
            <div key={key} className="rounded-lg border border-line bg-obsidian-sunken/60 p-3 text-center">
              <p className="t-caption text-[0.65rem] text-lavender">{label}</p>
              <p className="t-matrix-number mt-1 text-2xl text-gold">{joint.positions[key]}</p>
              <p className="t-caption mt-1 text-ivory">{arcanaRoman(joint.positions[key])} — {arcanaById(joint.positions[key]).name}</p>
            </div>
          ))}
        </div>
      </section>

      <SoulConnectionGate connectionId={conn.id}>
      {/* Interpretação editorial completa de cada ponto */}
      <JointCoreAccordion positions={joint.positions} relationType={conn.role} />

      {/* Bagagem compartilhada */}
      <section className="rounded-2xl border border-line bg-plum-deep/60 p-5">
        <p className="t-eyebrow mb-2 text-gold">Bagagem kármica compartilhada</p>
        <p className="t-ui text-ivory">Chave conjunta {karmicKeyString(joint.karmicKey)}</p>
        {(() => {
          const karmicSections = (jointKarmic.data?.sections ?? []).filter(
            (s) => s.heading !== 'Cruzamentos e limites da leitura' &&
              (conn.role === 'romantic' || s.heading !== 'Leitura a Dois'),
          );
          const programTitle = jointKarmic.data?.title || jointProgram?.title;
          if (!programTitle && karmicSections.length === 0) {
            return (
              <p className="t-body mt-2 text-lavender">Combinação sem programa catalogado (uma das 9 caudas exclusivas de casal ainda sem nome editorial).</p>
            );
          }
          return (
            <div className="mt-3 flex flex-col gap-4">
              <div>
                <p className="t-card text-ivory">
                  {programTitle || `Programa conjunto ${jointProgram?.codeString ?? jointCode}`}
                </p>
                {jointProgram?.editorialStatus === 'pending_title' && (
                  <p className="t-caption mt-1 text-lavender">Título autoral aguardando aprovação editorial.</p>
                )}
              </div>
              {karmicSections.map((s) => (
                <div key={s.heading}>
                  <p className="t-eyebrow mb-1.5 text-gold">{s.heading}</p>
                  <div className="t-body text-lavender"><SectionBody text={s.text} /></div>
                </div>
              ))}
            </div>
          );
        })()}
      </section>

      </SoulConnectionGate>

      {/* Diagrama da matriz conjunta — cálculo gratuito */}
      <div className="rounded-2xl border border-line bg-obsidian-sunken/60 p-4">
        <MatrixDiagram positions={joint.positions} wheelIntervals={computeWheelIntervals(joint.positions)} reveal />
        <p className="t-caption mt-2 text-center text-lavender">
          Matriz conjunta — sobreposição dos nove pontos de ambas as matrizes.
        </p>
      </div>

      {/* Upsell das leituras do vínculo — visível só para quem ainda não possui cada uma */}
      <ConnectionUpsell connectionId={conn.id} />

      {/* Leituras conjuntas com IA */}
      <NossaLeituraPanel connectionId={conn.id} />
    </article>
  );
}

/**
 * Portão da Conexão de Almas: usuário com benefício disponível resgata;
 * sem benefício compra avulso — quem já tem leitura individual recebe a
 * condição especial resolvida no servidor (quote.condition = 'special').
 */
function SoulConnectionGate({ connectionId, children }: { connectionId: string; children: React.ReactNode }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { entitled } = useEntitled(`compatibility:${connectionId}:soul_connection`);
  const { data: benefits } = useConnectionBenefits();
  const { data: quote } = useProductQuote(user ? 'conexao_almas' : null, connectionId);
  const purchase = usePurchase();
  const [error, setError] = React.useState<string | null>(null);
  const [redeeming, setRedeeming] = React.useState(false);
  const available = (benefits ?? []).find((b) => b.status === 'available');

  if (entitled) return <>{children}</>;

  const redeem = async () => {
    if (!available) return;
    setRedeeming(true); setError(null);
    const { error: e } = await supabase!.rpc('use_connection_benefit', {
      p_benefit_id: available.id, p_connection_id: connectionId,
    });
    setRedeeming(false);
    if (e) setError(e.message);
    else void qc.invalidateQueries();
  };

  return (
    <section className="rounded-2xl border border-gold/25 bg-gold/5 p-6 text-center" data-tilt={4}>
      <HeartHandshake className="mx-auto h-6 w-6 text-gold" />
      <h3 className="t-card mt-3 text-ivory">Conexão de Almas</h3>
      <p className="t-body mx-auto mt-2 max-w-md text-lavender">
        A interpretação da essência deste vínculo — o significado de cada ponto,
        a bagagem compartilhada e a leitura completa da conexão. Você já pode ver
        os nove pontos calculados acima; a leitura profunda é uma aquisição avulsa.
      </p>
      {!user ? (
        <Button className="mt-5" asChild><Link to="/entrar">Entrar para continuar</Link></Button>
      ) : (
        <div className="mt-5 flex flex-col items-center gap-3">
          {available && (
            <Button onClick={() => void redeem()} disabled={redeeming}>
              {redeeming ? 'Resgatando…' : 'Resgatar sua Conexão de Almas (benefício disponível)'}
            </Button>
          )}
          {quote?.eligible ? (
            <>
              {quote.condition === 'special' && (
                <p className="t-caption text-gold">Valor especial — você já tem sua leitura individual.</p>
              )}
              <Button
                variant={available ? 'outline' : 'default'}
                disabled={purchase.isPending}
                onClick={() => {
                  setError(null);
                  purchase.mutate({ productId: 'conexao_almas', scope: connectionId },
                    { onError: (e) => setError(e.message) });
                }}
              >
                {purchase.isPending ? 'Processando…' : `Adquirir por ${formatBRL(quote.final_cents ?? 0)}`}
              </Button>
            </>
          ) : quote ? (
            <p className="t-caption text-lavender">
              {quote.reason}{' '}
              <Link to="/app/planos" className="text-gold underline-offset-2 hover:underline">ver jornadas</Link>
            </p>
          ) : (
            <p className="t-caption text-lavender">Verificando…</p>
          )}
          {error && <p role="alert" className="t-caption text-red-300">{error}</p>}
        </div>
      )}
    </section>
  );
}

/** Compra avulsa contextual de uma leitura do vínculo (essência/jornada). */
function ConnectionProductGate({
  connectionId, level, productId, children,
}: {
  connectionId: string;
  level: 'essence' | 'journey';
  productId: string;
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const { entitled } = useEntitled(`compatibility:${connectionId}:${level}`);
  const { data: quote } = useProductQuote(user ? productId : null, connectionId);
  const purchase = usePurchase();
  const [error, setError] = React.useState<string | null>(null);

  if (entitled) return <>{children}</>;
  if (!user) return null;
  return (
    <div className="mt-4 rounded-xl border border-line bg-obsidian-sunken/60 p-4">
      <p className="t-caption text-lavender">
        {quote?.eligible
          ? <>Leitura avulsa deste vínculo — {formatBRL(quote.final_cents ?? 0)}, acesso permanente.</>
          : quote?.reason ?? 'Verificando…'}
      </p>
      {quote?.eligible && (
        <Button
          className="mt-3" size="sm"
          disabled={purchase.isPending}
          onClick={() => {
            setError(null);
            purchase.mutate({ productId, scope: connectionId },
              { onError: (e) => setError(e.message) });
          }}
        >
          {purchase.isPending ? 'Processando…' : 'Adquirir para esta conexão'}
        </Button>
      )}
      {error && <p role="alert" className="t-caption mt-2 text-red-300">{error}</p>}
    </div>
  );
}

/** As três leituras do vínculo — vitrine de upsell dentro da conexão. */
const CONN_UPSELL = [
  {
    productId: 'conexao_almas', level: 'soul_connection',
    name: 'Conexão de Almas', icon: Gem,
    pitch: 'A essência deste vínculo — matriz conjunta, nove pontos e bagagem compartilhada.',
  },
  {
    productId: 'nossa_essencia', level: 'essence',
    name: 'Nossa Essência', icon: Sparkles,
    pitch: 'A arquitetura do encontro — o que a sobreposição das energias revela sobre esta conexão.',
  },
  {
    productId: 'nossa_jornada', level: 'journey',
    name: 'Nossa Jornada', icon: Route,
    pitch: 'A trajetória do vínculo — ciclos de profundidade, aprendizados e caminhos de integração.',
  },
] as const;

function ConnectionUpsell({ connectionId }: { connectionId: string }) {
  const soul = useEntitled(`compatibility:${connectionId}:soul_connection`);
  const ess = useEntitled(`compatibility:${connectionId}:essence`);
  const jour = useEntitled(`compatibility:${connectionId}:journey`);
  const missing = [!soul.entitled, !ess.entitled, !jour.entitled];
  if (missing.every((m) => !m)) return null;
  if (soul.loading || ess.loading || jour.loading) return null;
  return (
    <section className="rounded-2xl border border-gold/25 bg-gold/5 p-5">
      <p className="t-eyebrow mb-1 text-gold">Leituras deste vínculo</p>
      <p className="t-caption mb-4 text-lavender">
        Escolha a profundidade da leitura — cada uma é gerada uma vez e fica disponível para reler.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        {CONN_UPSELL.map((p, i) => (
          <ConnectionUpsellCard key={p.productId} connectionId={connectionId} {...p} hidden={missing[i] === false} />
        ))}
      </div>
    </section>
  );
}

function ConnectionUpsellCard({
  connectionId, productId, level, name, pitch, icon: Icon, hidden,
}: {
  connectionId: string; productId: string; level: string; name: string;
  pitch: string; icon: React.ComponentType<{ className?: string }>; hidden?: boolean;
}) {
  const { user } = useAuth();
  const { entitled } = useEntitled(`compatibility:${connectionId}:${level}`);
  const { data: quote } = useProductQuote(user ? productId : null, connectionId);
  const purchase = usePurchase();
  const [error, setError] = React.useState<string | null>(null);
  if (hidden || entitled || !user) return null;
  const price = quote?.final_cents ?? quote?.price_cents;
  return (
    <div className="flex flex-col rounded-xl border border-line bg-obsidian-sunken/60 p-4">
      <Icon className="h-5 w-5 text-gold" />
      <p className="t-ui mt-2 text-ivory">{name}</p>
      <p className="t-caption mt-1 flex-1 text-lavender">{pitch}</p>
      {quote?.eligible && price != null ? (
        <>
          <p className="t-body mt-3 text-ivory">
            {formatBRL(price)}
            {quote.condition === 'special' && (
              <span className="t-caption ml-1 text-gold">· valor de quem já tem leitura</span>
            )}
          </p>
          <Button
            className="mt-2 w-full" size="sm"
            disabled={purchase.isPending}
            onClick={() => {
              setError(null);
              purchase.mutate({ productId, scope: connectionId }, { onError: (e) => setError(e.message) });
            }}
          >
            {purchase.isPending ? 'Processando…' : 'Adquirir'}
          </Button>
        </>
      ) : (
        <p className="t-caption mt-3 text-lavender/70">{quote?.reason ?? 'Verificando…'}</p>
      )}
      {error && <p role="alert" className="t-caption mt-2 text-red-300">{error}</p>}
    </div>
  );
}

function NossaLeituraPanel({ connectionId }: { connectionId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [kind, setKind] = React.useState<'nossa_essencia' | 'nossa_jornada'>('nossa_essencia');
  const [shared, setShared] = React.useState('');
  const [reading, setReading] = React.useState<{ text: string; citations: { ref: string; title: string }[] } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Leituras já geradas para este vínculo (uma por tipo) — persistidas em ai_jobs.
  const { data: saved } = useQuery({
    queryKey: ['nossa-leitura', connectionId],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase!
        .from('ai_jobs')
        .select('kind, output, created_at')
        .in('kind', ['nossa_essencia', 'nossa_jornada'])
        .eq('status', 'succeeded')
        .eq('input->>connection_id', connectionId)
        .order('created_at', { ascending: false });
      const map = new Map<string, string>();
      for (const r of data ?? []) {
        if (!map.has(r.kind)) map.set(r.kind, (r.output as { text?: string } | null)?.text ?? '');
      }
      return map;
    },
    staleTime: 30_000,
  });
  const savedText = saved?.get(kind) ?? null;
  const shownText = reading?.text ?? savedText;

  const run = async () => {
    setBusy(true); setError(null);
    try {
      const { generateReading } = await import('@/features/ai/ai-service');
      const r = await generateReading(kind, {
        connection_id: connectionId,
        ...(shared.trim() ? { shared_context: shared.trim() } : {}),
      });
      setReading({ text: r.text, citations: r.citations });
      void qc.invalidateQueries({ queryKey: ['nossa-leitura', connectionId] });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao gerar.');
    } finally {
      setBusy(false);
    }
  };

  if (!user) return null;
  return (
    <section className="rounded-2xl border border-line bg-plum-deep/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="t-eyebrow text-gold">Leitura do vínculo</p>
        <div className="flex gap-2" role="tablist" aria-label="Tipo de leitura">
          {([['nossa_essencia', 'Nossa Essência'], ['nossa_jornada', 'Nossa Jornada']] as const).map(([k, l]) => (
            <button
              key={k} role="tab" aria-selected={kind === k}
              onClick={() => { setKind(k); setReading(null); setError(null); }}
              className={`rounded-full border px-3 py-1 text-[0.72rem] transition-colors ${kind === k ? 'border-gold bg-gold/15 text-gold' : 'border-line text-lavender hover:border-line-strong'}`}
            >{l}</button>
          ))}
        </div>
      </div>
      <ConnectionProductGate
        connectionId={connectionId}
        level={kind === 'nossa_essencia' ? 'essence' : 'journey'}
        productId={kind === 'nossa_essencia' ? 'nossa_essencia' : 'nossa_jornada'}
      >
      {kind === 'nossa_jornada' && (
        <label className="mt-3 flex flex-col gap-1.5">
          <span className="t-caption text-lavender">Contexto do vínculo (opcional — história que vocês compartilham)</span>
          <textarea
            value={shared} onChange={(e) => setShared(e.target.value)} rows={3}
            className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory focus-visible:outline-2 focus-visible:outline-gold"
          />
        </label>
      )}
      {shownText ? (
        <div className="t-body mt-3 text-ivory"><SectionBody text={shownText} /></div>
      ) : (
        <p className="t-caption mt-3 text-lavender">
          Leitura única por tipo de vínculo — gerada uma vez e disponível para reler quando quiser.
        </p>
      )}
      {error && <p className="t-caption mt-2 text-destructive">{error}</p>}
      {!savedText && !reading && (
        <Button className="mt-4" variant="outline" size="sm" onClick={run} disabled={busy}>
          {busy ? 'Gerando…' : `Gerar ${kind === 'nossa_essencia' ? 'Nossa Essência' : 'Nossa Jornada'}`}
        </Button>
      )}
      </ConnectionProductGate>
    </section>
  );
}

/** Interpretação editorial completa de cada ponto da matriz conjunta. */
function JointCoreAccordion({
  positions, relationType,
}: {
  positions: Record<string, number>;
  relationType: RelationType;
}) {
  const contextKey = CORE_CONTEXT_KEY[relationType];
  return (
    <section className="rounded-2xl border border-line bg-plum-deep/60 p-5">
      <p className="t-eyebrow mb-1 text-gold">Interpretação de cada ponto</p>
      <p className="t-caption mb-4 text-lavender">
        A leitura editorial de cada energia na posição do vínculo, com o contexto do seu tipo de relação.
      </p>
      <Accordion type="single" collapsible>
        {CORE_POSITIONS.map(([pos, label]) => (
          <CoreAccordionItem
            key={pos}
            position={pos}
            label={label}
            arcanaId={positions[pos] ?? 0}
            contextKey={contextKey}
            relationLabel={ROLE_LABELS[relationType]}
            coupleReading={relationType === 'romantic'}
          />
        ))}
      </Accordion>
    </section>
  );
}

function CoreAccordionItem({
  position, label, arcanaId, contextKey, relationLabel, coupleReading,
}: {
  position: string;
  label: string;
  arcanaId: number;
  contextKey: string;
  relationLabel: string;
  coupleReading: boolean;
}) {
  const { data, isLoading } = useRelationshipCore(position, arcanaId);
  const arcana = arcanaId > 0 ? arcanaById(arcanaId) : null;
  const contextPhrase = data?.contexts?.[contextKey];

  return (
    <AccordionItem value={position}>
      <AccordionTrigger className="gap-3">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="t-matrix-number shrink-0 text-lg text-gold">{position}</span>
          <span className="truncate">{label}</span>
          {arcana && (
            <span className="t-caption shrink-0 text-lavender">
              {arcanaRoman(arcanaId)} · {arcana.name}
            </span>
          )}
        </span>
      </AccordionTrigger>
      <AccordionContent>
        {isLoading && <p className="t-caption text-lavender">Carregando interpretação…</p>}
        {!isLoading && !data && (
          <p className="t-caption text-lavender">
            Interpretação ainda não catalogada para esta posição — conteúdo em preparação editorial.
          </p>
        )}
        {data && (
          <div className="flex flex-col gap-4">
            <div>
              <p className="t-card text-ivory">{data.title}</p>
              {data.summary && <p className="t-body mt-1 text-lavender">{data.summary}</p>}
            </div>
            {contextPhrase && (
              <p className="rounded-lg border border-gold/25 bg-gold/5 px-3 py-2 t-body text-ivory">
                <span className="t-eyebrow mr-2 text-gold">{relationLabel}</span>
                {contextPhrase}
              </p>
            )}
            {(coupleReading
              ? data.sections
              : data.sections.filter((s) => s.heading !== 'Leitura a Dois')
            ).map((s) => (
              <div key={s.heading}>
                <p className="t-eyebrow mb-1.5 text-gold">{s.heading}</p>
                <div className="t-body text-lavender"><SectionBody text={s.text} /></div>
              </div>
            ))}
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}
