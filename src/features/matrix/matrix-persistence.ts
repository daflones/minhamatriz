import { supabase } from '@/lib/supabase';
import type { NatalMatrixResult } from '@domain/index';

/**
 *    versioned snapshot (  
 *  — snapshot  methodology_version).
 *  :    UX.
 */
/** Perfil declarado na calculadora — nome completo + gênero (não altera cálculos). */
export async function persistProfileInfo(fullName: string, gender: string): Promise<void> {
  if (!supabase) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from('profiles').update({ display_name: fullName, gender }).eq('id', user.id);
}

export async function persistMatrix(birthDateIso: string, result: NatalMatrixResult): Promise<void> {
  if (!supabase) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  // Uma matriz por conta: recalcular substitui a primária existente
  // (mesma linha), nunca acumula matrizes no banco.
  const { data: primary } = await supabase
    .from('matrices')
    .select('id')
    .eq('user_id', user.id)
    .eq('is_primary', true)
    .order('created_at', { ascending: false })
    .limit(1);
  if (primary && primary.length > 0) {
    await supabase
      .from('matrices')
      .update({
        birth_date: birthDateIso,
        methodology_version: result.methodologyVersion,
        snapshot: result,
        is_primary: true,
      })
      .eq('id', primary[0]!.id);
    return;
  }
  await supabase
    .from('matrices')
    .update({ is_primary: false })
    .eq('user_id', user.id)
    .eq('is_primary', true);
  await supabase.from('matrices').insert({
    user_id: user.id,
    birth_date: birthDateIso,
    methodology_version: result.methodologyVersion,
    snapshot: result,
    is_primary: true,
  });
}

export async function persistConnection(
  name: string, otherBirthIso: string, relationType: string, jointSnapshot: unknown,
): Promise<string | null> {
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase.from('connections').insert({
    user_id: user.id,
    display_name: name,
    other_birth_date: otherBirthIso,
    relation_type: relationType,
    joint_snapshot: jointSnapshot,
  }).select('id').single();
  if (error) return null;
  return data.id as string;
}

export async function persistJournalEntry(body: string): Promise<void> {
  if (!supabase) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from('journal_entries').insert({ user_id: user.id, body });
}
