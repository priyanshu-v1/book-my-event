import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { prisma } from '../../src/database/prisma.js';
import { assertTestEnvironment, resetDatabase, useTestDatabase } from './database.js';

// The probe table stands in for the models Phase 1 adds to the schema: it lets the reset be proved
// against a real table while the Prisma schema is still empty.
const PROBE_TABLE = 'harness_probe';

useTestDatabase();

/** Inserts two rows, so the reset has something to remove and an identity counter to rewind. */
async function insertProbeRows(): Promise<void> {
  await prisma.$executeRawUnsafe(
    `INSERT INTO ${PROBE_TABLE} (note) VALUES ('first'), ('second')`,
  );
}

describe('resetDatabase', () => {
  beforeAll(async () => {
    await prisma.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS ${PROBE_TABLE} (id serial PRIMARY KEY, note text)`,
    );
  });

  afterAll(async () => {
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS ${PROBE_TABLE}`);
  });

  it('empties every table it finds', async () => {
    await insertProbeRows();

    await resetDatabase();

    const rows = await prisma.$queryRawUnsafe<{ id: number }[]>(`SELECT id FROM ${PROBE_TABLE}`);

    expect(rows).toEqual([]);
  });

  it('restarts identity counters so the next row is the first again', async () => {
    await insertProbeRows();

    await resetDatabase();

    const inserted = await prisma.$queryRawUnsafe<{ id: number }[]>(
      `INSERT INTO ${PROBE_TABLE} (note) VALUES ('after the reset') RETURNING id`,
    );

    expect(inserted[0]?.id).toBe(1);
  });
});

describe('assertTestEnvironment', () => {
  it('accepts the test environment', () => {
    expect(() => assertTestEnvironment('test')).not.toThrow();
  });

  it('refuses to truncate a database outside the test environment', () => {
    expect(() => assertTestEnvironment('development')).toThrow(/NODE_ENV=test/);
    expect(() => assertTestEnvironment('production')).toThrow(/NODE_ENV=test/);
  });
});