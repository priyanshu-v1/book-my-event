import { PrismaPg } from '@prisma/adapter-pg';

import { getEnv } from '../config/env.js';
import { PrismaClient } from '../generated/prisma/client.js';

/**
 * The one Prisma client for this process.
 *
 * Prisma reads no environment of its own, so the connection string comes from the validated
 * environment: `TEST_DATABASE_URL` in tests, `DATABASE_URL` everywhere else. Building the client
 * opens no connection — the pg pool connects on the first query — so importing this module is cheap
 * and cannot fail just because the database is not running yet.
 */
export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: getEnv().databaseUrl }),
});
