// ai-worker — Edge Function (Deno, sem dependências externas)
// Processa jobs da fila ai_jobs via PostgREST + service key.
// Regras: IA nunca calcula matriz; somente fontes status='published';
// consentimento 'ai_reading' obrigatório.

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const headers = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
};

async function rest(path: string, init?: RequestInit) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1${path}`, { ...init, headers });
  if (!r.ok) throw new Error(`rest ${r.status}: ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method', { status: 405 });
  let jobId = '';
  try {
    jobId = (await req.json()).jobId;
    const jobs = await rest(`/ai_jobs?id=eq.${jobId}&select=id,user_id,kind,status,input`);
    const job = jobs?.[0];
    if (!job) return Response.json({ error: 'job not found' }, { status: 404 });

    const consents = await rest(
      `/consents?user_id=eq.${job.user_id}&kind=eq.ai_reading&select=granted`,
    );
    if (consents?.[0]?.granted !== true) {
      await rest(`/ai_jobs?id=eq.${jobId}`, {
        method: 'PATCH', body: JSON.stringify({ status: 'failed', error: 'CONSENT_REQUIRED' }),
      });
      return Response.json({ error: 'CONSENT_REQUIRED' }, { status: 403 });
    }

    const q = String(job.input?.question ?? '').toLowerCase();
    const words = q.replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter((w) => w.length > 3);
    const karmic = await rest(
      `/karmic_program_content?status=eq.published&locale=eq.pt-BR&select=code_string,title&limit=50`,
    );
    const sources = (karmic ?? [])
      .filter((k: { code_string: string; title: string }) =>
        q.includes(k.code_string) || words.some((w) => k.title.toLowerCase().includes(w)))
      .slice(0, 6)
      .map((k: { code_string: string; title: string }) => ({
        source: 'karmic_program_content', ref: k.code_string, title: k.title,
      }));

    const text = sources.length === 0
      ? 'Não encontrei fichas publicadas para responder com segurança.'
      : 'Fontes encontradas: ' + sources.map((s: { title: string; ref: string }) => `${s.title} (${s.ref})`).join('; ');

    await rest(`/ai_jobs?id=eq.${jobId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'succeeded',
        output: { text },
        citations: sources,
        model: 'fake-deterministic-v1',
        finished_at: new Date().toISOString(),
      }),
    });
    return Response.json({ ok: true, citations: sources.length });
  } catch (e) {
    try {
      if (jobId) await rest(`/ai_jobs?id=eq.${jobId}`, {
        method: 'PATCH', body: JSON.stringify({ status: 'failed', error: String(e) }),
      });
    } catch { /* noop */ }
    return Response.json({ error: String(e) }, { status: 500 });
  }
});
