import { describe, expect, it } from 'vitest';

import { seedSampleEvents } from '../../prisma/seed-events.js';
import { prisma } from '../../src/database/prisma.js';
import { useTestDatabase } from '../helpers/database.js';

useTestDatabase();

/**
 * The sample event set a seeded database starts with (`specs/01-data-model.md`, "Seeding").
 *
 * The set exists so the dashboard, the search filters and the event cards have realistic data to show
 * without an admin typing it in, so what a run promises is variety: every category appears, the
 * availability states the UI renders are all represented, the start dates are upcoming and spread
 * out, and the prices differ from one another. That a repeated run adds no second event is the
 * guarantee `seed-idempotency.test.ts` owns; what this suite pins is what one run publishes.
 */

const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;

/** The clock a run is given, so a case states the dates it expects instead of reading the suite's. */
const SEED_RUN = new Date('2026-12-13T10:00:00.000Z');

describe('seedSampleEvents', () => {
  it('publishes a set that spans every category and every availability state', async () => {
    const events = await seedSampleEvents(SEED_RUN);

    const categories = [...new Set(events.map((event) => event.category))].sort();

    expect(categories).toEqual([...CATEGORIES].sort());
    // Sold out, nearly full and open are the three states an event card renders.
    expect(events.some((event) => event.seatsAvailable === 0)).toBe(true);
    expect(
      events.some((event) => event.seatsAvailable > 0 && event.seatsAvailable < event.totalSeats),
    ).toBe(true);
    expect(events.some((event) => event.seatsAvailable === event.totalSeats)).toBe(true);
  });

  it('starts every sample event after the run that created it, on a date of its own', async () => {
    const events = await seedSampleEvents(SEED_RUN);

    expect(events.every((event) => event.startsAt.getTime() > SEED_RUN.getTime())).toBe(true);
    expect(new Set(events.map((event) => event.startsAt.getTime())).size).toBe(events.length);
  });

  it('prices every sample event as a two-decimal amount above zero, and not all alike', async () => {
    const prices = (await seedSampleEvents(SEED_RUN)).map((event) => event.ticketPrice.toFixed(2));

    expect(prices.every((price) => /^[1-9]\d*\.\d{2}$/.test(price))).toBe(true);
    expect(new Set(prices).size).toBeGreaterThan(1);
  });

  it('writes the whole set into the database', async () => {
    const events = await seedSampleEvents(SEED_RUN);

    const stored = await prisma.event.findMany({ select: { eventCode: true } });

    expect(await prisma.event.count()).toBe(events.length);
    expect(stored.map(({ eventCode }) => eventCode).sort()).toEqual(
      events.map(({ eventCode }) => eventCode).sort(),
    );
  });
});
