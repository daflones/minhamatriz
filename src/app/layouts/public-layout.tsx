import { Link, Outlet } from 'react-router-dom';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { Button } from '@/components/ui/button';

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#conteudo" className="skip-link">Ir para o conteúdo</a>
      <header className="sticky top-0 z-40 border-b border-line/60 bg-obsidian/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[76rem] items-center justify-between px-4 lg:px-6">
          <Link to="/" className="flex items-center gap-3" aria-label="Minha Matriz — página inicial">
            <LogoSymbol className="h-9 w-9 text-gold" />
            <span className="hidden flex-col leading-none sm:flex">
              <span className="font-editorial text-lg tracking-tight text-ivory">minha matriz</span>
              <span className="text-[0.55rem] font-medium uppercase tracking-[0.15em] text-lavender">
                O universo em você
              </span>
            </span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Navegação pública">
            <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
              <Link to="/planos">Planos</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
              <Link to="/calcular">Calcular</Link>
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
      <main id="conteudo" className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line/60">
        <div className="mx-auto flex w-full max-w-[76rem] flex-col gap-4 px-4 py-10 sm:flex-row sm:items-end sm:justify-between lg:px-6">
          <div className="flex items-center gap-3">
            <LogoSymbol className="h-8 w-8 text-gold" />
            <div>
              <p className="font-editorial text-ivory">minha matriz</p>
              <p className="t-caption text-lavender">O caminho de volta a si.</p>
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
