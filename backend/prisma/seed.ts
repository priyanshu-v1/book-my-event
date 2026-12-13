import { getEnv } from '../src/config/env.js';
import { prisma } from '../src/database/prisma.js';
import { seedAdmin } from './seed-admin.js';
import { seedSampleEvents } from './seed-events.js';
import { databaseLabelOf, seedTargetOf } from './seed-target.js';
import { seedUser } from './seed-user.js';

/**
 * Entry point for `prisma db seed` (`prisma.config.ts`).
 *
 * The work lives in the `seed-*` modules beside it — `seed-admin.ts` and `seed-user.ts` so a test can
 * drive either account with its own environment, `seed-events.ts` so the sample data can be read on
 * its own — while this file decides which database the run is about, hands over the process
 * environment, reports what it wrote and closes the connection, which is what lets the command finish
 * instead of waiting on an open pool.
 *
 * The target is resolved before the first writer is called, so a run that may not write — a
 * production run without its confirmation, or one whose target disagrees with its environment — stops
 * with an explanation and touches no row. A refusal and a failure both exit non-zero and both still
 * disconnect, because an operator reads this script's exit status as well as its output.
 */
try {
  const target = seedTargetOf(process.argv.slice(2));

  console.log(`Target: ${target} (${databaseLabelOf(getEnv().databaseUrl)})`);

  const admin = await seedAdmin();
  const user = await seedUser();
  const events = await seedSampleEvents();

  console.log(`Admin ready: ${admin.email}`);
  console.log(`User ready: ${user.email}`);
  console.log(`Sample events ready: ${events.length}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
