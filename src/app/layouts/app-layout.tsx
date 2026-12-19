import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Sparkles, Home, Grid3x3, Route, Hourglass, RefreshCcw,
  Users, Orbit, Church, BookOpen, MessageCircleQuestion,
  LogOut, PanelLeftClose, PanelLeftOpen, Sun, Eye, Moon, CircleUser, Bell, ShieldCheck, Gem,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { BrandAtmosphere } from '@/components/brand/BrandAtmosphere';
import { LogoWordmark } from '@/components/brand/LogoWordmark';
import { CelestialBackground } from '@/components/geometria';
import { GalaxyBackground } from '@/components/ui/galaxy-background';
import { useAuth } from '@/features/auth/auth-context';
import { useExperience, ExperienceControls } from '@/features/app/ExperienceControls';
import { ModuleSearch } from '@/features/app/ModuleSearch';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useAdminRole, ADMIN_ROLES } from '@/features/admin/admin-service';
import { SparkBurstLayer, SparkleCursor, TiltDelegate, RevealDelegate, ParallaxDelegate, sparkBurst, sparkTravel } from '@/components/effects/effects';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const NAV_GROUPS: { id: string; label: string; items: NavItem[] }[] = [
  {
    id: 'descobrir',
    label: 'Descobrir',
    items: [
      { to: '/app', label: 'Meu Universo', icon: Home, end: true },
      { to: '/app/matriz', label: 'Minha Matriz', icon: Grid3x3 },
      { to: '/app/essencia', label: 'Minha Essência', icon: Sparkles },
      { to: '/app/jornada', label: 'Minha Jornada', icon: Route },
      { to: '/app/memorias', label: 'Memórias da Alma', icon: Hourglass },
      { to: '/app/ciclos', label: 'Roda da Vida', icon: RefreshCcw },
      { to: '/app/conexoes', label: 'Conexões', icon: Users },
    ],
  },
  {
    id: 'conectar',
    label: 'Conectar',
    items: [
      { to: '/app/arquetipos', label: 'Conexão Arquetípica', icon: Orbit },
      { to: '/app/templo', label: 'Templo Interior', icon: Church },
      { to: '/app/diario', label: 'Meu Diário', icon: BookOpen },
      { to: '/app/oraculo', label: 'Oráculo', icon: MessageCircleQuestion },
    ],
  },
  {
    id: 'voce',
    label: 'Você',
    items: [
      { to: '/app/planos', label: 'Jornadas', icon: Gem },
      { to: '/app/perfil', label: 'Perfil', icon: CircleUser },
    ],
  },
];

const BOTTOM_NAV: NavItem[] = [
  { to: '/app', label: 'Início', icon: Sun, end: true },
  { to: '/app/matriz', label: 'Matriz', icon: (p) => <LogoSymbol strokeWidth={7} {...p} /> },
  { to: '/app/ciclos', label: 'Explorar', icon: Orbit },
  { to: '/app/oraculo', label: 'Oráculo', icon: Eye },
  { to: '/app/perfil', label: 'Eu', icon: Moon },
];

function navSpark(e: React.MouseEvent, activeSelector: string) {
  const target = e.currentTarget as HTMLElement;
  const prev = target.closest('nav')?.querySelector(activeSelector) as HTMLElement | null;
  const r = target.getBoundingClientRect();
  const x2 = r.left + r.width / 2, y2 = r.top + r.height / 2;
  if (prev && prev !== target) {
    const pr = prev.getBoundingClientRect();
    sparkTravel(pr.left + pr.width / 2, pr.top + pr.height / 2, x2, y2);
  } else {
    sparkBurst(x2, y2, 12);
  }
}

function useNavGroups() {
  const role = useAdminRole();
  return React.useMemo(() => {
    if (!role.data || !ADMIN_ROLES.includes(role.data)) return NAV_GROUPS;
    return [...NAV_GROUPS, {
      id: 'admin', label: 'Gestão',
      items: [{ to: '/admin', label: 'Administração', icon: ShieldCheck, end: true }],
    }];
  }, [role.data]);
}

