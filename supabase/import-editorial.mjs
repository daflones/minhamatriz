#!/usr/bin/env node
/**
 * Importador editorial — Minha Matriz
 *
 * Importa fichas posicionais e programas kármicos para o Supabase.
 * - dry-run por padrão: valida e reporta sem escrever
 * - idempotente: dedup por (house_code, arcana_id, locale, revision)
 *   e (code_string, scope, locale, revision) — upsert com status 'draft'
 *   (nunca publica automaticamente)
 *
 * Uso:
 *   node supabase/import-editorial.mjs --file conteudo.json [--apply]
 *
 * Formato do arquivo de entrada (JSON):
 * {
 *   "house_interpretations": [{ "house_code": "E", "arcana_id": 10,
 *     "title": "...", "summary": "...", "body": { "sections": [...] } }],
 *   "karmic_programs": [{ "code_string": "15-20-5", "scope": "individual",
 *     "title": "...", "body": {...} }]
 * }
 *
 * Requer env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (somente com --apply).
 */
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const fileArg = args[args.indexOf('--file') + 1];
const apply = args.includes('--apply');
if (!fileArg) {
  console.error('Uso: node supabase/import-editorial.mjs --file conteudo.json [--apply]');
  process.exit(2);
}

const data = JSON.parse(readFileSync(fileArg, 'utf-8'));
const errors = [];
const rows = { house_interpretations: [], karmic_program_content: [] };

const HOUSE_CODES = new Set([
  'A','B','C','D','E','F','G','H','I','AP','J','K','L','M','N','O','P','Q','R','S','T','U',
  'V','W','X','Y','Z','SEX','C1','C2','AMOR','DINHEIRO',
]);

for (const [i, r] of (data.house_interpretations ?? []).entries()) {
  const ctx = `house_interpretations[${i}]`;
  if (!HOUSE_CODES.has(r.house_code)) errors.push(`${ctx}: house_code inválido "${r.house_code}"`);
  if (!Number.isInteger(r.arcana_id) || r.arcana_id < 1 || r.arcana_id > 22)
    errors.push(`${ctx}: arcana_id fora de 1–22`);
  if (!r.title?.trim()) errors.push(`${ctx}: title obrigatório`);
  if (errors.length === 0 || HOUSE_CODES.has(r.house_code))
    rows.house_interpretations.push({
      house_code: r.house_code, arcana_id: r.arcana_id,
      locale: r.locale ?? 'pt-BR', status: 'draft',
      revision: r.revision ?? 1,
      title: r.title, summary: r.summary ?? null,
      body: r.body ?? {},
    });
}

for (const [i, r] of (data.karmic_programs ?? []).entries()) {
  const ctx = `karmic_programs[${i}]`;
  if (!/^\d{1,2}-\d{1,2}-\d{1,2}$/.test(r.code_string ?? ''))
    errors.push(`${ctx}: code_string deve ser J-S-D`);
  if (!['individual', 'joint'].includes(r.scope))
    errors.push(`${ctx}: scope deve ser individual|joint`);
  if (!r.title?.trim()) errors.push(`${ctx}: title obrigatório`);
  rows.karmic_program_content.push({
    code_string: r.code_string, scope: r.scope,
    locale: r.locale ?? 'pt-BR', status: 'draft',
    revision: r.revision ?? 1, title: r.title, body: r.body ?? {},
  });
}

// dedup idempotente por chave natural
const seen = new Set();
const dedup = (list, key) => list.filter((r) => {
  const k = key(r);
  if (seen.has(k)) return false;
  seen.add(k);
  return true;
});
rows.house_interpretations = dedup(rows.house_interpretations,
  (r) => `${r.house_code}|${r.arcana_id}|${r.locale}|${r.revision}`);
rows.karmic_program_content = dedup(rows.karmic_program_content,
  (r) => `${r.code_string}|${r.scope}|${r.locale}|${r.revision}`);

console.log(`[dry-run${apply ? ' → APPLY' : ''}] ${fileArg}`);
console.log(`  house_interpretations: ${rows.house_interpretations.length} linha(s)`);
console.log(`  karmic_program_content: ${rows.karmic_program_content.length} linha(s)`);
if (errors.length) {
  console.error(`\n${errors.length} erro(s) de validação:`);
  for (const e of errors.slice(0, 50)) console.error(`  - ${e}`);
  process.exit(1);
}
if (!apply) {
  console.log('\nValidação OK. Reexecute com --apply para gravar (status=draft).');
  process.exit(0);
}

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios com --apply.');
  process.exit(2);
}
const { createClient } = await import('@supabase/supabase-js');
const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
for (const [table, list] of Object.entries(rows)) {
  if (!list.length) continue;
  const conflict = table === 'house_interpretations'
    ? 'house_code,arcana_id,locale,revision'
    : 'code_string,scope,locale,revision';
  const { error } = await sb.from(table).upsert(list, { onConflict: conflict });
  if (error) { console.error(`${table}: ${error.message}`); process.exit(1); }
  console.log(`  ${table}: ${list.length} upsert(s) aplicados`);
}
console.log('Importação concluída (drafts). Publicação exige revisão editorial.');
