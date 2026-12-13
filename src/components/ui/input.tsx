import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        'flex h-11 w-full rounded-lg border border-line-strong bg-obsidian-sunken px-4 py-2',
        't-body text-ivory placeholder:text-lavender/60',
        'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:border-gold',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'aria-[invalid=true]:border-destructive',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-28 w-full rounded-lg border border-line-strong bg-obsidian-sunken px-4 py-3',
        't-body text-ivory placeholder:text-lavender/60',
        'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:border-gold',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';

const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label ref={ref} className={cn('t-ui block text-ivory', className)} {...props} />
  ),
);
Label.displayName = 'Label';

/** Campo com label persistente + descrição + erro acessível */
export function Field({
  label,
  htmlFor,
  description,
  error,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const descId = `${htmlFor}-desc`;
  const errId = `${htmlFor}-error`;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="ml-1 text-gold" aria-hidden="true">*</span>}
      </Label>
      {description && (
        <p id={descId} className="t-caption text-lavender">{description}</p>
      )}
      {children}
      {error && (
        <p id={errId} role="alert" className="t-caption text-destructive-foreground">{error}</p>
      )}
    </div>
  );
}

export { Input, Textarea, Label };
