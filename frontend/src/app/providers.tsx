'use client';

import QueryProvider from '@/api/QueryProvider';
import { ToastProvider } from '@/lib/toast';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <QueryProvider>
        <ToastProvider>
          {children}
        </ToastProvider>
      </QueryProvider>
    </ErrorBoundary>
  );
}
