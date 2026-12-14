import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { HouseCode } from '@domain/index';
import type { AdminRole } from './admin-service';

/**
 * Serviço editorial do CMS — opera com o JWT do usuário (RLS `is_editor()`).
 * Somente leitura de drafts para editores; publicação é ação explícita.
 */

export type EditorialStatus = 'draft' | 'review' | 'published' | 'archived';

export interface HouseFicha {
  id: string;
  house_code: HouseCode;
  arcana_id: number;
  locale: string;
  status: EditorialStatus;
  revision: number;
  title: string;
  summary: string | null;
  body: { sections?: { heading: string; text: string }[]; body_markdown?: string };
  published_at: string | null;
  updated_at: string;
}

export function useMyRole() {
  return useQuery({
    queryKey: ['cms', 'my-role'],
    queryFn: async (): Promise<AdminRole | null> => {
      if (!supabase) return null;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      return (data?.role as AdminRole) ?? 'user';
    },
  });
}

export function useHouseFichas() {
  return useQuery({
    queryKey: ['cms', 'house-fichas'],
    queryFn: async (): Promise<HouseFicha[]> => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('house_interpretations')
        .select('id, house_code, arcana_id, locale, status, revision, title, summary, body, published_at, updated_at')
        .order('house_code')
        .order('arcana_id')
        .order('revision', { ascending: false });
      if (error) throw new Error(error.message);
      return data as HouseFicha[];
    },
  });
}

export function useSaveFicha() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ficha: Partial<HouseFicha> & { house_code: HouseCode; arcana_id: number; title: string }) => {
      if (!supabase) throw new Error('Backend não configurado.');
      const payload = {
        house_code: ficha.house_code,
        arcana_id: ficha.arcana_id,
        locale: ficha.locale ?? 'pt-BR',
        status: ficha.status ?? 'draft',
        revision: ficha.revision ?? 1,
        title: ficha.title,
        summary: ficha.summary ?? null,
        body: ficha.body ?? {},
        updated_at: new Date().toISOString(),
        ...(ficha.status === 'published' ? { published_at: new Date().toISOString() } : {}),
      };
      if (ficha.id) {
        const { error } = await supabase.from('house_interpretations').update(payload).eq('id', ficha.id);
        if (error) throw new Error(error.message);
        return ficha.id;
      }
      const { data, error } = await supabase.from('house_interpretations').insert(payload).select('id').single();
      if (error) throw new Error(error.message);
      return data.id as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cms'] }),
  });
}

export function useSetFichaStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: EditorialStatus }) => {
      if (!supabase) throw new Error('Backend não configurado.');
      const { error } = await supabase
        .from('house_interpretations')
        .update({
          status,
          published_at: status === 'published' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cms'] });
      qc.invalidateQueries({ queryKey: ['content'] });
    },
  });
}

export function useKarmicContent() {
  return useQuery({
    queryKey: ['cms', 'karmic'],
    queryFn: async () => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('karmic_program_content')
        .select('id, code_string, scope, status, title, created_at')
        .order('code_string');
      if (error) throw new Error(error.message);
      return data as { id: string; code_string: string; scope: string; status: EditorialStatus; title: string; created_at: string }[];
    },
  });
}

export function useSetKarmicStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: EditorialStatus }) => {
      if (!supabase) throw new Error('Backend não configurado.');
      const { error } = await supabase
        .from('karmic_program_content')
        .update({ status, published_at: status === 'published' ? new Date().toISOString() : null })
        .eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cms'] }),
  });
}

/* ---------- Tabelas editoriais genéricas (energias, ciclos, práticas) ---------- */

export type GenericTable = 'arcana_representations' | 'cycle_interpretations' | 'practices' | 'energy_manifestations';

export interface GenericRow {
  id: string;
  status: EditorialStatus;
  title: string;
  body: Record<string, unknown>;
  published_at: string | null;
  created_at: string;
  [key: string]: unknown;
}

export function useEditorialRows(table: GenericTable) {
  return useQuery({
    queryKey: ['cms', table],
    queryFn: async (): Promise<GenericRow[]> => {
      if (!supabase) return [];
      const { data, error } = await supabase.from(table).select('*').order('created_at');
      if (error) throw new Error(error.message);
      return data as GenericRow[];
    },
  });
}

export function useSetRowStatus(table: GenericTable) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: EditorialStatus }) => {
      if (!supabase) throw new Error('Backend não configurado.');
      const { error } = await supabase.from(table)
        .update({ status, published_at: status === 'published' ? new Date().toISOString() : null })
        .eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cms'] }),
  });
}

export function useSaveRow(table: GenericTable) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: Record<string, unknown> & { id?: string }) => {
      if (!supabase) throw new Error('Backend não configurado.');
      const { id, ...payload } = row;
      if (id) {
        const { error } = await supabase.from(table).update(payload).eq('id', id);
        if (error) throw new Error(error.message);
        return id;
      }
      const { data, error } = await supabase.from(table).insert(payload).select('id').single();
      if (error) throw new Error(error.message);
      return data.id as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cms'] }),
  });
}
