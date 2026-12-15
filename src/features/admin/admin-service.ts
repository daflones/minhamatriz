import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

/**
 * Serviço do painel administrativo — dados reais via JWT do usuário.
 * Autorização efetiva está nas policies/RPCs (migration 0007); os guards
 * de rota aqui são apenas UX. Nenhum dado íntimo (matriz, diário,
 * conversas do Oráculo) é acessível por este serviço.
 */

export type AdminRole =
  | 'user' | 'owner' | 'admin' | 'financeiro' | 'editor'
  | 'revisor' | 'designer' | 'marketing' | 'suporte' | 'operacao';

export const ADMIN_ROLES: AdminRole[] = [
  'owner', 'admin', 'financeiro', 'editor', 'revisor',
  'designer', 'marketing', 'suporte', 'operacao',
];

export const ROLE_LABELS: Record<AdminRole, string> = {
  user: 'Usuário', owner: 'Owner', admin: 'Admin', financeiro: 'Financeiro',
  editor: 'Editor', revisor: 'Revisor', designer: 'Designer',
  marketing: 'Marketing', suporte: 'Suporte', operacao: 'Operação',
};

export function useAdminRole() {
  return useQuery({
    queryKey: ['admin', 'my-role'],
    queryFn: async (): Promise<AdminRole | null> => {
      if (!supabase) return null;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      return (data?.role as AdminRole) ?? 'user';
    },
    staleTime: 30_000,
  });
}

/* ---------- Dashboard: somente métricas que existem de verdade ---------- */

export interface AdminDashboard {
  users: number;
  activeSubscriptions: number;
  subscriptionsByPlan: Record<string, number>;
  aiJobsMonth: { total: number; failed: number; succeeded: number };
  ordersMonth: { total: number; revenueCents: number };
  editorial: { table: string; label: string; published: number; total: number }[];
}

async function countRows(table: string, status?: string) {
  let q = supabase!.from(table as never).select('id', { count: 'exact', head: true });
  if (status) q = q.eq('status', status) as never;
  const { count } = await q;
  return count ?? 0;
}

export function useAdminDashboard() {
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: async (): Promise<AdminDashboard | null> => {
      if (!supabase) return null;
      const month = new Date().toISOString().slice(0, 7) + '-01';

      const [users, subs, jobs, orders, fichas, karmic, cycles, reps, practices, manifestations] = await Promise.all([
        countRows('profiles'),
        supabase.from('subscriptions').select('plan_id, status').eq('status', 'active'),
        supabase.from('ai_jobs').select('status').gte('created_at', month),
        supabase.from('orders').select('amount_cents').eq('status', 'paid').gte('created_at', month),
        countRows('house_interpretations'),
        countRows('karmic_program_content'),
        countRows('cycle_interpretations'),
        countRows('arcana_representations'),
        countRows('practices'),
        countRows('energy_manifestations'),
      ]);
      const [fP, kP, cP, rP, pP, mP] = await Promise.all([
        countRows('house_interpretations', 'published'),
        countRows('karmic_program_content', 'published'),
        countRows('cycle_interpretations', 'published'),
        countRows('arcana_representations', 'published'),
        countRows('practices', 'published'),
        countRows('energy_manifestations', 'published'),
      ]);

      const byPlan: Record<string, number> = {};
      for (const s of subs.data ?? []) byPlan[s.plan_id] = (byPlan[s.plan_id] ?? 0) + 1;
      const jobRows = jobs.data ?? [];
      const orderRows = orders.data ?? [];

      return {
        users,
        activeSubscriptions: subs.data?.length ?? 0,
        subscriptionsByPlan: byPlan,
        ordersMonth: {
          total: orderRows.length,
          revenueCents: orderRows.reduce((a, o) => a + (o.amount_cents ?? 0), 0),
        },
        aiJobsMonth: {
          total: jobRows.length,
          failed: jobRows.filter((j) => j.status === 'failed').length,
          succeeded: jobRows.filter((j) => j.status === 'succeeded').length,
        },
        editorial: [
          { table: 'house_interpretations', label: 'Fichas casa × energia', published: fP, total: fichas },
          { table: 'karmic_program_content', label: 'Programas kármicos', published: kP, total: karmic },
          { table: 'cycle_interpretations', label: 'Ciclos', published: cP, total: cycles },
          { table: 'arcana_representations', label: 'Representações', published: rP, total: reps },
          { table: 'practices', label: 'Práticas do Templo', published: pP, total: practices },
          { table: 'energy_manifestations', label: 'Manifestações (44 cartas)', published: mP, total: manifestations },
        ],
      };
    },
    staleTime: 30_000,
  });
}

