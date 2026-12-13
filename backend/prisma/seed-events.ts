import { prisma } from '../src/database/prisma.js';
import type { Event, Prisma } from '../src/generated/prisma/client.js';

/**
 * Publishes the sample events a seeded database starts with.
 *
 * The set exists so the dashboard, the search filters and the event cards have realistic data to show
 * without an admin typing it in: all four categories appear, the start dates and the prices are
 * spread out, and the availability states the UI renders — open, nearly full and sold out — are all
 * represented. The events are deliberately varied in exactly those four ways and nothing else.
 *
 * An event code that is already in the database is left exactly as it stands: a row is written only
 * when its code is free, because the code is the unique business key (`specs/03-events.md` business
 * rule 1) and a cancelled event keeps its own. Running the seed again therefore adds no second event
 * and overwrites nothing that has happened since the first run.
 *
 * Start dates are read relative to the moment the run that creates a row happens, so a database
 * seeded long after this was written still starts with upcoming events; a fixed date would eventually
 * seed a past event, which `specs/03-events.md` business rule 2 never lists.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

interface SampleEvent {
  readonly eventCode: string;
  readonly name: string;
  readonly venue: string;
  readonly category: 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
  /** Days from the moment the run that creates the row happens until the event starts. */
  readonly startsInDays: number;
  readonly ticketPrice: string;
  readonly totalSeats: number;
  readonly seatsAvailable: number;
}

/** Six events over the four categories, with open, nearly-full and sold-out availability. */
const SAMPLE_EVENTS: readonly SampleEvent[] = [
  {
    eventCode: 'SUNBURN-ARENA-TOUR',
    name: 'Sunburn Arena Tour',
    venue: 'MMRDA Grounds, Mumbai',
    category: 'CONCERT',
    startsInDays: 21,
    ticketPrice: '1999.00',
    totalSeats: 2000,
    seatsAvailable: 2000,
  },
  {
    eventCode: 'ACOUSTIC-EVENINGS',
    name: 'Acoustic Evenings',
    venue: 'Chowdiah Memorial Hall, Bengaluru',
    category: 'CONCERT',
    startsInDays: 45,
    ticketPrice: '1250.50',
    totalSeats: 120,
    seatsAvailable: 12,
  },
  {
    eventCode: 'TECHSPRINT-2027',
    name: 'TechSprint 2027',
    venue: 'Hyderabad International Convention Centre',
    category: 'CONFERENCE',
    startsInDays: 60,
    ticketPrice: '4500.00',
    totalSeats: 800,
    seatsAvailable: 800,
  },
  {
    eventCode: 'CITY-DERBY-FINAL',
    name: 'City Derby Final',
    venue: 'Eden Gardens, Kolkata',
    category: 'SPORTS',
    startsInDays: 14,
    ticketPrice: '899.00',
    totalSeats: 1500,
    seatsAvailable: 0,
  },
  {
    eventCode: 'MIDSUMMER-NIGHTS-DREAM',
    name: "A Midsummer Night's Dream",
    venue: 'Prithvi Theatre, Mumbai',
    category: 'THEATRE',
    startsInDays: 35,
    ticketPrice: '650.00',
    totalSeats: 180,
    seatsAvailable: 4,
  },
  {
    eventCode: 'COMEDY-STORE-LIVE',
    name: 'The Comedy Store Live',
    venue: 'Phoenix Marketcity, Pune',
    category: 'THEATRE',
    startsInDays: 90,
    ticketPrice: '750.00',
    totalSeats: 250,
    seatsAvailable: 250,
  },
];

/** The instant a sample event starts, read forward from the moment the run that creates it happens. */
function startsAtFrom(startsInDays: number, now: Date): Date {
  return new Date(now.getTime() + startsInDays * DAY_MS);
}

/**
 * Writes the sample events a seeded database should have, one row for each code that is still free.
 *
 * The whole set is written in one transaction, so a database either has every sample event it was
 * missing or none of them. `now` is injected for the same reason `seedAdmin` takes its environment:
 * a test can state the dates it expects instead of the clock's.
 */
export function seedSampleEvents(now: Date = new Date()): Promise<Event[]> {
  return prisma.$transaction(async (tx) => {
    const events: Event[] = [];

    for (const sample of SAMPLE_EVENTS) {
      events.push(await sampleEventRow(tx, sample, now));
    }

    return events;
  });
}

/**
 * The row `sample` already has, or the one this run writes for it because its code is free.
 *
 * The read comes first so a re-run never touches a row: what has happened to a sample event since it
 * was seeded — the seats a booking took, its cancellation, a price an admin changed — survives, and
 * the run answers with the row as it stands rather than as it would have been written.
 */
async function sampleEventRow(
  tx: Prisma.TransactionClient,
  sample: SampleEvent,
  now: Date,
): Promise<Event> {
  const existing = await tx.event.findUnique({ where: { eventCode: sample.eventCode } });

  if (existing) {
    return existing;
  }

  return tx.event.create({
    data: {
      eventCode: sample.eventCode,
      name: sample.name,
      venue: sample.venue,
      category: sample.category,
      startsAt: startsAtFrom(sample.startsInDays, now),
      ticketPrice: sample.ticketPrice,
      totalSeats: sample.totalSeats,
      seatsAvailable: sample.seatsAvailable,
    },
  });
}
