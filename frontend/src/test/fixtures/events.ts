import type { Event } from '../../types/event';

/** A day, so a fixture's start date can sit plainly in the future. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** An instant `days` from now, read when a fixture is built rather than when this module loads. */
function upcomingInstant(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

/**
 * The event the suites read (`specs/06-frontend-app.md`, "Testing" and "Dashboard and search").
 *
 * One event, stated once, however many suites need one: the harness's list handlers answer with
 * `TEST_EVENT`, and a suite that wants an event of its own — or this event in another state —
 * builds one from here with the field it is about overridden. The card's suite used to keep a copy
 * of its own, which was this event written a second time; two suites holding two literals meant a
 * change to the contract had to reach both, and a list built from both held two siblings sharing
 * one id.
 *
 * The start date is read from the clock at the moment a fixture is built rather than written down,
 * because the API answers only events that have not started: a suite reading this event would
 * otherwise begin failing on a date rather than on a change to the app. Reading it per call is also
 * what makes the instant the caller's own — the card's suite freezes `Date` and gets a start date
 * measured from the instant it froze, while a suite reading the real clock gets one from now.
 */
export function eventFixture(overrides: Partial<Event> = {}): Event {
  return {
    id: '7c1d0f2a-5b4e-4d3c-8a19-2f6e7b8c9d01',
    eventCode: 'ROCK-NIGHT',
    name: 'Rock Night Live',
    venue: 'Nehru Centre, Mumbai',
    category: 'CONCERT',
    startsAt: upcomingInstant(30),
    ticketPrice: 1250.5,
    totalSeats: 200,
    seatsAvailable: 3,
    status: 'ACTIVE',
    cancelledAt: null,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
    ...overrides,
  };
}

/** The event the harness answers the event lists with, built from the one fixture above. */
export const TEST_EVENT: Event = eventFixture();