/* ---------- Usuários ---------- */

export interface AdminUser {
  id: string;
  display_name: string | null;
  gender: string | null;
  role: AdminRole;
  created_at: string;
  plan_id: string | null;
  subscription_id: string | null;
  subscription_end: string | null;
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ['admin', 'users'],
    queryFn: async (): Promise<AdminUser[]> => {
      if (!supabase) return [];
      const [{ data: profiles }, { data: subs }] = await Promise.all([
        supabase.from('profiles').select('id, display_name, gender, role, created_at').order('created_at', { ascending: false }),
        supabase.from('subscriptions').select('id, user_id, plan_id, current_period_end').eq('status', 'active'),
      ]);
      const subByUser = new Map((subs ?? []).map((s) => [s.user_id, s]));
      return (profiles ?? []).map((p) => ({
        id: p.id,
        display_name: p.display_name,
        gender: p.gender,
        role: p.role as AdminRole,
        created_at: p.created_at,
        plan_id: subByUser.get(p.id)?.plan_id ?? null,
        subscription_id: subByUser.get(p.id)?.id ?? null,
        subscription_end: subByUser.get(p.id)?.current_period_end ?? null,
      }));
    },
  });
}

/* ---------- Assinaturas ---------- */

export interface AdminSubscription {
  id: string;
  user_id: string;
  display_name: string | null;
  plan_id: string;
  status: string;
  provider: string | null;
  provider_ref: string | null;
  current_period_end: string | null;
  created_at: string;
}

export function useAdminSubscriptions() {
  return useQuery({
    queryKey: ['admin', 'subscriptions'],
    queryFn: async (): Promise<AdminSubscription[]> => {
      if (!supabase) return [];
      const [{ data: subs }, { data: profiles }] = await Promise.all([
        supabase.from('subscriptions').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, display_name'),
      ]);
      const nameByUser = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
      return (subs ?? []).map((s) => ({ ...s, display_name: nameByUser.get(s.user_id) ?? null }));
    },
  });
}

/* ---------- Comércio: planos e pedidos ---------- */

export interface AdminPlan {
  id: string;
  name: string;
  price_cents: number;
  ai_monthly_quota: number;
  max_connections: number;
  features: Record<string, unknown>;
}

export function useAdminPlans() {
  return useQuery({
    queryKey: ['admin', 'plans'],
    queryFn: async (): Promise<AdminPlan[]> => {
      if (!supabase) return [];
      const { data } = await supabase.from('plans').select('*').order('price_cents');
      return (data ?? []) as AdminPlan[];
    },
  });
}

export interface AdminOrder {
  id: string;
  user_id: string;
  display_name: string | null;
  plan_id: string;
  product_id: string | null;
  scope: string | null;
  condition: string | null;
  status: string;
  provider: string;
  amount_cents: number;
  currency: string;
  subscription_id: string | null;
  created_at: string;
}

export function useAdminOrders() {
  return useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: async (): Promise<AdminOrder[]> => {
      if (!supabase) return [];
      const [{ data: orders }, { data: profiles }] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('profiles').select('id, display_name'),
      ]);
      const nameByUser = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
      return (orders ?? []).map((o) => ({ ...o, display_name: nameByUser.get(o.user_id) ?? null })) as AdminOrder[];
    },
  });
}

export function useUpdatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: {
      planId: string; name: string; priceCents: number;
      aiMonthlyQuota: number; maxConnections: number; features?: Record<string, unknown>;
    }) => {
      const { error } = await supabase!.rpc('admin_update_plan', {
        p_plan_id: p.planId, p_name: p.name, p_price_cents: p.priceCents,
        p_ai_monthly_quota: p.aiMonthlyQuota, p_max_connections: p.maxConnections,
        p_features: p.features ?? null,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  });
}

