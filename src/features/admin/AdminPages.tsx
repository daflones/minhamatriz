import * as React from 'react';
import { useAuth } from '@/features/auth/auth-context';
import {
  useAdminDashboard, useAdminUsers, useAdminSubscriptions, useAdminAiJobs,
  useAdminAiUsage, useAuditLogs, useSetUserRole, useGrantSubscription,
  useRevokeSubscription, ROLE_LABELS, ADMIN_ROLES, type AdminRole,
} from './admin-service';
import { Button } from '@/components/ui/button';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { formatDateTimeBR } from '@/lib/utils';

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
          label="Receita / MRR"
          value="Não disponível"
          hint="Sem gateway de pagamento integrado"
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
