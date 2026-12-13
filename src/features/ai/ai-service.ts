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
  const sources = await findSources(question);

  let jobId: string | null = null;
  let userId: string | null = null;
  if (supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id ?? null;
    if (userId) {
      const hasConsent = await checkConsent(userId, 'ai_reading');
      if (!hasConsent) {
        return {
          text: 'Para usar o Oráculo com IA, ative o consentimento "Leituras com IA" em Perfil → Privacidade.',
          citations: [], tokensIn: 0, tokensOut: 0, provider: 'consent-gate', model: '-',
        };
      }
      const { data: job } = await supabase.from('ai_jobs').insert({
        user_id: userId, kind: 'oraculo' as AiJobRequest['kind'],
        status: 'running', provider: provider.id,
        input: { question },
      }).select('id').single();
      jobId = job?.id ?? null;
    }
  }

  const result = await provider.generate({ kind: 'oraculo', context: {}, question }, sources);

  if (jobId && supabase) {
    await supabase.from('ai_jobs').update({
      status: 'succeeded', output: { text: result.text },
      citations: result.citations,
      tokens_in: result.tokensIn, tokens_out: result.tokensOut,
      model: result.model, finished_at: new Date().toISOString(),
    }).eq('id', jobId);
    // cota mensal
    const month = new Date().toISOString().slice(0, 7) + '-01';
    const { data: usage } = await supabase.from('ai_usage_monthly')
      .select('requests').eq('user_id', userId!).eq('month', month).maybeSingle();
    await supabase.from('ai_usage_monthly').upsert({
      user_id: userId!, month,
      requests: (usage?.requests ?? 0) + 1,
      tokens_in: result.tokensIn, tokens_out: result.tokensOut,
    });
  }

  return result;
}
