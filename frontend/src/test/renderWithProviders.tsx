import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';

import { AuthProvider } from '../context/AuthProvider';

/**
 * Renders a screen under the providers the whole application is mounted under.
 *
 * The session is a context and the cached data belongs to a query client, so a screen that reads
 * either has to be rendered inside both — the same composition `main.tsx` uses. A suite that asserts
 * on the cache passes its own client, so it can look at what a write left in it.
 */
export function renderWithProviders(
  ui: ReactElement,
  queryClient: QueryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
): RenderResult {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{ui}</AuthProvider>
    </QueryClientProvider>,
  );
}
