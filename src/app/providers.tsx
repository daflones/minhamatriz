import { QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/primitives';
import { Toaster } from 'sonner';
import { queryClient } from '@/lib/query-client';
import { AuthProvider } from '@/features/auth/auth-context';
import { MatrixProvider } from '@/features/matrix/matrix-context';
import { CustomCursor } from '@/components/effects/effects';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>
        <AuthProvider>
          <MatrixProvider>
            <CustomCursor />
            {children}
            <Toaster
            theme="dark"
            position="bottom-center"
            toastOptions={{
              style: {
                background: '#221B2E',
                border: '1px solid #49354F',
                color: '#F2EBDD',
              },
            }}
            />
          </MatrixProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
