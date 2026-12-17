import * as React from 'react';
import { Link } from 'react-router-dom';
import { Lock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/auth-context';
import { supabase } from '@/lib/supabase';
import {
  useEntitlements, useProductQuote, usePurchase, formatBRL,
} from './commerce-service';

/** Papel privilegiado (owner/admin) — mesmo bypass do servidor, só para UX. */
export function useIsPrivileged(): boolean {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ['profile-role', user?.id],
    enabled: !!supabase && !!user,
    queryFn: async () => {
      const { data } = await supabase!
        .from('profiles').select('role').eq('id', user!.id).maybeSingle();
      return (data?.role as string) ?? 'user';
    },
    staleTime: 60_000,
  });
  return data === 'owner' || data === 'admin';
}

/** Verdadeiro se o usuário possui o entitlement (ou é owner/admin). */
export function useEntitled(key: string | null): { entitled: boolean; loading: boolean } {
  const { data, isLoading } = useEntitlements();
  const privileged = useIsPrivileged();
  if (!key) return { entitled: true, loading: false };
  const entitled = privileged || (data ?? []).some(
    (e) => e.key === key && (!e.valid_to || new Date(e.valid_to) > new Date()),
  );
  return { entitled, loading: isLoading };
}

/**
 * Portão de acesso: renderiza filhos quando o usuário possui o entitlement.
 * Caso contrário mostra painel de desbloqueio com cotação e compra direta
 * (sandbox hoje — o servidor já calcula upgrade e elegibilidade).
 */
export function Gate({
  feature,
  productId,
  scope,
  title,
  description,
  children,
}: {
  feature: string;
  productId: string;
  scope?: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const { entitled, loading } = useEntitled(feature);
  const { data: quote } = useProductQuote(user ? productId : null, scope ?? null);
  const purchase = usePurchase();
  const [error, setError] = React.useState<string | null>(null);

  if (entitled) return <>{children}</>;

  return (
    <div className="rounded-2xl border border-gold/25 bg-gold/5 p-6 text-center" data-tilt={5}>
      <Lock className="mx-auto h-6 w-6 text-gold" />
      <h3 className="t-card mt-3 text-ivory">{title}</h3>
      {description && <p className="t-body mx-auto mt-2 max-w-md text-lavender">{description}</p>}
      {!user ? (
        <Button className="mt-5" asChild><Link to="/entrar">Entrar para continuar</Link></Button>
      ) : loading || !quote ? (
        <p className="t-caption mt-4 text-lavender">Verificando acesso…</p>
      ) : quote.eligible ? (
        <div className="mt-5">
          <p className="t-body text-ivory">
            {formatBRL(quote.final_cents ?? quote.price_cents ?? 0)}
            {quote.is_upgrade && quote.deduction_cents ? (
              <span className="t-caption ml-2 text-lavender">
                (abatido {formatBRL(quote.deduction_cents)} do que você já possui)
              </span>
            ) : null}
          </p>
          <Button
            className="mt-3"
            disabled={purchase.isPending}
            onClick={() => {
              setError(null);
              purchase.mutate({ productId, scope }, {
                onError: (e) => setError(e.message),
              });
            }}
          >
            {purchase.isPending ? 'Processando…' : 'Desbloquear agora'}
          </Button>
          {error && <p role="alert" className="t-caption mt-2 text-red-300">{error}</p>}
        </div>
      ) : (
        <div className="mt-5">
          <p className="t-caption text-lavender">{quote.reason}</p>
          <Button className="mt-3" variant="outline" asChild>
            <Link to="/app/planos"><Sparkles className="h-4 w-4" /> Ver jornadas</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
