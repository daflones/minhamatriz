import * as React from 'react';
import { Input, Label } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/**
 * Campo de data de nascimento: aceita digitação DD/MM/AAAA ou seletor nativo,
 * valida calendário civil. Não exige navegar décadas em calendário.
 */

export function isoToDisplay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

export function displayToIso(display: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(display.trim());
  if (!m) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function maskDate(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function DateField({
  id,
  label = 'Data de nascimento',
  value,
  onChange,
  error,
  required,
  className,
}: {
  id: string;
  label?: string;
  value: string; // ISO ou ''
  onChange: (iso: string) => void;
  error?: string;
  required?: boolean;
  className?: string;
}) {
  const [display, setDisplay] = React.useState(() => isoToDisplay(value));
  const [touched, setTouched] = React.useState(false);

  React.useEffect(() => {
    if (!touched) setDisplay(isoToDisplay(value));
  }, [value, touched]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const masked = maskDate(e.target.value);
    setDisplay(masked);
    setTouched(true);
    const iso = displayToIso(masked);
    if (iso) onChange(iso);
    else if (masked === '') onChange('');
  };

  const errId = `${id}-error`;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="ml-1 text-gold" aria-hidden="true">*</span>}
      </Label>
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="bday"
        placeholder="DD/MM/AAAA"
        value={display}
        onChange={handleChange}
        onBlur={() => setTouched(true)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        className="max-w-52"
      />
      {error && (
        <p id={errId} role="alert" className="t-caption text-destructive-foreground">{error}</p>
      )}
    </div>
  );
}