/* ---------- Oráculo / operação ---------- */

export interface AdminAiJob {
  id: string;
  user_id: string;
  kind: string;
  status: string;
  model: string | null;
  provider: string | null;
  tokens_in: number | null;
  tokens_out: number | null;
  error: string | null;
  created_at: string;
}

export function useAdminAiJobs() {
  return useQuery({
    queryKey: ['admin', 'ai-jobs'],
    queryFn: async (): Promise<AdminAiJob[]> => {
      if (!supabase) return [];
      const { data } = await supabase
        .from('ai_jobs')
        .select('id, user_id, kind, status, model, provider, tokens_in, tokens_out, error, created_at')
        .order('created_at', { ascending: false })
        .limit(100);
      return data ?? [];
    },
  });
}

export function useAdminAiUsage() {
  return useQuery({
    queryKey: ['admin', 'ai-usage'],
    queryFn: async () => {
      if (!supabase) return [];
      const { data } = await supabase
        .from('ai_usage_monthly')
        .select('*')
        .order('month', { ascending: false })
        .limit(24);
      return data ?? [];
    },
  });
}

/* ---------- Auditoria ---------- */

export interface AuditLog {
  id: string;
  actor_id: string;
  action: string;
  target_table: string | null;
  target_id: string | null;
  reason: string | null;
  detail: Record<string, unknown>;
  created_at: string;
}

export function useAuditLogs() {
  return useQuery({
    queryKey: ['admin', 'audit'],
    queryFn: async (): Promise<AuditLog[]> => {
      if (!supabase) return [];
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      return data ?? [];
    },
  });
}

/* ---------- Mutações auditadas (RPCs do 0007) ---------- */

export function useSetUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AdminRole }) => {
      const { error } = await supabase!.rpc('admin_set_role', { p_user_id: userId, p_role: role });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useGrantSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, planId, reason }: { userId: string; planId: string; reason: string }) => {
      const { error } = await supabase!.rpc('admin_grant_subscription', {
        p_user_id: userId, p_plan_id: planId, p_reason: reason,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export function useRevokeSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ subscriptionId, reason }: { subscriptionId: string; reason: string }) => {
      const { error } = await supabase!.rpc('admin_revoke_subscription', {
        p_subscription_id: subscriptionId, p_reason: reason,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  });
}

/* ---------- Acervo: upload de arte das 44 cartas ---------- */

const CARD_EXT: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'image/avif': 'avif', 'image/gif': 'gif',
};
const CARD_MAX_BYTES = 15 * 1024 * 1024;

export function cardArtPath(energyId: number, manifestation: string, ext: string) {
  return `energias/${String(energyId).padStart(2, '0')}/${manifestation}.${ext}`;
}

/**
 * Upload de arte do acervo — sobe o arquivo no bucket `editorial` e
 * registra/atualiza a manifestação (unique energy_id × manifestation).
 * Status nasce 'published': o acervo é gerido por quem já tem papel editorial.
 */
export function useUploadCardArt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ energyId, manifestation, title, file, previousPath }: {
      energyId: number; manifestation: 'feminina' | 'masculina'; title: string;
      file: File; previousPath?: string | null;
    }) => {
      if (!supabase) throw new Error('Supabase não configurado');
      const ext = CARD_EXT[file.type] ?? file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
      if (file.size > CARD_MAX_BYTES) throw new Error('Arquivo maior que 15 MB');
      const path = cardArtPath(energyId, manifestation, ext);

      const { error: upErr } = await supabase.storage
        .from('editorial')
        .upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) throw new Error(upErr.message);

      const { error: rowErr } = await supabase
        .from('energy_manifestations')
        .upsert({
          energy_id: energyId,
          manifestation,
          title,
          image_path: path,
          status: 'published',
          published_at: new Date().toISOString(),
        }, { onConflict: 'energy_id,manifestation' });
      if (rowErr) throw new Error(rowErr.message);

      if (previousPath && previousPath !== path) {
        await supabase.storage.from('editorial').remove([previousPath]);
      }
      return path;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  });
}
