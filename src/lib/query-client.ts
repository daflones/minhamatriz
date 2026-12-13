import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        if (error instanceof Error && /401|403|UNAUTHENTICATED|FORBIDDEN/.test(error.message)) {
          return false;
        }
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
    },
  },
});

export const queryKeys = {
  session: ['session'] as const,
  profile: (userId: string) => ['profile', userId] as const,
  matrix: (id: string) => ['matrix', id] as const,
  matrices: (userId: string) => ['matrices', userId] as const,
  reading: (houseCode: string, arcanaId: number, locale: string) =>
    ['reading', houseCode, arcanaId, locale] as const,
  houseInterpretation: (houseCode: string, arcanaId: number) =>
    ['house-interpretation', houseCode, arcanaId] as const,
  karmicProgram: (code: string, scope: 'individual' | 'joint') =>
    ['karmic-program', scope, code] as const,
  coverage: ['editorial-coverage'] as const,
  journalEntries: (userId: string) => ['journal', userId] as const,
  oracleConversation: (id: string) => ['oracle-conversation', id] as const,
  entitlements: (userId: string) => ['entitlements', userId] as const,
} as const;
