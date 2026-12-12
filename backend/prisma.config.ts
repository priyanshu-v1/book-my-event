import { defineConfig } from 'prisma/config';

import { getEnv } from './src/config/env.js';

/**
 * Prisma CLI configuration.
 *
 * Prisma 7 keeps the data source URL out of `schema.prisma`, so the CLI is a second consumer of the
 * validated environment: `getEnv()` puts every `prisma` command on the same database the API uses,
 * `NODE_ENV=test` included, and keeps `src/config/env.ts` the only place the environment is read.
 * `env('DATABASE_URL')` could not express that switch and would read a raw URL past
 * `TEST_DATABASE_URL`.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: getEnv().databaseUrl,
  },
});
