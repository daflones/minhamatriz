import * as React from 'react';
import { cn } from '@/lib/utils';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { Button } from './button';
import { MoonStar, AlertTriangle, Inbox } from 'lucide-react';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('mm-skeleton animate-pulse rounded-lg bg-plum/50', className)}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong px-6 py-10 text-center', className)}>
      <div className="text-lavender">{icon ?? <Inbox className="h-8 w-8" />}</div>
      <h3 className="t-card text-ivory">{title}</h3>
      {description && <p className="t-body max-w-md text-lavender">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({
  title = 'Algo não saiu como esperado',
  description,
  onRetry,
  retryLabel = 'Tentar novamente',
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-6 py-10 text-center', className)}>
      <AlertTriangle className="h-8 w-8 text-destructive-foreground" />
      <h3 className="t-card text-ivory">{title}</h3>
      {description && <p className="t-body max-w-md text-lavender">{description}</p>}
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>{retryLabel}</Button>
      )}
    </div>
  );
}

/** Estado de conteúdo editorial pendente — honesto, sem texto inventado */
export function ContentPending({
  title = 'Interpretação em preparação',
  description = 'Esta ficha editorial ainda está sendo escrita e revisada pela nossa equipe. Assim que publicada, ela aparecerá aqui.',
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-3 rounded-xl border border-gold/25 bg-gold/5 px-6 py-10 text-center', className)}>
      <MoonStar className="h-8 w-8 text-gold" />
      <h3 className="t-card text-ivory">{title}</h3>
      <p className="t-body max-w-md text-lavender">{description}</p>
    </div>
  );
}

export function Badge({
  className,
  variant = 'default',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: 'default' | 'gold' | 'outline' | 'muted' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 t-caption font-medium',
        variant === 'default' && 'bg-plum text-ivory',
        variant === 'gold' && 'bg-gold/15 text-gold border border-gold/30',
        variant === 'outline' && 'border border-line-strong text-ivory',
        variant === 'muted' && 'bg-lavender/15 text-lavender',
        className,
      )}
      {...props}
    />
  );
}

/** Display only while the corresponding operation is actually pending. */
export function CentelhaLoading({ message='Preparando seu universo…', compact=false }: {message?:string;compact?:boolean}) {
  return <div role="status" aria-live="polite" className={cn('mm-centelha-loading',compact&&'mm-centelha-compact')}>
    <div className="mm-centelha-mark" aria-hidden="true"><span/><LogoSymbol className="h-full w-full text-gold" draw={!compact}/></div>
    <p className="t-caption text-lavender mm-centelha-msg">{message}</p>
  </div>;
}
