import { defineConfig } from 'vitest/config';

/**
 * Backend test configuration.
 *
 * The suite runs against a real PostgreSQL database — the one `NODE_ENV=test` selects — so test
 * files must not run in parallel: one file's truncation would wipe another file's fixtures
 * mid-test. Coverage reports the hand-written API sources only; the generated Prisma client is
 * build output and the listen-only `src/server.ts` is never loaded by a test.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      reportsDirectory: 'coverage',
      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', 'src/server.ts'],
    },
  },
});