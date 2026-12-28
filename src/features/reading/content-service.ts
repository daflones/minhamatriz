import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { queryKeys } from '@/lib/query-client';
import type { HouseCode } from '@domain/index';

/**
 * Serviço de conteúdo editorial. Busca fichas publicadas por
 * (house_code, arcana_id, locale) na versão metodológica vigente.
 * Ausência de ficha = estado CONTENT_NOT_READY honesto — nunca inventa texto.
 */

export interface HouseReading {
  title: string;
  summary: string;
  bodyMarkdown: string;
  sections: { heading: string; text: string }[];
  revision: number;
  testFixture?: boolean;
}

/** Remove o preâmbulo meta-instrucional "**Como ler.** …" que abre seções
 *  de mitologia/cosmovisão/natureza — instrução editorial, não conteúdo. */
function stripComoLer(text: string): string {
  const blocks = text.split(/\n{2,}/);
  if (blocks.length && /^\s*\*{0,2}\s*Como ler\b/i.test(blocks[0])) blocks.shift();
  return blocks.join('\n\n').trim();
}

/**
 * Fixture técnica mínima para verificar renderização em ambiente local.
 * Rotulada TESTE — não é conteúdo editorial (IMPLEMENTACAO §5).
 */
const DEV_FIXTURES: HouseReading[] = import.meta.env.DEV
  ? [
      {
        title: '[TESTE] Ficha de referência de renderização',
        summary: 'Resumo técnico para verificação de layout.',
        bodyMarkdown: 'Texto técnico para validação do leitor. Não é interpretação editorial.',
        sections: [
          { heading: 'Significado central', text: '[TESTE] Conteúdo de verificação.' },
          { heading: 'Expressão luminosa', text: '[TESTE] Conteúdo de verificação.' },
          { heading: 'Expressão em sombra', text: '[TESTE] Conteúdo de verificação.' },
          { heading: 'Aprendizado e transmutação', text: '[TESTE] Conteúdo de verificação.' },
          { heading: 'Perguntas de reflexão', text: '[TESTE] Conteúdo de verificação.' },
        ],
        revision: 0,
        testFixture: true,
      },
    ]
  : [];

