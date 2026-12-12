import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/**
 * Frontend build and test configuration.
 *
 * One file serves both jobs: the React and Tailwind plugins transform components and styles for
 * `vite build` and for the suite, so both run the pipeline the browser gets. The suite is the
 * co-located `*.test.ts` and `*.test.tsx` files under `src`, and it runs in jsdom, where
 * `src/test/setup.ts` starts the mock server and registers the jest-dom matchers. Coverage reports
 * the hand-written sources only: `src/main.tsx` is the mount point `index.html` loads and
 * `src/test/**` is the harness itself, so neither belongs in the percentage.
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      reportsDirectory: 'coverage',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/test/**', 'src/**/*.d.ts'],
    },
  },
});
