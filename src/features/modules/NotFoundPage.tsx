import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { LogoSymbol } from '@/components/brand/LogoSymbol';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-4 text-center">
      <LogoSymbol className="h-12 w-12 text-gold" />
      <h1 className="t-h1 text-ivory">Esta página não existe</h1>
      <p className="t-body max-w-md text-lavender">
        O caminho se perdeu entre as estrelas. Volte para o seu universo.
      </p>
      <Button asChild><Link to="/">Voltar ao início</Link></Button>
    </div>
  );
}