async function fetchHouseInterpretation(houseCode: HouseCode, arcanaId: number): Promise<HouseReading | null> {
  if (!supabase) {
    // Sem backend configurado: retorna a fixture técnica somente se existir
    // registro explicitamente marcado para esta chave (aqui: E+10 apenas p/ demo local).
    if (houseCode === 'E' && arcanaId === 10) return DEV_FIXTURES[0] ?? null;
    return null;
  }
  const { data, error } = await supabase
    .from('house_interpretations')
    .select('title, summary, body, revision')
    .eq('house_code', houseCode)
    .eq('arcana_id', arcanaId)
    .eq('locale', 'pt-BR')
    .eq('status', 'published')
    .order('revision', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const body = z
    .object({
      body_markdown: z.string().default(''),
      sections: z.array(z.object({ heading: z.string(), text: z.string() })).default([]),
    })
    .parse(data.body);
  return {
    title: data.title,
    summary: data.summary ?? '',
    bodyMarkdown: body.body_markdown,
    sections: body.sections,
    revision: data.revision,
  };
}

export function useHouseInterpretation(houseCode: HouseCode, arcanaId: number) {
  return useQuery({
    queryKey: queryKeys.houseInterpretation(houseCode, arcanaId),
    queryFn: () => fetchHouseInterpretation(houseCode, arcanaId),
    staleTime: 60_000,
  });
}

/* ---------- Representações arquetípicas ---------- */

export interface ArcanaRepresentation {
  title: string;
  bodyText: string;
  imagePath: string | null;
}

export function useArcanaRepresentation(arcanaId: number, representation: string) {
  return useQuery({
    queryKey: ['content', 'arcana-rep', arcanaId, representation],
    queryFn: async (): Promise<ArcanaRepresentation | null> => {
      if (!supabase) return null;
      const { data, error } = await supabase
        .from('arcana_representations')
        .select('title, body, image_path')
        .eq('arcana_id', arcanaId)
        .eq('representation', representation)
        .eq('locale', 'pt-BR')
        .eq('status', 'published')
        .order('collection_year', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const body = data.body as { text?: string; sections?: { heading: string; text: string }[] };
      return {
        title: data.title,
        bodyText: stripComoLer(body.text ?? (body.sections ?? []).map((s) => `**${s.heading}**\n${s.text}`).join('\n\n')),
        imagePath: data.image_path ?? null,
      };
    },
    staleTime: 60_000,
  });
}

/* ---------- Interpretações de propósito ---------- */

export type PurposeKind = 'pessoal' | 'social' | 'universal';

export interface PurposeReading {
  title: string;
  sections: { heading: string; text: string }[];
}

export function usePurposeInterpretation(kind: PurposeKind, arcanaId: number) {
  return useQuery({
    queryKey: ['content', 'purpose', kind, arcanaId],
    queryFn: async (): Promise<PurposeReading | null> => {
      if (!supabase) return null;
      const { data, error } = await supabase
        .from('purpose_interpretations')
        .select('title, body')
        .eq('purpose_kind', kind)
        .eq('arcana_id', arcanaId)
        .eq('locale', 'pt-BR')
        .eq('status', 'published')
        .order('revision', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const body = data.body as { sections?: { heading: string; text: string }[] };
      return { title: data.title, sections: body.sections ?? [] };
    },
    staleTime: 60_000,
  });
}

/* ---------- Interpretações de chakra ---------- */

export type ChakraKey = 'coronario' | 'frontal' | 'laringeo' | 'cardiaco' | 'plexo' | 'sacral' | 'raiz';
export type ChakraDimension = 'psiquico' | 'energetico' | 'emocional';

export interface ChakraReading {
  title: string;
  sections: { heading: string; text: string }[];
}

export function useChakraInterpretation(chakra: ChakraKey, dimension: ChakraDimension, arcanaId: number) {
  return useQuery({
    queryKey: ['content', 'chakra', chakra, dimension, arcanaId],
    queryFn: async (): Promise<ChakraReading | null> => {
      if (!supabase) return null;
      const { data, error } = await supabase
        .from('chakra_interpretations')
        .select('title, body')
        .eq('chakra', chakra)
        .eq('dimension', dimension)
        .eq('arcana_id', arcanaId)
        .eq('locale', 'pt-BR')
        .eq('status', 'published')
        .order('revision', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const body = data.body as { sections?: { heading: string; text: string }[] };
      return { title: data.title, sections: body.sections ?? [] };
    },
    staleTime: 60_000,
  });
}

/* ---------- Perfil universal da energia (fundamentos) ---------- */

export interface ArcanaProfile {
  title: string;
  sections: { heading: string; text: string }[];
}

export function useArcanaProfile(arcanaId: number) {
  return useQuery({
    queryKey: ['content', 'arcana-profile', arcanaId],
    queryFn: async (): Promise<ArcanaProfile | null> => {
      if (!supabase) return null;
      const { data, error } = await supabase
        .from('arcana_profiles')
        .select('title, body')
        .eq('energy_id', arcanaId)
        .eq('locale', 'pt-BR')
        .eq('status', 'published')
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const body = data.body as { sections?: { heading: string; text: string }[] };
      return { title: data.title, sections: (body.sections ?? []).map((s) => ({ ...s, text: stripComoLer(s.text) })) };
    },
    staleTime: 60_000,
  });
}

/* ---------- Manifestações artísticas das 22 energias ---------- */

export interface EnergyManifestation {
  manifestation: 'feminina' | 'masculina';
  title: string | null;
  caption: string | null;
  imagePath: string | null;
}

export function useEnergyManifestations(energyId: number) {
  return useQuery({
    queryKey: ['content', 'energy-manifestations', energyId],
    queryFn: async (): Promise<EnergyManifestation[]> => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('energy_manifestations')
        .select('manifestation, title, caption, image_path')
        .eq('energy_id', energyId)
        .eq('status', 'published');
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        manifestation: r.manifestation,
        title: r.title ?? null,
        caption: r.caption ?? null,
        imagePath: r.image_path ?? null,
      }));
    },
    staleTime: 60_000,
  });
}

/** URL assinada (1h) para mídia do bucket editorial — assets privados, sessão autenticada. */
export function useEditorialMediaUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ['content', 'media-url', path],
    enabled: Boolean(path && supabase),
    queryFn: async (): Promise<string | null> => {
      if (!supabase || !path) return null;
      const { data, error } = await supabase.storage.from('editorial').createSignedUrl(path, 3600);
      if (error) return null;
      return data.signedUrl;
    },
    staleTime: 55 * 60_000,
  });
}

/* ---------- Práticas do Templo Interior ---------- */

export interface PublishedPractice {
  id: string;
  kind: string;
  arcanaId: number | null;
  title: string;
  bodyText: string;
  mediaPath: string | null;
}

export function usePublishedPractices() {
  return useQuery({
    queryKey: ['content', 'practices'],
    queryFn: async (): Promise<PublishedPractice[]> => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('practices')
        .select('id, kind, arcana_id, title, body, media_path')
        .eq('locale', 'pt-BR')
        .eq('status', 'published')
        .order('created_at');
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => {
        const body = p.body as { text?: string; steps?: string[] };
        return {
          id: p.id, kind: p.kind, arcanaId: p.arcana_id ?? null, title: p.title,
          bodyText: body.text ?? (body.steps ?? []).join('\n'),
          mediaPath: p.media_path ?? null,
        };
      });
    },
    staleTime: 60_000,
  });
}

