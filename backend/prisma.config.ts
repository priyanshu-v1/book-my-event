import { defineConfig } from 'prisma/config';

import { getEnv } from './src/config/env.js';

/**
 * Prisma CLI configuration.
 *
 * Prisma 7 no longer reads the data source URL from `schema.prisma`, so the CLI is the second
 * consumer of the validated environment: taking the URL from `getEnv()` means `NODE_ENV=test` moves
 * every `prisma` command to the test database exactly as it moves the API, and `src/config/env.ts`
 * stays the only place the environment is read. `env('DATABASE_URL')` is deliberately not used — it
 * cannot express the switch and would let a command read a raw URL past `TEST_DATABASE_URL`.
 *
 * Prisma loads this file for every command, so a misconfigured environment stops a migration with
 * the same single, complete error the API reports at boot.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: getEnv().databaseUrl,
  },
});
