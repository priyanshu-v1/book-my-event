import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { AuthProvider } from './context/AuthProvider';
import './index.css';

// The mount point is the only DOM lookup in the app; failing loudly here beats a blank page if
// `index.html` ever loses its root element.
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Missing #root element in index.html');
}

// One query client for the whole app, and the session above the router, because the guards and the
// header read it — the composition `src/test/renderWithProviders.tsx` renders a screen under too.
const queryClient = new QueryClient();

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
