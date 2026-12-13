/**
 * Contratos e adapters de provedores de IA — Minha Matriz.
 * Regras do mestre: IA nunca calcula matriz, nunca inventa conteúdo editorial,
 * responde apenas com citações à base publicada. Provider fake só em dev/test.
 */

export interface AiCitation {
  source: 'house_interpretations' | 'karmic_program_content' | 'cycle_interpretations' | 'arcana_representations' | 'practices';
  ref: string; // ex.: "E×10", "15-20-5"
  title: string;
}

export interface AiJobRequest {
  kind: 'minha_essencia' | 'minha_jornada' | 'nossa_essencia' | 'nossa_jornada' | 'oraculo';
  /** Somente IDs/dados de domínio — nunca texto sensível sem consentimento 'ai_reading' */
  context: Record<string, unknown>;
  question?: string;
  locale?: string;
}

export interface AiJobResult {
  text: string;
  citations: AiCitation[];
  tokensIn: number;
  tokensOut: number;
  provider: string;
  model: string;
}

export interface LlmProvider {
  id: string;
  generate(request: AiJobRequest, sources: AiCitation[]): Promise<AiJobResult>;
}

/**
 * FakeProvider — SOMENTE dev/test (IMPLEMENTACAO §IA).
 * Sintetiza resposta determinística citando as fontes recebidas.
 * Não gera interpretação própria: devolve as fontes encontradas.
 */
export class FakeProvider implements LlmProvider {
  id = 'fake-dev';

  async generate(_request: AiJobRequest, sources: AiCitation[]): Promise<AiJobResult> {
    const text = sources.length === 0
      ? 'Não encontrei fichas publicadas para responder com segurança. ' +
        'Quando a biblioteca editorial estiver publicada, responderei citando as fichas utilizadas.'
      : 'Com base nas fichas publicadas da biblioteca editorial:\n\n' +
        sources.map((s, i) => `${i + 1}. **${s.title}** (${s.ref})`).join('\n') +
        '\n\nAs interpretações completas estão nas fichas citadas — a leitura tradicional ' +
        'nunca é substituída por texto gerado.';
    return {
      text,
      citations: sources,
      tokensIn: 0,
      tokensOut: 0,
      provider: this.id,
      model: 'fake-deterministic-v1',
    };
  }
}

/** Adapter factory — providers reais entram aqui via config de admin. */
export function resolveProvider(): LlmProvider {
  // Apenas fake em desenvolvimento. Providers pagos exigem
  // configuração administrativa + chave em segredo de servidor.
  return new FakeProvider();
}