/* ---------- Fichas dos ciclos (16 capítulos × 5 energias) ---------- */

export interface CycleReading {
  title: string;
  bodyText: string;
}

export function useCycleInterpretations(arcanaIds: readonly number[]) {
  const key = arcanaIds.filter((a) => a > 0).sort((a, b) => a - b).join(',');
  return useQuery({
    queryKey: ['content', 'cycle-interp', key],
    enabled: key.length > 0,
    queryFn: async (): Promise<Map<string, CycleReading>> => {
      const map = new Map<string, CycleReading>();
      if (!supabase || !key) return map;
      const { data, error } = await supabase
        .from('cycle_interpretations')
        .select('chapter_index, card_index, arcana_id, title, body')
        .eq('locale', 'pt-BR')
        .eq('status', 'published')
        .in('arcana_id', [...arcanaIds].filter((a) => a > 0));
      if (error) throw new Error(error.message);
      for (const r of data ?? []) {
        const body = r.body as { text?: string };
        map.set(`${r.chapter_index}:${r.card_index}:${r.arcana_id}`, {
          title: r.title, bodyText: body.text ?? '',
        });
      }
      return map;
    },
    staleTime: 60_000,
  });
}

/* ---------- Energias do ciclo (Roda da Vida) e protocolos de mesa ---------- */

export interface CycleEnergyReading {
  title: string;
  sections: { heading: string; text: string }[];
}

/** Textos das energias na roda — 1 linha por energia (energy_id = arcana). */
export function useCycleEnergies(energyIds: readonly number[]) {
  const key = [...new Set(energyIds.filter((a) => a > 0))].sort((a, b) => a - b).join(',');
  return useQuery({
    queryKey: ['content', 'cycle-energies', key],
    enabled: key.length > 0,
    queryFn: async (): Promise<Map<number, CycleEnergyReading>> => {
      const map = new Map<number, CycleEnergyReading>();
      if (!supabase || !key) return map;
      const { data, error } = await supabase
        .from('cycle_energies')
        .select('energy_id, title, body')
        .eq('locale', 'pt-BR')
        .eq('status', 'published')
        .in('energy_id', key.split(',').map(Number));
      if (error) throw new Error(error.message);
      for (const r of data ?? []) {
        const body = r.body as { sections?: { heading: string; text: string }[] };
        map.set(r.energy_id, { title: r.title ?? '', sections: body.sections ?? [] });
      }
      return map;
    },
    staleTime: 60_000,
  });
}

/* ---------- Núcleos relacionais (Nossa Conexão) ---------- */

export interface RelationshipCoreReading {
  title: string;
  summary: string;
  positionName: string;
  sections: { heading: string; text: string }[];
  /** contexts: chave curta por tipo de vínculo → frase de contexto. */
  contexts: Record<string, string>;
  revision: number;
}

export function useRelationshipCore(position: string, arcanaId: number) {
  return useQuery({
    queryKey: ['content', 'relationship-core', position, arcanaId],
    enabled: arcanaId > 0,
    queryFn: async (): Promise<RelationshipCoreReading | null> => {
      if (!supabase) return null;
      const { data, error } = await supabase
        .from('relationship_cores')
        .select('title, summary, body, revision')
        .eq('position', position)
        .eq('arcana_id', arcanaId)
        .eq('locale', 'pt-BR')
        .eq('status', 'published')
        .order('revision', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const body = data.body as {
        position_name?: string;
        contexts?: Record<string, string>;
        sections?: { heading: string; text: string }[];
      };
      return {
        title: data.title ?? '',
        summary: data.summary ?? '',
        positionName: body.position_name ?? '',
        sections: body.sections ?? [],
        contexts: body.contexts ?? {},
        revision: data.revision,
      };
    },
    staleTime: 60_000,
  });
}

export interface KarmicProgramReading {
  title: string;
  sections: { heading: string; text: string }[];
  revision: number;
}

/** Programa kármico publicado — scope 'individual' (Memórias da Alma) ou 'joint' (conexões). */
export function useKarmicProgram(codeString: string, scope: 'individual' | 'joint') {
  return useQuery({
    queryKey: ['content', 'karmic-program', scope, codeString],
    enabled: !!codeString,
    queryFn: async (): Promise<KarmicProgramReading | null> => {
      if (!supabase || !codeString) return null;
      const { data, error } = await supabase
        .from('karmic_program_content')
        .select('title, body, revision')
        .eq('code_string', codeString)
        .eq('scope', scope)
        .eq('locale', 'pt-BR')
        .eq('status', 'published')
        .order('revision', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      const body = data.body as { sections?: { heading: string; text: string }[] };
      return {
        title: data.title ?? '',
        sections: body.sections ?? [],
        revision: data.revision,
      };
    },
    staleTime: 60_000,
  });
}
