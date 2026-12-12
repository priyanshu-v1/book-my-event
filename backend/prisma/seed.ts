import { prisma } from '../src/database/prisma.js';
import { seedAdmin } from './seed-admin.js';

/**
 * Entry point for `prisma db seed` (`prisma.config.ts`).
 *
 * The work lives in `seed-admin.ts` so a test can drive it with its own environment; this file only
 * hands over the process environment and closes the connection, which is what lets the command
 * finish instead of waiting on an open pool.
 */
const admin = await seedAdmin();

console.log(`Admin ready: ${admin.email}`);

await prisma.$disconnect();
