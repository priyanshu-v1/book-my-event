import { prisma } from '../src/database/prisma.js';

/**
 * Publishes the sample events a seeded database starts with.
 *
 * The set exists so the dashboard, the search filters and the event cards have realistic data to show
 * without an admin typing it in: all four categories appear, the start dates and the prices are
 * spread out, and the availability states the UI renders — open, nearly full and sold out — are all
 * represented. The events are deliberately varied in exactly those four ways and nothing else.
 *
 * Idempotency here is only "does not fail or duplicate on a second run": the write is an upsert keyed
 * by `eventCode` (`specs/03-events.md` business rule 1, the unique business key), so seeding twice
 * leaves six events rather than twelve. The formal idempotency guarantee and its tests belong to the
 * seed task that owns them.
 *
 * Start dates are read relative to the moment the seed runs, so the sample events stay upcoming
 * however long after seeding the application is used; a fixed date would eventually seed a past
 * event, which `specs/03-events.md` business rule 2 never lists.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

interface SampleEvent {
  readonly eventCode: string;
  readonly name: string;
  readonly venue: string;
  readonly category: 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
  /** Days from the moment the seed runs until the event starts. */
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

/** The instant a sample event starts, read forward from the moment the seed runs. */
function startsAtFrom(startsInDays: number, now: Date): Date {
  return new Date(now.getTime() + startsInDays * DAY_MS);
}

/**
 * Writes the sample events, each keyed by its event code so a row already seeded is refreshed rather
 * than inserted again. The whole set is written in one transaction, so a database either has all six
 * sample events or none of them. `now` is injected for the same reason `seedAdmin` takes its
 * environment: a test can state the dates it expects instead of the clock's.
 */
export function seedSampleEvents(now: Date = new Date()) {
  return prisma.$transaction(
    SAMPLE_EVENTS.map((sample) =>
      prisma.event.upsert({
        where: { eventCode: sample.eventCode },
        create: {
          eventCode: sample.eventCode,
          name: sample.name,
          venue: sample.venue,
          category: sample.category,
          startsAt: startsAtFrom(sample.startsInDays, now),
          ticketPrice: sample.ticketPrice,
          totalSeats: sample.totalSeats,
          seatsAvailable: sample.seatsAvailable,
        },
        update: {
          name: sample.name,
          venue: sample.venue,
          category: sample.category,
          startsAt: startsAtFrom(sample.startsInDays, now),
          ticketPrice: sample.ticketPrice,
          totalSeats: sample.totalSeats,
          seatsAvailable: sample.seatsAvailable,
          status: 'ACTIVE',
        },
      }),
    ),
  );
}
