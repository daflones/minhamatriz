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
          { heading: 'Em positivo', text: '[TESTE] Conteúdo de verificação.' },
          { heading: 'Em negativo', text: '[TESTE] Conteúdo de verificação.' },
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
