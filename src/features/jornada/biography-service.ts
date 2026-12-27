import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/auth-context';
import { QUESTIONNAIRE_VERSION } from './questionnaire';

/** Contexto biográfico da Minha Jornada — respostas originais persistidas. */

export interface BioAnswer {
  id: string;
  question_id: string;
  question_version: string;
  section_key: string | null;
  question: string;
  answer: string | null;
  status: 'answered' | 'skipped';
  source: 'bank' | 'adaptive' | 'free';
  use_in_ai: boolean;
}

export interface BioEvent {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  approx_when: string | null;
  use_in_ai: boolean;
  confirmed: boolean;
}

export interface BioMeta {
  completed_at: string | null;
  authorized_at: string | null;
}

export function useBiography() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['biography', user?.id],
    enabled: !!supabase && !!user,
    queryFn: async () => {
      const [answers, events, meta] = await Promise.all([
        supabase!.from('biography_answers')
          .select('id, question_id, question_version, section_key, question, answer, status, source, use_in_ai')
          .eq('question_version', QUESTIONNAIRE_VERSION),
        supabase!.from('biography_events')
          .select('id, title, description, category, approx_when, use_in_ai, confirmed')
          .order('created_at', { ascending: true }),
        supabase!.from('biography_meta').select('completed_at, authorized_at').maybeSingle(),
      ]);
      return {
        answers: (answers.data ?? []) as BioAnswer[],
        events: (events.data ?? []) as BioEvent[],
        meta: (meta.data ?? { completed_at: null, authorized_at: null }) as BioMeta,
      };
    },
    staleTime: 15_000,
  });
}

export function useSaveAnswer() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: {
      question_id: string; question: string; section_key?: string | null;
      source?: 'bank' | 'adaptive' | 'free'; answer?: string | null; skip?: boolean;
    }) => {
      if (!supabase || !user) return;
      const status = a.skip || !a.answer?.trim() ? 'skipped' : 'answered';
      await supabase.from('biography_answers').upsert({
        user_id: user.id,
        question_id: a.question_id,
        question_version: QUESTIONNAIRE_VERSION,
        section_key: a.section_key ?? null,
        question: a.question,
        answer: a.answer?.trim() || null,
        status,
        source: a.source ?? 'bank',
        use_in_ai: true,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,question_id,question_version' });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['biography', user?.id] }),
  });
}

export function useSaveEvents() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (events: Omit<BioEvent, 'id'>[]) => {
      if (!supabase || !user || !events.length) return;
      await supabase.from('biography_events').insert(
        events.map((e) => ({ ...e, user_id: user.id })),
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['biography', user?.id] }),
  });
}

export function useDeleteEvent() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!supabase) return;
      await supabase.from('biography_events').delete().eq('id', id);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['biography', user?.id] }),
  });
}

export function useUpdateEvent() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (e: Partial<BioEvent> & { id: string }) => {
      if (!supabase) return;
      const { id, ...rest } = e;
      await supabase.from('biography_events').update({ ...rest, updated_at: new Date().toISOString() }).eq('id', id);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['biography', user?.id] }),
  });
}

/** Assistente do contexto: perguntas adaptativas + eventos sugeridos (Gemini). */
export interface BioAssistResult {
  followup_questions: { id: string; text: string; why: string }[];
  suggested_events: { title: string; description: string; category: string; approx_when: string }[];
}

export function useBiographyAssist() {
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (): Promise<BioAssistResult> => {
      if (!supabase || !user) throw new Error('Entre na sua conta.');
      const { data, error } = await supabase.functions.invoke('ai-worker', {
        body: { action: 'biography_assist' },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      return data as BioAssistResult;
    },
  });
}

/** Marca o questionário como concluído e registra a autorização de uso pela IA. */
export function useCompleteBiography() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!supabase || !user) return;
      const now = new Date().toISOString();
      await Promise.all([
        supabase.from('biography_meta').upsert({
          user_id: user.id,
          questionnaire_version: QUESTIONNAIRE_VERSION,
          completed_at: now,
          authorized_at: now,
          updated_at: now,
        }, { onConflict: 'user_id' }),
        supabase.from('consents').upsert({
          user_id: user.id, kind: 'biography_for_ai', granted: true,
          granted_at: now, revoked_at: null, updated_at: now,
        }, { onConflict: 'user_id,kind' }),
      ]);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['biography', user?.id] }),
  });
}
