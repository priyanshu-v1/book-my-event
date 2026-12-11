import { afterAll, describe, expect, it } from 'vitest';

import { prisma } from '../../src/database/prisma.js';

interface CurrentDatabaseRow {
  readonly database: string;
}

/**
 * The Prisma client is the only piece of infrastructure that decides which database the API talks
 * to, so this test proves the choice the NODE_ENV switch made is the one actually in effect: a suite
 * run must never reach development data.
 */
describe('prisma client', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('connects to the test database selected by NODE_ENV', async () => {
    const [row] = await prisma.$queryRaw<CurrentDatabaseRow[]>`SELECT current_database() AS database`;

    expect(row?.database).toBe('book_my_event_test');
  });
});
