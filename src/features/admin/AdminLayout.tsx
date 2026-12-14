import * as React from 'react';
import { NavLink, Link, Outlet, useLocation, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, CreditCard, BookOpen, Image, Sparkles,
  ScrollText, ArrowLeft, ShieldCheck, Receipt, Tags,
} from 'lucide-react';
import { useAuth } from '@/features/auth/auth-context';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAdminRole, ADMIN_ROLES, ROLE_LABELS } from './admin-service';
import { LogoWordmark } from '@/components/brand/LogoWordmark';
import { Skeleton } from '@/components/ui/feedback';
import { cn } from '@/lib/utils';

const NAV_GROUPS: { label: string; items: { to: string; label: string; icon: typeof LayoutDashboard; roles?: string[] }[] }[] = [
  {
    label: 'Visão geral',
    items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Clientes',
    items: [
      { to: '/admin/users', label: 'Usuários', icon: Users, roles: ['owner', 'admin', 'financeiro', 'suporte', 'operacao'] },
      { to: '/admin/subscriptions', label: 'Assinaturas', icon: CreditCard, roles: ['owner', 'admin', 'financeiro', 'suporte', 'operacao'] },
    ],
  },
  {
    label: 'Comércio',
    items: [
      { to: '/admin/orders', label: 'Pedidos', icon: Receipt, roles: ['owner', 'admin', 'financeiro', 'suporte'] },
      { to: '/admin/commerce', label: 'Catálogo e regras', icon: Tags, roles: ['owner', 'admin', 'financeiro'] },
      { to: '/admin/plans', label: 'Planos', icon: Tags, roles: ['owner', 'admin', 'financeiro'] },
    ],
  },
  {
    label: 'Editorial',
    items: [
      { to: '/admin/content', label: 'Base de conhecimento', icon: BookOpen },
      { to: '/admin/assets/cards', label: 'Acervo · 44 cartas', icon: Image },
    ],
  },
  {
    label: 'Operação',
    items: [{ to: '/admin/oracle', label: 'Oráculo e jobs', icon: Sparkles, roles: ['owner', 'admin', 'operacao'] }],
  },
  {
    label: 'Administração',
    items: [{ to: '/admin/audit', label: 'Auditoria', icon: ScrollText, roles: ['owner', 'admin'] }],
  },
];

const BREADCRUMB: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/users': 'Usuários',
  '/admin/subscriptions': 'Assinaturas',
  '/admin/orders': 'Pedidos',
  '/admin/plans': 'Planos',
  '/admin/content': 'Base de conhecimento',
  '/admin/assets/cards': 'Acervo · 44 cartas',
  '/admin/oracle': 'Oráculo e jobs',
  '/admin/audit': 'Auditoria',
};

function breadcrumb(pathname: string): string {
  if (BREADCRUMB[pathname]) return BREADCRUMB[pathname];
  const parent = Object.keys(BREADCRUMB)
    .sort((a, b) => b.length - a.length)
    .find((k) => pathname.startsWith(k + '/'));
  return parent ? BREADCRUMB[parent] : 'Painel';
}

/** Shell do painel administrativo — guard de papel + navegação por grupos. */
export function AdminLayout() {
  const { user, loading } = useAuth();
  const role = useAdminRole();
  const { pathname } = useLocation();

  if (!isSupabaseConfigured) {
    return <Shell><Notice text="Backend não configurado — defina as variáveis do Supabase." /></Shell>;
  }
  if (loading || role.isLoading) {
    return <Shell><div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}</div></Shell>;
  }
  if (!user) return <Navigate to="/entrar" replace />;
  if (!role.data || !ADMIN_ROLES.includes(role.data)) {
    return (
      <Shell>
        <Notice
          title="Acesso restrito"
          text="Sua conta não tem papel administrativo. Peça a promoção a um owner ou administrador."
        />
      </Shell>
    );
  }
  const currentRole = role.data;

  return (
    <div className="flex min-h-screen bg-obsidian text-ivory">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-line bg-plum-deep/95 lg:flex">
        <Link to="/" className="flex items-center gap-2 border-b border-line px-5 py-4">
          <LogoWordmark className="h-5 w-auto text-ivory" />
        </Link>
        <nav className="flex-1 space-y-5 overflow-y-auto p-4" aria-label="Administração">
          {NAV_GROUPS.map((g) => {
            const items = g.items.filter((i) => !i.roles || i.roles.includes(currentRole));
            if (!items.length) return null;
            return (
            <div key={g.label}>
              <p className="t-eyebrow mb-2 px-2 text-lavender/60">{g.label}</p>
              <ul className="space-y-0.5">
                {items.map((i) => (
                    <li key={i.to}>
                      <NavLink
                        to={i.to}
                        end={i.to === '/admin'}
                        className={({ isActive }) => cn(
                          'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors',
                          isActive ? 'bg-gold/15 text-gold' : 'text-lavender hover:bg-plum/60 hover:text-ivory',
                        )}
                      >
                        <i.icon className="h-4 w-4 shrink-0" />
                        <span className="min-w-0 truncate">{i.label}</span>
                      </NavLink>
                    </li>
                  ))}
              </ul>
            </div>
            );
          })}
        </nav>
        <div className="border-t border-line p-4">
          <Link to="/app" className="t-caption flex items-center gap-2 text-lavender transition-colors hover:text-ivory">
            <ArrowLeft className="h-4 w-4" /> Voltar à plataforma
          </Link>
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col lg:pl-60">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-obsidian/90 px-5 py-3 backdrop-blur">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/" className="lg:hidden"><LogoWordmark className="h-4 w-auto text-ivory" /></Link>
            <nav className="t-caption min-w-0 truncate text-lavender" aria-label="Breadcrumb">
              Administração <span className="mx-1 text-lavender/40">/</span>
              <span className="text-ivory">{breadcrumb(pathname)}</span>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="t-caption hidden text-lavender sm:block">{user.email}</span>
            <span className="t-caption flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 text-gold">
              <ShieldCheck className="h-3.5 w-3.5" /> {ROLE_LABELS[currentRole]}
            </span>
          </div>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-line bg-obsidian/90 px-3 py-2 lg:hidden" aria-label="Administração">
          {NAV_GROUPS.flatMap((g) => g.items)
            .filter((i) => !i.roles || i.roles.includes(currentRole))
            .map((i) => (
              <NavLink
                key={i.to}
                to={i.to}
                end={i.to === '/admin'}
                className={({ isActive }) => cn(
                  'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors',
                  isActive ? 'bg-gold/15 text-gold' : 'text-lavender hover:text-ivory',
                )}
              >
                <i.icon className="h-3.5 w-3.5" /> {i.label}
              </NavLink>
            ))}
        </nav>
        <main className="flex-1 p-5 sm:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-obsidian p-8 text-ivory">{children}</div>;
}

function Notice({ title = 'Painel administrativo', text }: { title?: string; text: string }) {
  return (
    <div className="mm-editorial-panel mx-auto max-w-md rounded-2xl border p-8 text-center">
      <h1 className="t-h2 text-ivory">{title}</h1>
      <p className="t-body mt-3 text-lavender">{text}</p>
      <Link to="/app" className="t-caption mt-4 inline-block text-gold">← Voltar à plataforma</Link>
    </div>
  );
}
