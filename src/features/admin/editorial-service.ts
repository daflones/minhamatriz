import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { HouseCode } from '@domain/index';
import type { AdminRole } from './admin-service';

/**
 * Serviço editorial do CMS — opera com o JWT do usuário (RLS `is_editor()`).
 * Somente leitura de drafts para editores; publicação é ação explícita.
 */

export type EditorialStatus = 'draft' | 'review' | 'published' | 'archived';

/** PostgREST limita ~1000 linhas por request — pagina até esgotar. */
const PAGE_SIZE = 1000;

async function fetchAllPages<T>(
  fetchPage: (from: number, to: number) => Promise<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await fetchPage(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return out;
  }
}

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
      return fetchAllPages<HouseFicha>((from, to) =>
        supabase!
          .from('house_interpretations')
          .select('id, house_code, arcana_id, locale, status, revision, title, summary, body, published_at, updated_at')
          .order('house_code')
          .order('arcana_id')
          .order('revision', { ascending: false })
          .range(from, to) as unknown as Promise<{ data: HouseFicha[] | null; error: { message: string } | null }>,
      );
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
        // status nunca é escrito aqui — transição só via editorial_set_status (auditada)
        revision: ficha.revision ?? 1,
        title: ficha.title,
        summary: ficha.summary ?? null,
        body: ficha.body ?? {},
        updated_at: new Date().toISOString(),
      };
      if (ficha.id) {
        const { error } = await supabase.from('house_interpretations').update(payload).eq('id', ficha.id);
        if (error) throw new Error(error.message);
        return ficha.id;
      }
      const { data, error } = await supabase.from('house_interpretations')
        .insert({ ...payload, status: 'draft' }).select('id').single();
      if (error) throw new Error(error.message);
      return data.id as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cms'] }),
  });
}

/**
 * Transição auditada via RPC editorial_set_status (migration 0010):
 * draft/review — qualquer papel editorial; published/archived — revisor, admin, owner.
 */
export function useEditorialStatus(table: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: EditorialStatus; reason?: string }) => {
      if (!supabase) throw new Error('Backend não configurado.');
      const { error } = await supabase.rpc('editorial_set_status', {
        p_table: table, p_id: id, p_status: status, p_reason: reason ?? null,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cms'] });
      qc.invalidateQueries({ queryKey: ['content'] });
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useSetFichaStatus() {
  return useEditorialStatus('house_interpretations');
}

export function useKarmicContent() {
  return useQuery({
    queryKey: ['cms', 'karmic'],
    queryFn: async () => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('karmic_program_content')
        .select('id, code_string, scope, status, revision, title, body, published_at, created_at')
        .order('code_string')
        .order('revision', { ascending: false });
      if (error) throw new Error(error.message);
      return data as GenericRow[];
    },
  });
}

export function useSetKarmicStatus() {
  return useEditorialStatus('karmic_program_content');
}

/* ---------- Tabelas editoriais genéricas (energias, ciclos, práticas) ---------- */

export type GenericTable = 'arcana_representations' | 'arcana_profiles' | 'purpose_interpretations' | 'chakra_interpretations' | 'karmic_program_content' | 'cycle_interpretations' | 'practices' | 'energy_manifestations' | 'cycle_energies' | 'mesa_protocols' | 'relationship_cores';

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
  return useEditorialStatus(table);
}

/* ---------- Cobertura editorial (status por coleção) ---------- */

export interface CoverageRow {
  status: EditorialStatus;
  revision: number | null;
  canon_version: string | null;
  collection_year: number | null;
  [key: string]: unknown;
}

const COVERAGE_SPECS: Record<string, string> = {
  house_interpretations: 'house_code, arcana_id, status, revision, canon_version',
  arcana_profiles: 'energy_id, status, revision, canon_version',
  arcana_representations: 'arcana_id, representation, collection_year, status, canon_version',
  chakra_interpretations: 'chakra, dimension, arcana_id, status, revision, canon_version',
  purpose_interpretations: 'purpose_kind, arcana_id, status, revision, canon_version',
  cycle_energies: 'energy_id, status, revision, canon_version',
  mesa_protocols: 'chapter_index, status, revision, canon_version',
  cycle_interpretations: 'chapter_index, card_index, arcana_id, status, revision, canon_version',
  karmic_program_content: 'code_string, scope, status, revision, canon_version',
  relationship_cores: 'position, arcana_id, status, revision, canon_version',
  practices: 'kind, arcana_id, status, canon_version',
};

/** Baixa as linhas mínimas de todas as coleções editoriais para o quadro de cobertura. */
export function useEditorialCoverage() {
  return useQuery({
    queryKey: ['cms', 'coverage'],
    queryFn: async (): Promise<Record<string, CoverageRow[]>> => {
      if (!supabase) return {};
      const entries = await Promise.all(
        Object.entries(COVERAGE_SPECS).map(async ([table, cols]) => {
          try {
            const rows = await fetchAllPages<CoverageRow>((from, to) =>
              supabase!.from(table).select(cols).range(from, to) as unknown as Promise<{ data: CoverageRow[] | null; error: { message: string } | null }>,
            );
            return [table, rows] as const;
          } catch (e) {
            console.warn(`[coverage] ${table}: ${e instanceof Error ? e.message : e}`);
            return [table, []] as const;
          }
        }),
      );
      return Object.fromEntries(entries);
    },
    staleTime: 30_000,
  });
}

export function useSaveRow(table: GenericTable) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: Record<string, unknown> & { id?: string }) => {
      if (!supabase) throw new Error('Backend não configurado.');
      const { id, status: _status, published_at: _pa, ...payload } = row;
      // status/publicado: só via editorial_set_status (auditada)
      if (id) {
        const { error } = await supabase.from(table).update(payload).eq('id', id);
        if (error) throw new Error(error.message);
        return id;
      }
      const { data, error } = await supabase.from(table)
        .insert({ ...payload, status: 'draft' }).select('id').single();
      if (error) throw new Error(error.message);
      return data.id as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cms'] }),
  });
}
