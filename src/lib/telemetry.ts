/**
 * Telemetria mínima de desenvolvimento. Não envia dados pessoais,
 * datas de nascimento ou conteúdo íntimo a analytics (PROJETO-MESTRE §13/§20).
 * Em produção, integrar com o provedor aprovado mediante consentimento.
 */

type EventName =
  | 'matrix.calculated'
  | 'matrix.saved'
  | 'house.opened'
  | 'auth.signup'
  | 'auth.login'
  | 'report.requested'
  | 'practice.completed'
  | 'error.boundary';

export function trackEvent(name: EventName, properties?: Record<string, string | number | boolean>) {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.debug(`[telemetry] ${name}`, properties ?? {});
  }
}

export function reportError(error: unknown, context?: string) {
  // eslint-disable-next-line no-console
  console.error(`[error${context ? `:${context}` : ''}]`, error);
}
