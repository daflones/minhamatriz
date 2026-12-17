import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { BrandAtmosphere } from '@/components/brand/BrandAtmosphere';
import { LogoWordmark } from '@/components/brand/LogoWordmark';
import { Button } from '@/components/ui/button';
import { CelestialBackground } from '@/components/geometria';
import { GalaxyBackground } from '@/components/ui/galaxy-background';

export function PublicLayout() {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className="mm-public-shell flex min-h-screen flex-col">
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
            <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
              {pathname === "/" ? <a href="#planos">Leituras</a> : <Link to="/planos">Planos</Link>}
            </Button>
            <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
              {pathname === "/" ? <a href="#matriz">Como funciona</a> : <Link to="/calcular">Calcular</Link>}
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/entrar">Entrar</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/calcular">Começar agora</Link>
            </Button>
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
