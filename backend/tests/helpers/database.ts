import { afterAll, beforeEach } from 'vitest';

import { getEnv, type NodeEnv } from '../../src/config/env.js';
import { prisma } from '../../src/database/prisma.js';

/** Prisma records applied migrations here; truncating it would make the next deploy re-apply them. */
const MIGRATIONS_TABLE = '_prisma_migrations';

interface TableRow {
  readonly tablename: string;
}

/**
 * Refuses to truncate anything outside the test environment.
 *
 * The suite is meant to run with `NODE_ENV=test`, which is what points it at `TEST_DATABASE_URL`.
 * This guard is the last line of defence: a suite started without it stops with an explanation
 * instead of wiping development data.
 */
export function assertTestEnvironment(nodeEnv: NodeEnv): void {
  if (nodeEnv !== 'test') {
    throw new Error(
      `Refusing to truncate the ${nodeEnv} database: run the suite with NODE_ENV=test`,
    );
  }
}

/** Quotes an identifier read from the catalogue, so a table name cannot break the statement. */
function quoteIdentifier(name: string): string {
  return `"${name.replaceAll('"', '""')}"`;
}

/**
 * Empties every table in the test database and restarts its identity counters.
 *
 * The schema survives, so each test starts from a clean slate without migrating again. Prisma's
 * migration history is left alone, and nothing happens while the schema has no tables yet.
 */
export async function resetDatabase(): Promise<void> {
  assertTestEnvironment(getEnv().nodeEnv);

  const tables = await prisma.$queryRaw<TableRow[]>`
    SELECT tablename::text AS tablename
    FROM pg_tables
    WHERE schemaname = 'public' AND tablename::text <> ${MIGRATIONS_TABLE}
    ORDER BY tablename
  `;

  if (tables.length === 0) {
    return;
  }

  const targets = tables
    .map(({ tablename }) => `"public".${quoteIdentifier(tablename)}`)
    .join(', ');

  // The table names come from `pg_tables` and are quoted, so the statement needs no parameters.
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${targets} RESTART IDENTITY CASCADE`);
}

/**
 * Opts a suite into the shared test database: it is emptied before every test, and the client is
 * disconnected at the end of the file. Call it at the top level of a test file that touches data;
 * a pure unit test stays free of the database.
 */
export function useTestDatabase(): void {
  beforeEach(() => resetDatabase());
  afterAll(() => prisma.$disconnect());
}