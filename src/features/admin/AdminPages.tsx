import * as React from 'react';
import { useAuth } from '@/features/auth/auth-context';
import {
  useAdminDashboard, useAdminUsers, useAdminSubscriptions, useAdminAiJobs,
  useAdminAiUsage, useAuditLogs, useSetUserRole, useGrantSubscription,
  useRevokeSubscription, useAdminPlans, useAdminOrders, useUpdatePlan,
  ROLE_LABELS, ADMIN_ROLES, type AdminRole, type AdminPlan,
} from './admin-service';
import { Button } from '@/components/ui/button';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { formatDateTimeBR } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import {
  useAllProducts, useCommerceSettings, type CommerceProduct,
} from '@/features/commerce/commerce-service';

/* ---------- Componentes base compartilhados ---------- */

function MetricCard({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="mm-editorial-panel rounded-2xl border p-5">
      <p className="t-caption text-lavender">{label}</p>
      <p className="t-h2 mt-2 text-ivory">{value}</p>
      {hint && <p className="t-caption mt-1 text-lavender/60">{hint}</p>}
    </div>
  );
}

function AdminTable({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-plum-deep/60">
            {head.map((h) => <th key={h} className="t-caption px-4 py-3 font-medium text-lavender">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60">{children}</tbody>
      </table>
    </div>
  );
}

const td = 'px-4 py-3 text-lavender';
const tdStrong = 'px-4 py-3 text-ivory';

function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function StatusBadge({ status }: { status: string }) {
  const variant = status === 'active' || status === 'succeeded' || status === 'published' ? 'gold' : 'muted';
  return <Badge variant={variant}>{status}</Badge>;
}

/* ---------- Dashboard ---------- */

export function AdminDashboardPage() {
  const { data, isLoading, error } = useAdminDashboard();
  if (isLoading) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>;
  if (error || !data) return <ErrorState title="Não foi possível carregar o painel" description={error?.message} />;

  return (
    <div className="flex flex-col gap-6">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Indicadores">
        <MetricCard label="Usuários" value={data.users} />
        <MetricCard
          label="Assinaturas ativas"
          value={data.activeSubscriptions}
          hint={Object.entries(data.subscriptionsByPlan).map(([p, n]) => `${p}: ${n}`).join(' · ') || undefined}
        />
        <MetricCard
          label="Jobs do Oráculo (mês)"
          value={data.aiJobsMonth.total}
          hint={`${data.aiJobsMonth.succeeded} ok · ${data.aiJobsMonth.failed} falhas`}
        />
        <MetricCard
          label="Receita no mês (sandbox)"
          value={formatBRL(data.ordersMonth.revenueCents)}
          hint={`${data.ordersMonth.total} pedido(s) pago(s) — sem gateway real`}
        />
      </section>

      <section aria-label="Cobertura editorial">
        <h2 className="t-card text-ivory">Cobertura editorial</h2>
        <div className="mt-3 overflow-hidden rounded-2xl border border-line">
          {data.editorial.map((e) => (
            <div key={e.table} className="flex items-center justify-between gap-4 border-b border-line/60 bg-plum-deep/40 px-4 py-3 last:border-b-0">
              <p className="t-body text-ivory">{e.label}</p>
              <div className="flex items-center gap-3">
                <div className="h-1.5 w-32 overflow-hidden rounded-full bg-plum">
                  <div className="h-full bg-gold/70" style={{ width: `${e.total ? Math.round((e.published / e.total) * 100) : 0}%` }} />
                </div>
                <p className="t-caption w-24 text-right text-lavender">{e.published} / {e.total} publ.</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------- Usuários ---------- */

export function AdminUsersPage() {
  const { user } = useAuth();
  const { data, isLoading, error } = useAdminUsers();
  const setRole = useSetUserRole();
  const grant = useGrantSubscription();
  const revoke = useRevokeSubscription();
  const [roleTarget, setRoleTarget] = React.useState<{ id: string; name: string; role: AdminRole } | null>(null);
  const [grantTarget, setGrantTarget] = React.useState<{ id: string; name: string } | null>(null);
  const [revokeTarget, setRevokeTarget] = React.useState<{ id: string; name: string } | null>(null);
  const [reason, setReason] = React.useState('');
  const [planId, setPlanId] = React.useState('essencia');
  const [teamOnly, setTeamOnly] = React.useState(false);
  const [search, setSearch] = React.useState('');

  if (isLoading) return <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>;
  if (error) return <ErrorState title="Não foi possível carregar usuários" description={error.message} />;

  const q = search.trim().toLowerCase();
  const rows = (data ?? [])
    .filter((u) => !teamOnly || u.role !== 'user')
    .filter((u) => !q || u.display_name?.toLowerCase().includes(q) || u.id.includes(q));

  const name = (u: { display_name: string | null; id: string }) => u.display_name ?? u.id.slice(0, 8);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome ou ID"
          aria-label="Buscar usuário"
          className="w-64 rounded-lg border border-line bg-plum-deep/60 px-3 py-2 text-sm text-ivory placeholder:text-lavender/40 focus-visible:outline-2 focus-visible:outline-gold"
        />
        <label className="t-caption flex items-center gap-2 text-lavender">
          <input type="checkbox" checked={teamOnly} onChange={(e) => setTeamOnly(e.target.checked)} className="accent-gold" />
          Somente equipe
        </label>
        <span className="t-caption ml-auto text-lavender/60">{rows.length} de {data?.length ?? 0}</span>
      </div>

      <AdminTable head={['Usuário', 'Papel', 'Plano', 'Cadastro', 'Ações']}>
        {rows.map((u) => (
          <tr key={u.id}>
            <td className={tdStrong}>{name(u)}<span className="t-caption ml-2 text-lavender/50">{u.id.slice(0, 8)}</span></td>
            <td className={td}><Badge variant={u.role === 'user' ? 'muted' : 'gold'}>{ROLE_LABELS[u.role]}</Badge></td>
            <td className={td}>{u.plan_id ? <StatusBadge status={u.plan_id} /> : '—'}</td>
            <td className={td}>{formatDateTimeBR(u.created_at)}</td>
            <td className={td}>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="outline" onClick={() => setRoleTarget({ id: u.id, name: name(u), role: u.role })}>Papel</Button>
                <Button size="sm" variant="outline" onClick={() => { setGrantTarget({ id: u.id, name: name(u) }); setReason(''); }}>Conceder plano</Button>
                {u.subscription_id && (
                  <Button size="sm" variant="ghost" onClick={() => { setRevokeTarget({ id: u.subscription_id!, name: name(u) }); setReason(''); }}>Revogar</Button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </AdminTable>
      {!rows.length && <EmptyState title="Nenhum usuário encontrado" />}

      {/* Papel */}
      <Dialog open={!!roleTarget} onOpenChange={() => setRoleTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Papel de {roleTarget?.name}</DialogTitle>
            <DialogDescription>A promoção é auditada. O último owner não pode ser rebaixado.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            {ADMIN_ROLES.concat('user' as AdminRole).map((r) => (
              <Button
                key={r} variant={roleTarget?.role === r ? 'secondary' : 'outline'} size="sm"
                disabled={setRole.isPending || (roleTarget?.id === user?.id && r !== 'owner')}
                onClick={() => setRole.mutate({ userId: roleTarget!.id, role: r }, {
                  onSuccess: () => { toast.success('Papel atualizado'); setRoleTarget(null); },
                  onError: (e) => toast.error(e.message),
                })}
              >
                {ROLE_LABELS[r]}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Conceder plano */}
      <Dialog open={!!grantTarget} onOpenChange={() => setGrantTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Conceder plano a {grantTarget?.name}</DialogTitle>
            <DialogDescription>Cria assinatura manual (provider: manual) por 30 dias. Ação auditada — motivo obrigatório.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              {['essencia', 'jornada'].map((p) => (
                <Button key={p} size="sm" variant={planId === p ? 'secondary' : 'outline'} onClick={() => setPlanId(p)}>{p}</Button>
              ))}
            </div>
            <input
              value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="Motivo (ex.: cortesia, suporte, parceria)" aria-label="Motivo da concessão"
              className="rounded-lg border border-line bg-plum-deep/60 px-3 py-2 text-sm text-ivory placeholder:text-lavender/40"
            />
            <Button
              disabled={reason.trim().length < 3 || grant.isPending}
              onClick={() => grant.mutate({ userId: grantTarget!.id, planId, reason }, {
                onSuccess: () => { toast.success('Plano concedido'); setGrantTarget(null); },
                onError: (e) => toast.error(e.message),
              })}
            >
              Confirmar concessão
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Revogar */}
      <Dialog open={!!revokeTarget} onOpenChange={() => setRevokeTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revogar assinatura de {revokeTarget?.name}</DialogTitle>
            <DialogDescription>Cancela a assinatura ativa imediatamente. Ação auditada — motivo obrigatório.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <input
              value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="Motivo" aria-label="Motivo da revogação"
              className="rounded-lg border border-line bg-plum-deep/60 px-3 py-2 text-sm text-ivory placeholder:text-lavender/40"
            />
            <Button
              variant="outline" disabled={reason.trim().length < 3 || revoke.isPending}
              onClick={() => revoke.mutate({ subscriptionId: revokeTarget!.id, reason }, {
                onSuccess: () => { toast.success('Assinatura revogada'); setRevokeTarget(null); },
                onError: (e) => toast.error(e.message),
              })}
            >
              Confirmar revogação
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ---------- Assinaturas ---------- */

export function AdminSubscriptionsPage() {
  const { data, isLoading, error } = useAdminSubscriptions();
  const [status, setStatus] = React.useState<string>('all');
  if (isLoading) return <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>;
  if (error) return <ErrorState title="Não foi possível carregar assinaturas" description={error.message} />;

  const rows = (data ?? []).filter((s) => status === 'all' || s.status === status);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtro de status">
        {['all', 'active', 'canceled', 'past_due'].map((s) => (
          <Button key={s} size="sm" variant={status === s ? 'secondary' : 'ghost'} onClick={() => setStatus(s)}>
            {s === 'all' ? 'Todas' : s}
          </Button>
        ))}
      </div>
      <AdminTable head={['Cliente', 'Plano', 'Status', 'Origem', 'Fim do período', 'Criada em']}>
        {rows.map((s) => (
          <tr key={s.id}>
            <td className={tdStrong}>{s.display_name ?? s.user_id.slice(0, 8)}</td>
            <td className={td}>{s.plan_id}</td>
            <td className={td}><StatusBadge status={s.status} /></td>
            <td className={td}>{s.provider ?? '—'}{s.provider_ref ? ` · ${s.provider_ref}` : ''}</td>
            <td className={td}>{s.current_period_end ? formatDateTimeBR(s.current_period_end) : '—'}</td>
            <td className={td}>{formatDateTimeBR(s.created_at)}</td>
          </tr>
        ))}
      </AdminTable>
      {!rows.length && <EmptyState title="Nenhuma assinatura" description="Conceda planos pela tela de Usuários." />}
      <p className="t-caption text-lavender/60">Receita e MRR ficam indisponíveis até a integração com gateway de pagamento.</p>
    </div>
  );
}

/* ---------- Pedidos ---------- */

export function AdminOrdersPage() {
  const { data, isLoading, error } = useAdminOrders();
  const [status, setStatus] = React.useState<string>('all');
  if (isLoading) return <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>;
  if (error) return <ErrorState title="Não foi possível carregar pedidos" description={error.message} />;

  const rows = (data ?? []).filter((o) => status === 'all' || o.status === status);
  const revenue = rows.filter((o) => o.status === 'paid').reduce((a, o) => a + o.amount_cents, 0);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtro de status">
        {['all', 'paid', 'pending', 'canceled', 'refunded'].map((s) => (
          <Button key={s} size="sm" variant={status === s ? 'secondary' : 'ghost'} onClick={() => setStatus(s)}>
            {s === 'all' ? 'Todos' : s}
          </Button>
        ))}
        <span className="t-caption ml-auto text-lavender/60">{rows.length} pedido(s) · {formatBRL(revenue)}</span>
      </div>
      <AdminTable head={['Cliente', 'Produto', 'Condição', 'Valor', 'Status', 'Origem', 'Data']}>
        {rows.map((o) => (
          <tr key={o.id}>
            <td className={tdStrong}>{o.display_name ?? o.user_id.slice(0, 8)}</td>
            <td className={td}>{o.product_id ?? o.plan_id}{o.scope ? <span className="t-caption ml-1 text-lavender/50">·{o.scope.slice(0, 8)}</span> : null}</td>
            <td className={td}>
              {o.condition === 'special' ? 'especial' : o.condition === 'standalone' ? 'avulsa' : o.condition ?? '—'}
            </td>
            <td className={td}>{formatBRL(o.amount_cents)}</td>
            <td className={td}><StatusBadge status={o.status} /></td>
            <td className={td}>{o.provider}</td>
            <td className={td}>{formatDateTimeBR(o.created_at)}</td>
          </tr>
        ))}
      </AdminTable>
      {!rows.length && <EmptyState title="Nenhum pedido" description="Checkouts sandbox criam pedidos aqui automaticamente." />}
      <p className="t-caption text-lavender/60">Pedidos são criados pelo checkout (provider sandbox hoje; Stripe via webhook quando houver chaves).</p>
    </div>
  );
}

/* ---------- Planos ---------- */

export function AdminPlansPage() {
  const { data, isLoading, error } = useAdminPlans();
  const [editing, setEditing] = React.useState<AdminPlan | null>(null);
  if (isLoading) return <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>;
  if (error) return <ErrorState title="Não foi possível carregar planos" description={error.message} />;

  return (
    <div className="flex flex-col gap-5">
      <AdminTable head={['Plano', 'Preço', 'Leituras IA/mês', 'Conexões', 'Ações']}>
        {(data ?? []).map((p) => (
          <tr key={p.id}>
            <td className={tdStrong}>{p.name}<span className="t-caption ml-2 text-lavender/50">{p.id}</span></td>
            <td className={td}>{p.price_cents ? formatBRL(p.price_cents) : 'Gratuito'}</td>
            <td className={td}>{p.ai_monthly_quota === 0 ? 'Sem acesso' : p.ai_monthly_quota}</td>
            <td className={td}>{p.max_connections}</td>
            <td className={td}><Button size="sm" variant="outline" onClick={() => setEditing(p)}>Editar</Button></td>
          </tr>
        ))}
      </AdminTable>
      <p className="t-caption text-lavender/60">
        Cada edição grava antes/depois em auditoria (versionamento). A cota de leituras vale
        imediatamente para novos jobs do Oráculo.
      </p>
      {editing && <PlanEditor plan={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function PlanEditor({ plan, onClose }: { plan: AdminPlan; onClose: () => void }) {
  const save = useUpdatePlan();
  const [name, setName] = React.useState(plan.name);
  const [price, setPrice] = React.useState((plan.price_cents / 100).toFixed(2).replace('.', ','));
  const [quota, setQuota] = React.useState(String(plan.ai_monthly_quota));
  const [conns, setConns] = React.useState(String(plan.max_connections));
  const [features, setFeatures] = React.useState(() => JSON.stringify(plan.features ?? {}, null, 2));

  const submit = async () => {
    const cents = Math.round(Number(price.replace(/\./g, '').replace(',', '.')) * 100);
    const quotaN = Number(quota);
    const connsN = Number(conns);
    let feats: Record<string, unknown>;
    try { feats = JSON.parse(features); } catch { toast.error('JSON de features inválido.'); return; }
    if (!Number.isFinite(cents) || cents < 0) { toast.error('Preço inválido.'); return; }
    if (!Number.isInteger(quotaN) || quotaN < 0) { toast.error('Cota inválida.'); return; }
    if (!Number.isInteger(connsN) || connsN < 1) { toast.error('Limite de conexões inválido.'); return; }
    try {
      await save.mutateAsync({
        planId: plan.id, name: name.trim(), priceCents: cents,
        aiMonthlyQuota: quotaN, maxConnections: connsN, features: feats,
      });
      toast.success(`Plano ${plan.id} atualizado.`);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erro ao salvar.');
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar plano · {plan.id}</DialogTitle>
          <DialogDescription>Alteração auditada — versões anteriores ficam na trilha de auditoria.</DialogDescription>
        </DialogHeader>
        <div className="mt-3 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="t-caption text-lavender">Nome</span>
            <input value={name} onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className="t-caption text-lavender">Preço (R$)</span>
              <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="0,00"
                className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="t-caption text-lavender">Leituras IA/mês</span>
              <input type="number" min={0} value={quota} onChange={(e) => setQuota(e.target.value)}
                className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="t-caption text-lavender">Conexões</span>
              <input type="number" min={1} value={conns} onChange={(e) => setConns(e.target.value)}
                className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="t-caption text-lavender">Features (JSON)</span>
            <textarea value={features} onChange={(e) => setFeatures(e.target.value)} rows={5}
              className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 font-mono text-xs text-ivory" />
          </label>
          <div className="flex gap-2">
            <Button onClick={() => void submit()} disabled={save.isPending}>Salvar alteração</Button>
            <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Oráculo / jobs ---------- */

export function AdminOraclePage() {
  const jobs = useAdminAiJobs();
  const usage = useAdminAiUsage();
  const [status, setStatus] = React.useState<string>('all');

  if (jobs.isLoading) return <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>;
  if (jobs.error) return <ErrorState title="Não foi possível carregar os jobs" description={jobs.error.message} />;

  const rows = (jobs.data ?? []).filter((j) => status === 'all' || j.status === status);
  const month = new Date().toISOString().slice(0, 7) + '-01';
  const monthUsage = (usage.data ?? []).filter((u: { month: string }) => String(u.month).startsWith(month.slice(0, 7)));

  return (
    <div className="flex flex-col gap-6">
      <section className="grid gap-4 sm:grid-cols-3" aria-label="Consumo do mês">
        <MetricCard label="Requisições no mês" value={monthUsage.reduce((a: number, u: { requests?: number }) => a + (u.requests ?? 0), 0)} />
        <MetricCard label="Tokens de entrada" value={monthUsage.reduce((a: number, u: { tokens_in?: number }) => a + (u.tokens_in ?? 0), 0).toLocaleString('pt-BR')} />
        <MetricCard label="Tokens de saída" value={monthUsage.reduce((a: number, u: { tokens_out?: number }) => a + (u.tokens_out ?? 0), 0).toLocaleString('pt-BR')} />
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtro de status">
          {['all', 'succeeded', 'failed', 'queued', 'running'].map((s) => (
            <Button key={s} size="sm" variant={status === s ? 'secondary' : 'ghost'} onClick={() => setStatus(s)}>
              {s === 'all' ? 'Todos' : s}
            </Button>
          ))}
        </div>
        <AdminTable head={['Tipo', 'Status', 'Modelo', 'Tokens', 'Erro', 'Data']}>
          {rows.map((j) => (
            <tr key={j.id}>
              <td className={tdStrong}>{j.kind}</td>
              <td className={td}><StatusBadge status={j.status} /></td>
              <td className={td}>{j.model ?? '—'}</td>
              <td className={td}>{(j.tokens_in ?? 0) + (j.tokens_out ?? 0)}</td>
              <td className={td}><span className="t-caption line-clamp-2 max-w-56 text-lavender/70" title={j.error ?? ''}>{j.error ?? '—'}</span></td>
              <td className={td}>{formatDateTimeBR(j.created_at)}</td>
            </tr>
          ))}
        </AdminTable>
        {!rows.length && <EmptyState title="Nenhum job" />}
        <p className="t-caption text-lavender/60">Perguntas e respostas do Oráculo não são exibidas — conteúdo pessoal dos usuários.</p>
      </section>
    </div>
  );
}

/* ---------- Auditoria ---------- */

export function AdminAuditPage() {
  const { data, isLoading, error } = useAuditLogs();
  if (isLoading) return <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>;
  if (error) return <ErrorState title="Auditoria restrita" description={error.message} />;

  return (
    <div className="flex flex-col gap-5">
      <AdminTable head={['Ação', 'Ator', 'Alvo', 'Motivo', 'Detalhes', 'Data']}>
        {(data ?? []).map((l) => (
          <tr key={l.id}>
            <td className={tdStrong}>{l.action}</td>
            <td className={td}>{l.actor_id.slice(0, 8)}</td>
            <td className={td}>{l.target_table ?? '—'}{l.target_id ? ` · ${l.target_id.slice(0, 8)}` : ''}</td>
            <td className={td}>{l.reason ?? '—'}</td>
            <td className={td}><code className="t-caption text-lavender/70">{JSON.stringify(l.detail)}</code></td>
            <td className={td}>{formatDateTimeBR(l.created_at)}</td>
          </tr>
        ))}
      </AdminTable>
      {!data?.length && <EmptyState title="Sem registros" description="Ações administrativas auditadas aparecerão aqui." />}
    </div>
  );
}

/* ---------- Comércio: catálogo, settings e concessões ---------- */

export function AdminCommercePage() {
  const { data: products, isLoading, error } = useAllProducts();
  const { data: settings } = useCommerceSettings();
  const [editing, setEditing] = React.useState<CommerceProduct | null>(null);
  const [settingEdit, setSettingEdit] = React.useState<{ key: string; value: string } | null>(null);
  const [grantUser, setGrantUser] = React.useState('');
  const [grantQty, setGrantQty] = React.useState('10');
  const [grantReason, setGrantReason] = React.useState('');
  const [grantBusy, setGrantBusy] = React.useState(false);

  if (isLoading) return <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>;
  if (error) return <ErrorState title="Não foi possível carregar o catálogo" description={error.message} />;

  const saveSetting = async () => {
    if (!settingEdit) return;
    let value: unknown;
    try { value = JSON.parse(settingEdit.value); } catch { toast.error('JSON inválido.'); return; }
    const { error: e } = await supabase!.rpc('admin_update_setting', {
      p_key: settingEdit.key, p_value: value,
    });
    if (e) toast.error(e.message);
    else { toast.success(`Setting ${settingEdit.key} atualizado.`); setSettingEdit(null); }
  };

  const grant = async (benefit: boolean) => {
    if (!grantUser.trim() || !grantReason.trim()) { toast.error('Usuário e motivo são obrigatórios.'); return; }
    setGrantBusy(true);
    const { error: e } = benefit
      ? await supabase!.rpc('admin_grant_benefit', { p_user_id: grantUser.trim(), p_reason: grantReason.trim() })
      : await supabase!.rpc('admin_grant_credits', {
          p_user_id: grantUser.trim(), p_qty: Number(grantQty), p_reason: grantReason.trim(),
        });
    setGrantBusy(false);
    if (e) toast.error(e.message);
    else toast.success(benefit ? 'Benefício concedido.' : 'Créditos concedidos.');
  };

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <div>
          <p className="t-eyebrow text-gold">Catálogo</p>
          <h2 className="t-h3 mt-1 text-ivory">Produtos e preços</h2>
          <p className="t-caption mt-1 text-lavender/60">
            Edições auditadas. Upgrades deduzem o nível anterior no servidor — o preço aqui é o valor cheio.
          </p>
        </div>
        <AdminTable head={['Produto', 'Tipo', 'Preço', 'Status', 'Ações']}>
          {(products ?? []).map((p) => (
            <tr key={p.id}>
              <td className={tdStrong}>{p.name}<span className="t-caption ml-2 text-lavender/50">{p.id}</span></td>
              <td className={td}>{p.kind}{p.rank ? ` · nível ${p.rank}` : ''}</td>
              <td className={td}>{formatBRL(p.price_cents)}</td>
              <td className={td}><StatusBadge status={p.active ? 'active' : 'archived'} /></td>
              <td className={td}><Button size="sm" variant="outline" onClick={() => setEditing(p)}>Editar</Button></td>
            </tr>
          ))}
        </AdminTable>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <p className="t-eyebrow text-gold">Políticas</p>
          <h2 className="t-h3 mt-1 text-ivory">Custos e regras comerciais</h2>
        </div>
        <AdminTable head={['Chave', 'Valor', 'Ações']}>
          {Object.entries(settings ?? {}).map(([k, v]) => (
            <tr key={k}>
              <td className={tdStrong}>{k}</td>
              <td className={td}><code className="t-caption text-lavender/80">{JSON.stringify(v)}</code></td>
              <td className={td}>
                <Button size="sm" variant="outline" onClick={() => setSettingEdit({ key: k, value: JSON.stringify(v) })}>Editar</Button>
              </td>
            </tr>
          ))}
        </AdminTable>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <p className="t-eyebrow text-gold">Concessões manuais</p>
          <h2 className="t-h3 mt-1 text-ivory">Créditos e benefícios</h2>
          <p className="t-caption mt-1 text-lavender/60">Cada concessão vira grant auditado com motivo obrigatório.</p>
        </div>
        <div className="grid gap-3 rounded-2xl border border-line p-5 sm:grid-cols-[1fr_8rem_1fr_auto_auto]">
          <input value={grantUser} onChange={(e) => setGrantUser(e.target.value)} placeholder="UUID do usuário"
            className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
          <input value={grantQty} onChange={(e) => setGrantQty(e.target.value)} inputMode="numeric" placeholder="Qtd"
            className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
          <input value={grantReason} onChange={(e) => setGrantReason(e.target.value)} placeholder="Motivo (obrigatório)"
            className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
          <Button variant="outline" disabled={grantBusy} onClick={() => void grant(false)}>+ Créditos</Button>
          <Button variant="outline" disabled={grantBusy} onClick={() => void grant(true)}>+ Conexão de Almas</Button>
        </div>
      </section>

      {editing && <ProductEditor product={editing} onClose={() => setEditing(null)} />}
      {settingEdit && (
        <Dialog open onOpenChange={(o) => !o && setSettingEdit(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Editar setting · {settingEdit.key}</DialogTitle>
              <DialogDescription>Valor JSON — alteração auditada.</DialogDescription>
            </DialogHeader>
            <textarea
              value={settingEdit.value}
              onChange={(e) => setSettingEdit({ ...settingEdit, value: e.target.value })}
              rows={5}
              className="mt-3 w-full rounded-lg border border-line bg-obsidian-sunken px-3 py-2 font-mono text-sm text-ivory"
            />
            <div className="mt-3 flex gap-2">
              <Button onClick={() => void saveSetting()}>Salvar</Button>
              <Button variant="ghost" onClick={() => setSettingEdit(null)}>Cancelar</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function ProductEditor({ product, onClose }: { product: CommerceProduct; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = React.useState(product.name);
  const [price, setPrice] = React.useState((product.price_cents / 100).toFixed(2).replace('.', ','));
  const [active, setActive] = React.useState(product.active);
  const [copy, setCopy] = React.useState(product.copy ?? '');
  const [grants, setGrants] = React.useState(() => JSON.stringify(product.grants ?? {}, null, 2));
  const [saving, setSaving] = React.useState(false);

  // Compra avulsa (addons): duas condições de preço para o mesmo direito
  const sa0 = (product.grants as { standalone?: {
    active?: boolean; price_cents?: number;
    special?: { requires_any_of?: string[]; price_cents?: number } } } | undefined)?.standalone;
  const [saActive, setSaActive] = React.useState(sa0?.active === true);
  const [saPrice, setSaPrice] = React.useState(sa0?.price_cents != null ? (sa0.price_cents / 100).toFixed(2).replace('.', ',') : '');
  const [saSpecialPrice, setSaSpecialPrice] = React.useState(
    sa0?.special?.price_cents != null ? (sa0.special.price_cents / 100).toFixed(2).replace('.', ',') : '');
  const [saRequires, setSaRequires] = React.useState((sa0?.special?.requires_any_of ?? []).join(', '));

  const submit = async () => {
    const cents = Math.round(Number(price.replace(/\./g, '').replace(',', '.')) * 100);
    if (!Number.isFinite(cents) || cents < 0) { toast.error('Preço inválido.'); return; }
    let g: Record<string, unknown>;
    try { g = JSON.parse(grants); } catch { toast.error('JSON de grants inválido.'); return; }
    if (product.kind === 'addon') {
      const saCents = saPrice.trim() ? Math.round(Number(saPrice.replace(/\./g, '').replace(',', '.')) * 100) : null;
      const spCents = saSpecialPrice.trim() ? Math.round(Number(saSpecialPrice.replace(/\./g, '').replace(',', '.')) * 100) : null;
      if (saCents === null || !Number.isFinite(saCents) || saCents < 0) { toast.error('Preço avulso inválido.'); return; }
      const reqs = saRequires.split(',').map((s) => s.trim()).filter(Boolean);
      g.standalone = {
        active: saActive,
        price_cents: saCents,
        ...(reqs.length && spCents !== null && Number.isFinite(spCents) && spCents >= 0
          ? { special: { requires_any_of: reqs, price_cents: spCents } } : {}),
      };
    }
    setSaving(true);
    const { error } = await supabase!.rpc('admin_update_product', {
      p_product_id: product.id, p_name: name.trim(), p_price_cents: cents,
      p_active: active, p_grants: g, p_copy: copy.trim() || null,
    });
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success(`Produto ${product.id} atualizado.`); void qc.invalidateQueries(); onClose(); }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar produto · {product.id}</DialogTitle>
          <DialogDescription>Alteração auditada — a trilha guarda antes/depois.</DialogDescription>
        </DialogHeader>
        <div className="mt-3 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="t-caption text-lavender">Nome</span>
            <input value={name} onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="t-caption text-lavender">Preço (R$)</span>
              <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal"
                className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
            </label>
            <label className="flex items-center gap-2 pt-6">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
              <span className="t-caption text-lavender">Ativo no catálogo</span>
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="t-caption text-lavender">Copy</span>
            <textarea value={copy} onChange={(e) => setCopy(e.target.value)} rows={3}
              className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
          </label>
          {product.kind === 'addon' && (
            <div className="flex flex-col gap-3 rounded-xl border border-gold/25 bg-gold/5 p-4">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={saActive} onChange={(e) => setSaActive(e.target.checked)} />
                <span className="t-ui text-ivory">Compra avulsa ativa</span>
              </label>
              <p className="t-caption text-lavender/70">
                Quando ativa, ignora os requisitos de leitura individual. Se desativada,
                volta a valer o campo <code>requires</code> do JSON abaixo.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="t-caption text-lavender">Preço avulso (R$)</span>
                  <input value={saPrice} onChange={(e) => setSaPrice(e.target.value)} inputMode="decimal"
                    className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="t-caption text-lavender">Preço especial (R$) — opcional</span>
                  <input value={saSpecialPrice} onChange={(e) => setSaSpecialPrice(e.target.value)} inputMode="decimal"
                    className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 text-ivory" />
                </label>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="t-caption text-lavender">Elegibilidade do especial (entitlements, vírgula)</span>
                <input value={saRequires} onChange={(e) => setSaRequires(e.target.value)}
                  placeholder="matrix.full, essence.report, journey.report"
                  className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 font-mono text-xs text-ivory" />
              </label>
              <p className="t-caption text-lavender/70">
                Prévia: sem leitura individual paga {saPrice || '—'} · com leitura elegível paga {saSpecialPrice || '—'}.
                O servidor resolve a condição a cada checkout.
              </p>
            </div>
          )}
          <label className="flex flex-col gap-1.5">
            <span className="t-caption text-lavender">Grants (JSON) — entitlements, créditos, benefícios, requisitos</span>
            <textarea value={grants} onChange={(e) => setGrants(e.target.value)} rows={8}
              className="rounded-lg border border-line bg-obsidian-sunken px-3 py-2 font-mono text-xs text-ivory" />
          </label>
          <div className="flex gap-2">
            <Button onClick={() => void submit()} disabled={saving}>Salvar</Button>
            <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}