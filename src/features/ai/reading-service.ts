import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/auth-context';

/** Leitura premium persistida (Minha Essência / Minha Jornada) — motor em etapas. */

export type ReadingStatus = 'queued' | 'planning' | 'generating' | 'auditing' | 'published' | 'failed';
export type ReadingKind = 'minha_essencia' | 'minha_jornada';

export interface Reading {
  id: string;
  kind: ReadingKind;
  status: ReadingStatus;
  chapters_done: number;
  chapters_total: number;
  error: string | null;
  model: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChapterConnection {
  title: string;
  type: 'complementarity' | 'polarity' | 'pattern' | 'axis' | string;
  positions: { house_code: string; arcana_id: number }[];
  interpretation: string;
}

export interface ChapterContent {
  book?: string;
  introduction?: string;
  sections?: { heading: string; content_markdown: string; position_refs?: string[] }[];
  energy_connections?: ChapterConnection[];
  light_manifestations?: string[];
  shadow_manifestations?: string[];
  daily_life_examples?: string[];
  integration_paths?: string[];
  reflection_questions?: string[];
  suggested_practice_ids?: string[];
  closing?: string;
}

export interface ReadingChapter {
  id: string;
  chapter_number: number;
  chapter_key: string;
  title: string | null;
  subtitle: string | null;
  content: ChapterContent;
  status: 'queued' | 'generated' | 'audited' | 'failed' | 'pending_source';
}

export function useMyReading(kind: ReadingKind) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['reading', kind, user?.id],
    enabled: !!supabase && !!user,
    queryFn: async (): Promise<Reading | null> => {
      const { data, error } = await supabase!
        .from('readings').select('id, kind, status, chapters_done, chapters_total, error, model, created_at, updated_at')
        .eq('kind', kind).maybeSingle();
      if (error) throw new Error(error.message);
      return data as Reading | null;
    },
    refetchInterval: (q) => {
      const st = (q.state.data as Reading | null)?.status;
      return st && !['published', 'failed'].includes(st) ? 4000 : false;
    },
  });
}

export function useReadingChapters(readingId: string | undefined, published: boolean) {
  return useQuery({
    queryKey: ['reading-chapters', readingId],
    enabled: !!supabase && !!readingId && published,
    queryFn: async (): Promise<ReadingChapter[]> => {
      const { data, error } = await supabase!
        .from('reading_chapters')
        .select('id, chapter_number, chapter_key, title, subtitle, content, status')
        .eq('reading_id', readingId!).order('chapter_number');
      if (error) throw new Error(error.message);
      return (data ?? []) as ReadingChapter[];
    },
  });
}

async function invokeEngine(readingId: string, retry = false) {
  const { error } = await supabase!.functions.invoke('ai-worker', { body: { readingId, retry } });
  if (error) throw new Error(error.message);
}

/** Cria (se não existir) e dispara a geração da leitura; retoma se falhou. */
export function useStartReading(kind: ReadingKind) {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Record<string, unknown> = {}) => {
      if (!supabase || !user) throw new Error('Entre na sua conta.');
      const existing = await supabase
        .from('readings').select('id, status').eq('kind', kind).maybeSingle();
      if (existing.data) {
        if (existing.data.status === 'failed') await invokeEngine(existing.data.id, true);
        else if (!['published'].includes(existing.data.status)) await invokeEngine(existing.data.id);
        return existing.data.id as string;
      }
      const { data, error } = await supabase
        .from('readings').insert({ user_id: user.id, kind, input }).select('id').single();
      if (error) throw new Error(error.message);
      await invokeEngine(data.id);
      return data.id as string;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['reading', kind] }),
  });
}

/** Retomada silenciosa ao abrir a página com leitura em andamento (rede de segurança do self-chain). */
export function useResumeReading(reading: Reading | null | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!reading) return;
      await invokeEngine(reading.id, reading.status === 'failed');
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reading', reading?.kind] }),
  });
}

/** Histórico do Oráculo — as consultas já vivem em ai_jobs (a "guia" do usuário). */
export interface OracleEntry {
  id: string;
  question: string;
  answer: string;
  citations: { ref: string; title: string }[];
  created_at: string;
}

export function useOracleHistory() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['oracle-history', user?.id],
    enabled: !!supabase && !!user,
    queryFn: async (): Promise<OracleEntry[]> => {
      const { data, error } = await supabase!
        .from('ai_jobs')
        .select('id, input, output, citations, created_at')
        .eq('kind', 'oraculo').eq('status', 'succeeded')
        .order('created_at', { ascending: false }).limit(30);
      if (error) throw new Error(error.message);
      return (data ?? []).map((j) => ({
        id: j.id,
        question: String((j.input as { question?: string })?.question ?? ''),
        answer: String((j.output as { text?: string })?.text ?? ''),
        citations: (j.citations as { ref: string; title: string }[]) ?? [],
        created_at: j.created_at,
      })).filter((e) => e.question && e.answer);
    },
  });
}
