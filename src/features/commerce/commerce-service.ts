import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/features/auth/auth-context';

/**
 * Estrutura comercial: catálogo, entitlements, carteira de créditos do
 * Oráculo e benefícios de Conexão de Almas. Toda a decisão de preço,
 * elegibilidade e concessão acontece no servidor (RPCs) — o frontend
 * apenas exibe e dispara.
 */

export interface CommerceProduct {
  id: string;
  name: string;
  pillar: string | null;
  kind: 'one_time' | 'subscription' | 'addon' | 'credit_pack';
  rank: number;
  price_cents: number;
  active: boolean;
  sort_order: number;
  copy: string | null;
  grants: {
    entitlements?: string[];
    scope_entitlements?: string[];
    credits?: number;
    courtesy_credits?: number;
    soul_benefits?: number;
    requires?: string[];
    standalone?: { active?: boolean; price_cents?: number; special?: { price_cents?: number } };
  };
}

export interface Entitlement {
  id: string;
  key: string;
  source_type: 'product' | 'subscription' | 'admin' | 'migration';
  valid_to: string | null;
  status: string;
}

export interface CreditGrant {
  id: string;
  source: string;
  qty_total: number;
  qty_available: number;
  granted_at: string;
  expires_at: string | null;
  status: string;
}

export interface ConnectionBenefit {
  id: string;
  origin: 'journey_courtesy' | 'subscription_cycle' | 'admin';
  status: 'available' | 'reserved' | 'used' | 'expired';
  expires_at: string | null;
  connection_id: string | null;
}

export interface ProductQuote {
  eligible: boolean;
  reason?: string;
  price_cents?: number;
  deduction_cents?: number;
  final_cents?: number;
  is_upgrade?: boolean;
  owned_rank?: number;
  needs_scope?: boolean;
  missing?: string[];
  condition?: 'standard' | 'standalone' | 'special';
}

const EMPTY_ENTITLEMENTS: Entitlement[] = [];

export function useProducts(kind?: CommerceProduct['kind']) {
  return useQuery({
    queryKey: ['commerce-products', kind ?? 'all'],
    enabled: !!supabase,
    queryFn: async () => {
      let q = supabase!
        .from('commerce_products')
        .select('id, name, pillar, kind, rank, price_cents, active, sort_order, copy, grants')
        .eq('active', true)
        .order('sort_order');
      if (kind) q = q.eq('kind', kind);
      const { data, error } = await q;
      if (error) throw error;
      return data as CommerceProduct[];
    },
  });
}

/** Todos os produtos visíveis (admin inclui inativos). */
export function useAllProducts() {
  return useQuery({
    queryKey: ['commerce-products', 'admin'],
    enabled: !!supabase,
    queryFn: async () => {
      const { data, error } = await supabase!
        .from('commerce_products')
        .select('*')
        .order('sort_order');
      if (error) throw error;
      return data as CommerceProduct[];
    },
  });
}

export function useEntitlements() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.entitlements(user?.id ?? 'anon'),
    enabled: !!supabase && !!user,
    queryFn: async () => {
      const { data, error } = await supabase!
        .from('user_entitlements')
        .select('id, key, source_type, valid_to, status')
        .eq('status', 'active');
      if (error) throw error;
      return (data ?? []) as Entitlement[];
    },
  });
}

/**
 * Verifica um entitlement do usuário logado. Admin/owner passam por bypass
 * no servidor; aqui o hook devolve os direitos e o consumidor decide —
 * para bypass local (só UX), ver `useIsPrivileged` em AdminLayout.
 */
export function useHasEntitlement(key: string | null): boolean {
  const { data } = useEntitlements();
  if (!key) return true;
  return (data ?? EMPTY_ENTITLEMENTS).some(
    (e) => e.key === key && (!e.valid_to || new Date(e.valid_to) > new Date()),
  );
}

/** Nível de leitura individual possuído (0 = nenhum, 3 = Jornada). */
export function useOwnedRank(): number {
  const { data } = useEntitlements();
  const keys = new Set((data ?? EMPTY_ENTITLEMENTS).map((e) => e.key));
  if (keys.has('journey.report')) return 3;
  if (keys.has('essence.report')) return 2;
  if (keys.has('matrix.full')) return 1;
  return 0;
}

export function useCreditBalance() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['credit-balance', user?.id],
    enabled: !!supabase && !!user,
    queryFn: async () => {
      const { data, error } = await supabase!.rpc('credit_balance', { p_user: user!.id });
      if (error) throw error;
      return data as number;
    },
  });
}

export function useCreditGrants() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['credit-grants', user?.id],
    enabled: !!supabase && !!user,
    queryFn: async () => {
      const { data, error } = await supabase!
        .from('credit_grants')
        .select('id, source, qty_total, qty_available, granted_at, expires_at, status')
        .order('granted_at', { ascending: false });
      if (error) throw error;
      return data as CreditGrant[];
    },
  });
}

export function useConnectionBenefits() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['connection-benefits', user?.id],
    enabled: !!supabase && !!user,
    queryFn: async () => {
      const { data, error } = await supabase!
        .from('connection_benefits')
        .select('id, origin, status, expires_at, connection_id')
        .order('available_at', { ascending: true });
      if (error) throw error;
      return data as ConnectionBenefit[];
    },
  });
}

export function useProductQuote(productId: string | null, scope?: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['product-quote', productId, scope, user?.id],
    enabled: !!supabase && !!user && !!productId,
    queryFn: async () => {
      const { data, error } = await supabase!.rpc('quote_product', {
        p_product_id: productId!,
        p_scope: scope ?? null,
      });
      if (error) throw error;
      return data as ProductQuote;
    },
  });
}

export function usePurchase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ productId, scope }: { productId: string; scope?: string }) => {
      const { data, error } = await supabase!.rpc('purchase_product', {
        p_product_id: productId,
        p_scope: scope ?? null,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, _v, _c) => {
      void qc.invalidateQueries();
    },
  });
}

export function useMySubscription() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['my-subscription', user?.id],
    enabled: !!supabase && !!user,
    queryFn: async () => {
      const { data, error } = await supabase!
        .from('subscriptions')
        .select('id, plan_id, status, current_period_end')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1);
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
}

export function useCommerceSettings() {
  return useQuery({
    queryKey: ['commerce-settings'],
    enabled: !!supabase,
    queryFn: async () => {
      const { data, error } = await supabase!
        .from('commerce_settings')
        .select('key, value');
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((s) => [s.key, s.value]));
    },
  });
}

export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
