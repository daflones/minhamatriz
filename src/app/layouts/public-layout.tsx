import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { BrandAtmosphere } from '@/components/brand/BrandAtmosphere';
import { LogoWordmark } from '@/components/brand/LogoWordmark';
import { Button } from '@/components/ui/button';
import { CelestialBackground } from '@/components/geometria';
import { GalaxyBackground } from '@/components/ui/galaxy-background';
import { SparkBurstLayer, SparkleCursor, TiltDelegate, RevealDelegate, ParallaxDelegate } from '@/components/effects/effects';

export function PublicLayout() {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className="mm-public-shell flex min-h-screen flex-col">
      <SparkBurstLayer />
      <SparkleCursor />
      <TiltDelegate />
      <RevealDelegate />
      <ParallaxDelegate />
      <a href="#conteudo" className="skip-link">Ir para o conteúdo</a>
      <header className={`mm-topbar sticky top-0 z-40 border-b border-line/60 bg-obsidian/85 backdrop-blur${scrolled ? ' mm-topbar-slim' : ''}`}>
        <div className="mm-topbar-inner mx-auto flex w-full max-w-[76rem] items-center justify-between px-4 lg:px-6">
          <Link to="/" className="flex items-center gap-3" aria-label="Minha Matriz — página inicial">
            <LogoSymbol className="h-9 w-9 text-gold" />
            <span className="hidden flex-col justify-center leading-none sm:flex">
              <LogoWordmark className="h-[1.15rem] text-ivory" />
              <span className="mt-1.5 text-[0.55rem] font-medium uppercase tracking-[0.38em] text-gold">
                O universo em você
              </span>
            </span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Navegação pública">
            <Button variant="ghost" size="sm" asChild className="mm-link-slide hidden sm:inline-flex">
              {pathname === "/" ? <a href="#planos">Leituras</a> : <Link to="/planos">Planos</Link>}
            </Button>
            <Button variant="ghost" size="sm" asChild className="mm-link-slide hidden sm:inline-flex">
              {pathname === "/" ? <a href="#matriz">Como funciona</a> : <Link to="/calcular">Calcular</Link>}
            </Button>
            <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
              <Link to="/entrar">Entrar</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/calcular">Começar agora</Link>
            </Button>
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Abrir menu"
                  className="rounded-md p-2 text-lavender transition-colors hover:bg-plum/50 hover:text-ivory sm:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 max-w-[88vw] p-6">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-3">
                    <LogoSymbol className="h-8 w-8 text-gold" />
                    <LogoWordmark className="h-4 text-ivory" />
                  </SheetTitle>
                </SheetHeader>
                <nav className="mt-8 flex flex-col gap-1" aria-label="Menu móvel">
                  {(pathname === '/' ? [
                    ['Mapa demonstrativo', '#matriz'],
                    ['Sua jornada', '#jornada'],
                    ['O que você descobre', '#como-funciona'],
                    ['Arquétipos', '#arquetipos'],
                    ['Leituras', '#leituras'],
                    ['Jornadas e planos', '#planos'],
                    ['Perguntas frequentes', '#faq'],
                  ] : [
                    ['Início', '/'],
                    ['Planos', '/planos'],
                    ['Arquétipos', '/arquetipos'],
                    ['Calcular', '/calcular'],
                  ] as [string, string][]).map(([label, href]) => (
                    href.startsWith('#') ? (
                      <a key={href} href={href} onClick={() => setMobileOpen(false)}
                        className="mm-mobile-link t-ui rounded-lg px-3 py-3 text-ivory transition-colors hover:bg-plum/50 hover:text-gold">
                        {label}
                      </a>
                    ) : (
                      <Link key={href} to={href} onClick={() => setMobileOpen(false)}
                        className="mm-mobile-link t-ui rounded-lg px-3 py-3 text-ivory transition-colors hover:bg-plum/50 hover:text-gold">
                        {label}
                      </Link>
                    )
                  ))}
                </nav>
                <div className="mt-8 flex flex-col gap-3 border-t border-line pt-6">
                  <Button asChild><Link to="/calcular" onClick={() => setMobileOpen(false)}>Começar agora</Link></Button>
                  <Button variant="outline" asChild><Link to="/entrar" onClick={() => setMobileOpen(false)}>Entrar</Link></Button>
                </div>
              </SheetContent>
            </Sheet>
          </nav>
        </div>
      </header>
      <main id="conteudo" className="relative isolate min-w-0 flex-1">
        <div className="mm-atmosphere pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
          <CelestialBackground variant="minimal" intensity={0.5} speed={0.6} />
          <GalaxyBackground routeKey={pathname} quiet={pathname === "/calcular"} intensity={pathname === "/" ? .9 : .48} />
          <BrandAtmosphere showEmblem={!["/", "/entrar", "/cadastro", "/recuperar-senha", "/auth/callback", "/calcular", "/onboarding"].includes(pathname)} />
        </div>
        <Outlet />
      </main>
      <footer className="border-t border-line/60">
        <div className="mx-auto flex w-full max-w-[76rem] flex-col gap-4 px-4 py-10 sm:flex-row sm:items-end sm:justify-between lg:px-6">
          <div className="flex items-center gap-3">
            <LogoSymbol className="h-8 w-8 text-gold" />
            <div className="flex flex-col justify-center">
              <LogoWordmark className="h-4 text-ivory" />
              <p className="t-caption mt-1.5 text-lavender">O caminho de volta a si.</p>
            </div>
          </div>
          <p className="t-caption max-w-md text-lavender/80">
            Plataforma de autoconhecimento espiritual e interpretação simbólica.
            Não é diagnóstico, previsão factual ou terapia clínica.
          </p>
        </div>
      </footer>
    </div>
  );
}
