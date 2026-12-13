import { cn } from '@/lib/utils';

/**
 * Símbolo da marca: círculo com órbitas elípticas e estrela central.
 * Vetorização fiel à referência de marca (identidade/marca-referencia.png);
 * pendente apenas o lettering definitivo aprovado.
 */
export function LogoSymbol({ className, strokeWidth = 2.5 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      role="img"
      aria-label="Símbolo Minha Matriz"
      className={cn('shrink-0', className)}
    >
      {/* Círculo externo */}
      <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth={strokeWidth} />
      {/* Órbitas elípticas entrelaçadas */}
      <ellipse cx="50" cy="50" rx="46" ry="18" stroke="currentColor" strokeWidth={strokeWidth * 0.8} />
      <ellipse
        cx="50" cy="50" rx="46" ry="18"
        transform="rotate(60 50 50)"
        stroke="currentColor" strokeWidth={strokeWidth * 0.8}
      />
      <ellipse
        cx="50" cy="50" rx="46" ry="18"
        transform="rotate(-60 50 50)"
        stroke="currentColor" strokeWidth={strokeWidth * 0.8}
      />
      {/* Losango central */}
      <path
        d="M50 26 L74 50 L50 74 L26 50 Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      {/* Estrela de quatro pontas */}
      <path d="M50 36 C52 46 54 48 64 50 C54 52 52 54 50 64 C48 54 46 52 36 50 C46 48 48 46 50 36 Z" fill="currentColor" />
    </svg>
  );
}

/** Lockup horizontal: símbolo + wordmark editorial */
export function LogoLockup({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <LogoSymbol className="h-9 w-9 text-gold" />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-editorial text-[1.35rem] tracking-tight text-ivory">minha matriz</span>
          <span className="t-eyebrow mt-1 text-[0.55rem] text-lavender">O universo em você</span>
        </span>
      )}
    </span>
  );
}
