import { prisma } from '../src/database/prisma.js';
import { seedAdmin } from './seed-admin.js';
import { seedSampleEvents } from './seed-events.js';
import { seedUser } from './seed-user.js';

/**
 * Entry point for `prisma db seed` (`prisma.config.ts`).
 *
 * The work lives in the `seed-*` modules beside it — `seed-admin.ts` and `seed-user.ts` so a test can
 * drive either account with its own environment, `seed-events.ts` so the sample data can be read on
 * its own — while this file only hands over the process environment, reports what it wrote and
 * closes the connection, which is what lets the command finish instead of waiting on an open pool.
 */
const admin = await seedAdmin();
const user = await seedUser();
const events = await seedSampleEvents();

console.log(`Admin ready: ${admin.email}`);
console.log(`User ready: ${user.email}`);
console.log(`Sample events ready: ${events.length}`);

await prisma.$disconnect();
