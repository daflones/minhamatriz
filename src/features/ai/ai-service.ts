import { supabase } from '@/lib/supabase';
import { resolveProvider, type AiJobResult, type AiCitation, type AiJobRequest } from './providers';

/**
 * Serviço de jobs de IA — Oráculo (MVP com FakeProvider).
 * Fluxo real: valida consentimento → consulta base publicada → gera
 * → grava job + cota. Nunca usa dados sensíveis sem 'ai_reading'.
 */

async function checkConsent(userId: string, kind: string): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase
    .from('consents').select('granted').eq('user_id', userId).eq('kind', kind).maybeSingle();
  return data?.granted === true;
}

async function findSources(question: string): Promise<AiCitation[]> {
  if (!supabase) return [];
  const q = question.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '');
  const sources: AiCitation[] = [];
  // busca simples por título/ficha publicada — MVP sem vetorização
  const [{ data: fichas }, { data: karmic }] = await Promise.all([
    supabase.from('house_interpretations').select('house_code, arcana_id, title')
      .eq('status', 'published').eq('locale', 'pt-BR').limit(50),
    supabase.from('karmic_program_content').select('code_string, title')
      .eq('status', 'published').eq('locale', 'pt-BR').limit(50),
  ]);
  for (const f of fichas ?? []) {
    if (q.includes(f.house_code.toLowerCase()) || q.split(/\s+/).some((w) => w.length > 3 && f.title.toLowerCase().includes(w)))
      sources.push({ source: 'house_interpretations', ref: `${f.house_code}×${f.arcana_id}`, title: f.title });
  }
  for (const k of karmic ?? []) {
    if (q.includes(k.code_string) || q.split(/\s+/).some((w) => w.length > 3 && k.title.toLowerCase().includes(w)))
      sources.push({ source: 'karmic_program_content', ref: k.code_string, title: k.title });
  }
  return sources.slice(0, 6);
}

export async function askOracle(question: string): Promise<AiJobResult> {
  const provider = resolveProvider();

  if (supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const hasConsent = await checkConsent(user.id, 'ai_reading');
      if (!hasConsent) {
        return {
          text: 'Para usar o Oráculo com IA, ative o consentimento "Leituras com IA" em Perfil → Privacidade.',
          citations: [], tokensIn: 0, tokensOut: 0, provider: 'consent-gate', model: '-',
        };
      }
      // Fluxo server-side: enfileira e invoca ai-worker (OpenAI real com
      // grounding na base publicada + cota por plano)
      const { data: job, error } = await supabase.from('ai_jobs').insert({
        user_id: user.id, kind: 'oraculo' as AiJobRequest['kind'],
        status: 'queued', provider: 'openai',
        input: { question },
      }).select('id').single();
      if (error) throw new Error(error.message);

      const { error: fnErr } = await supabase.functions.invoke('ai-worker', {
        body: { jobId: job.id },
      });
      if (fnErr) {
        const { data: failed } = await supabase.from('ai_jobs').select('error').eq('id', job.id).single();
        throw new Error(failed?.error === 'QUOTA_EXCEEDED'
          ? 'Cota mensal de leituras com IA esgotada no seu plano.'
          : failed?.error ?? fnErr.message);
      }
      const { data: done } = await supabase
        .from('ai_jobs').select('output, citations, model, tokens_in, tokens_out, error')
        .eq('id', job.id).single();
      return {
        text: (done?.output as { text?: string })?.text ?? '',
        citations: (done?.citations as AiCitation[]) ?? [],
        tokensIn: done?.tokens_in ?? 0,
        tokensOut: done?.tokens_out ?? 0,
        provider: 'openai',
        model: done?.model ?? '',
      };
    }
  }

  // Sem login: FakeProvider local + fontes públicas
  const sources = await findSources(question);
  return provider.generate({ kind: 'oraculo', context: {}, question }, sources);
}

export type ReadingKind = 'minha_essencia' | 'minha_jornada' | 'nossa_essencia' | 'nossa_jornada';

export interface ReadingInput {
  connection_id?: string;
  shared_context?: string;
  interview?: { q: string; a: string }[];
}

/** Leituras geradas (Essência/Jornada, pessoais ou de vínculo) — mesma fila e regras do Oráculo. */
export async function generateReading(kind: ReadingKind, input: ReadingInput = {}): Promise<AiJobResult> {
  if (!supabase) throw new Error('Backend não configurado.');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { text: 'Entre na sua conta para gerar a leitura personalizada.', citations: [], tokensIn: 0, tokensOut: 0, provider: 'auth-gate', model: '-' };
  }
  const hasConsent = await checkConsent(user.id, 'ai_reading');
  if (!hasConsent) {
    return { text: 'Ative "Leituras com IA" em Perfil → Privacidade para gerar sua leitura.', citations: [], tokensIn: 0, tokensOut: 0, provider: 'consent-gate', model: '-' };
  }
  const { data: job, error } = await supabase.from('ai_jobs').insert({
    user_id: user.id, kind, status: 'queued', provider: 'openai', input,
  }).select('id').single();
  if (error) throw new Error(error.message);
  const { error: fnErr } = await supabase.functions.invoke('ai-worker', { body: { jobId: job.id } });
  if (fnErr) {
    const { data: failed } = await supabase.from('ai_jobs').select('error').eq('id', job.id).single();
    throw new Error(
      failed?.error === 'QUOTA_EXCEEDED' ? 'Cota mensal esgotada — veja os planos.'
      : failed?.error === 'NO_MATRIX' ? 'Calcule e salve sua matriz primeiro.'
      : failed?.error === 'NO_CONNECTION' ? 'Conexão não encontrada — salve o vínculo primeiro.'
      : failed?.error ?? fnErr.message,
    );
  }
  const { data: done } = await supabase
    .from('ai_jobs').select('output, citations, model, tokens_in, tokens_out')
    .eq('id', job.id).single();
  return {
    text: (done?.output as { text?: string })?.text ?? '',
    citations: (done?.citations as AiCitation[]) ?? [],
    tokensIn: done?.tokens_in ?? 0,
    tokensOut: done?.tokens_out ?? 0,
    provider: 'openai',
    model: done?.model ?? '',
  };
}