/** Grade de ícones para o menu mobile (bottom sheet) — tudo visível sem rolagem. */
function MobileNavGrid({ onNavigate }: { onNavigate?: () => void }) {
  const groups = useNavGroups();
  return (
    <div className="mt-4 flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.id}>
          <p className="t-eyebrow mb-2 px-1 text-[0.6rem] text-lavender/70">{group.label}</p>
          <div className="grid grid-cols-4 gap-2">
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={(e) => { navSpark(e, '.mm-nav-tile-active'); onNavigate?.(); }}
                className={({ isActive }) =>
                  cn(
                    'mm-nav-tile flex flex-col items-center justify-center gap-1.5 rounded-2xl px-1 py-3 text-center text-lavender transition-colors',
                    'hover:bg-plum/50 hover:text-ivory',
                    isActive && 'mm-nav-tile-active text-gold',
                  )
                }
              >
                <item.icon className="h-6 w-6" />
                <span className="text-[0.58rem] font-medium leading-tight">{item.label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function NavList({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const indicatorId = React.useId();
  const reduced = useReducedMotion();
  const groups = useNavGroups();
  return (
    <nav className="flex flex-col gap-5" aria-label="Navegação principal">
      {groups.map((group) => (
        <div key={group.id}>
          {!collapsed && (
            <p className="t-eyebrow mb-2 px-3 text-[0.6rem] text-lavender/70">{group.label}</p>
          )}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={(e) => { navSpark(e, '.mm-nav-active'); onNavigate?.(); }}
                  title={item.label}
                  className={({ isActive }) =>
                    cn(
                      'mm-nav-item t-ui flex items-center gap-3 rounded-lg px-3 py-2 text-lavender transition-colors',
                      'hover:bg-plum/50 hover:text-ivory',
                      isActive && 'mm-nav-active mm-nav-sliding text-ivory [&_svg]:text-gold',
                      collapsed && 'justify-center px-2',
                    )
                  }
                >
                  {({ isActive }) => <>{isActive && <motion.span aria-hidden="true" className="mm-nav-indicator" layoutId={indicatorId} transition={reduced ? {duration:0} : {type:"spring", stiffness:380, damping:38}} />}<item.icon className="relative z-10 h-5 w-5 shrink-0" />{!collapsed && <span className="relative z-10 truncate">{item.label}</span>}</>}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserMenu({ collapsed }: { collapsed?: boolean }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <div className={cn('mt-auto flex flex-col gap-2 border-t border-line pt-4', collapsed && 'items-center')}>
      {!collapsed && (
        <NavLink to="/app/perfil" className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-lavender hover:text-ivory">
          <CircleUser className="h-4 w-4 shrink-0 text-gold" />
          <span className="t-caption truncate">{user?.email ?? 'Conta local'}</span>
        </NavLink>
      )}
      {collapsed && (
        <NavLink to="/app/perfil" className="rounded-lg p-2 text-lavender hover:bg-plum/50 hover:text-ivory" aria-label="Perfil">
          <CircleUser className="h-5 w-5" />
        </NavLink>
      )}
      <button
        type="button"
        onClick={async () => {
          await signOut();
          navigate('/');
        }}
        className={cn('t-ui flex items-center gap-3 rounded-lg px-3 py-2 text-lavender transition-colors hover:bg-plum/50 hover:text-ivory', collapsed && 'justify-center px-2')}
      >
        <LogOut className="h-5 w-5 shrink-0" />
        {!collapsed && <span>Sair</span>}
      </button>
    </div>
  );
}

export function AppLayout() {
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const location = useLocation();
  const experience = useExperience(location.pathname);
  const protectedMatrix = location.pathname.startsWith('/app/matriz');
  const contentRef = React.useRef<HTMLDivElement>(null);
  // Animate content only outside the original matrix reading/reveal routes.
  React.useEffect(() => {
    if (location.pathname.startsWith('/app/matriz') || location.pathname === '/calcular') return;
    const node = contentRef.current;
    if (!node?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const animation = node.animate(
      [{ opacity: .5, filter: 'blur(6px)', transform: 'translateY(10px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' }],
      { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
    return () => animation.cancel();
  }, [location.pathname]);
  const { user } = useAuth();

  return (
    <div className={cn("mm-app-shell flex min-h-screen", experience.immersive && "mm-immersive", !protectedMatrix && experience.prefs.reading === "large" && "mm-reading-large")}>
      <SparkBurstLayer />
      <SparkleCursor />
      <TiltDelegate />
      <RevealDelegate />
      <ParallaxDelegate />
      <a href="#conteudo" className="skip-link">Ir para o conteúdo</a>

      {/* Sidebar desktop */}
      <aside
        className={cn(
          'mm-sidebar sticky top-0 z-30 hidden h-screen shrink-0 flex-col overflow-y-auto border-r border-line bg-obsidian-sunken/80 p-4 backdrop-blur lg:flex',
          collapsed ? 'w-[4.5rem]' : 'w-64',
          'transition-[width] duration-300 ease-out',
        )}
      >
        <div className={cn('mb-6 flex items-center', collapsed ? 'justify-center' : 'justify-between px-2')}>
          <NavLink to="/app" aria-label="Minha Matriz — início" className="flex items-center gap-2.5">
            <LogoSymbol className="h-9 w-9 text-gold" />
            {!collapsed && <LogoWordmark className="h-4 text-ivory" />}
          </NavLink>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Recolher menu"
              className="rounded-md p-1.5 text-lavender hover:bg-plum/50 hover:text-ivory"
            >
              <PanelLeftClose className="h-4.5 w-4.5" />
            </button>
          )}
        </div>
        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expandir menu"
            className="mb-4 self-center rounded-md p-1.5 text-lavender hover:bg-plum/50 hover:text-ivory"
          >
            <PanelLeftOpen className="h-4.5 w-4.5" />
          </button>
        )}
        <NavList collapsed={collapsed} />
        <UserMenu collapsed={collapsed} />
      </aside>

      {/* Coluna principal */}
      <div className="relative isolate flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="mm-topbar sticky top-0 z-40 flex h-16 items-center justify-between border-b border-line bg-obsidian/90 px-4 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Abrir menu"
                  className="rounded-md p-2 text-lavender hover:bg-plum/50 lg:hidden"
                >
                  <PanelLeftOpen className="h-5 w-5" />
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="mm-app-sheet rounded-t-3xl px-5 pb-8 pt-1">
                <div className="mt-3 flex items-center gap-3">
                  <LogoSymbol className="h-7 w-7 text-gold" />
                  <LogoWordmark className="h-4 text-ivory" />
                </div>
                <MobileNavGrid onNavigate={() => setMobileMenuOpen(false)} />
                <UserMenu />
              </SheetContent>
            </Sheet>
            <NavLink to="/app" className="flex items-center gap-2.5 lg:hidden" aria-label="Minha Matriz">
              <LogoSymbol className="h-9 w-9 text-gold" />
              <LogoWordmark className="h-[1.05rem] text-ivory" />
            </NavLink>
          </div>
          <div className="flex items-center gap-1">
            <ModuleSearch />
            <ExperienceControls experience={experience} />
            <Dialog><DialogTrigger asChild><Button variant="ghost" size="icon" aria-label="Notificações"><Bell className="h-5 w-5" /></Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Notificações</DialogTitle><DialogDescription>Seu espaço de novidades.</DialogDescription></DialogHeader><div className="mm-notification-empty"><Bell className="mx-auto h-7 w-7 text-gold" /><p className="t-card mt-3 text-ivory">Notificações em preparação</p><p className="t-caption mt-2 text-lavender">Este recurso ainda não está ativo.</p></div></DialogContent></Dialog>
            <NavLink
              to="/app/perfil"
              aria-label="Perfil"
              className="rounded-full p-2 text-lavender transition-colors hover:bg-plum/50 hover:text-ivory"
            >
              <CircleUser className="h-6 w-6" />
            </NavLink>
          </div>
        </header>

        {/* Conteúdo */}
        <main id="conteudo" className="relative isolate min-w-0 flex-1 px-4 pb-24 pt-6 lg:px-8 lg:pb-10">
          <div className="mm-atmosphere pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
            <CelestialBackground variant="minimal" intensity={0.6} speed={0.6} />
            <GalaxyBackground routeKey={location.pathname} quiet={protectedMatrix} intensity={protectedMatrix ? .72 : 1} />
            <BrandAtmosphere showEmblem={!(location.pathname === "/app" || location.pathname.startsWith("/app/matriz") || location.pathname.startsWith("/app/conexoes") || location.pathname.startsWith("/app/arquetipos"))} />
            {['/app/essencia', '/app/jornada', '/app/memorias', '/app/templo'].some((p) => location.pathname.startsWith(p)) && <div className="mm-aurora" data-parallax="0.05" />}
          </div>
          <div ref={contentRef} className="mx-auto w-full min-w-0 max-w-[76rem]">
            <Outlet context={{ user }} />
          </div>
        </main>

        {/* Bottom nav mobile */}
        <nav
          className="mm-mobile-nav fixed inset-x-0 bottom-0 z-40 flex h-[4.25rem] items-stretch border-t border-line bg-obsidian-sunken/95 backdrop-blur lg:hidden"
          aria-label="Navegação inferior"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {BOTTOM_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={(e) => navSpark(e, '.mm-dock-link.is-active')}
              className={({ isActive }) =>
                cn(
                  'mm-bottom-link mm-dock-link relative flex flex-1 flex-col items-center justify-center gap-1 text-lavender transition-colors',
                  'hover:text-ivory focus-visible:bg-plum/40',
                  isActive && 'is-active text-gold',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <motion.span aria-hidden="true" className="mm-dock-indicator" layoutId="mm-dock-glow" transition={{ type: 'spring', stiffness: 380, damping: 38 }} />}
                  <span aria-hidden="true" className="mm-dock-dot" />
                  <item.icon className="relative z-10 h-5 w-5" />
                  <span className="relative z-10 text-[0.65rem] font-medium">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
