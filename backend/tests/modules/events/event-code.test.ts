import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { prisma } from '../../../src/database/prisma.js';
import { app } from '../../helpers/app.js';
import { tokenFor } from '../../helpers/auth.js';
import { useTestDatabase } from '../../helpers/database.js';
import { eventOf } from '../../helpers/events.js';
import { createEvent as seedEvent } from '../../helpers/factories.js';
import { failureOf } from '../../helpers/response.js';

useTestDatabase();

/**
 * The unique event code rule (`specs/03-events.md`, business rule 1).
 *
 * The rule is a subject of its own because it spans two endpoints and outlives the events it guards:
 * a code is unique across every event ever created — cancelled ones included — and it is compared
 * after normalisation, so neither casing nor padding can smuggle a second event past it. The suite
 * drives the real app over HTTP, and every refusal is asserted together with the row it must not
 * have written, because `specs/00` says a request that violates a rule changes no data.
 *
 * Rows are seeded through the factory rather than through `POST /api/events`, so a case about a
 * duplicate never depends on creation working.
 */

/** A creation that is valid in every field, before a case spoils one of them. */
const VALID = {
  eventCode: 'SUMMER-BEATS-2027',
  name: 'Summer Beats',
  venue: 'Sunshine Arena',
  category: 'CONCERT',
  startsAt: '2027-03-14T18:30:00.000Z',
  ticketPrice: 1250.75,
  totalSeats: 40,
};

/** An update that is valid in every field; `specs/03` keeps `totalSeats` out of `PUT`. */
const VALID_UPDATE = {
  eventCode: 'WINTER-JAZZ-2027',
  name: 'Winter Jazz',
  venue: 'Blue Note Hall',
  category: 'CONCERT',
  startsAt: '2027-06-20T19:00:00.000Z',
  ticketPrice: 900.5,
};

/** Calls `POST /api/events` as an admin. */
function createEvent(body: Record<string, unknown> = VALID) {
  return request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${tokenFor('ADMIN')}`)
    .send(body);
}

/** Calls `PUT /api/events/:id` as an admin. */
function updateEvent(id: string, body: Record<string, unknown> = VALID_UPDATE) {
  return request(app)
    .put(`/api/events/${id}`)
    .set('Authorization', `Bearer ${tokenFor('ADMIN')}`)
    .send(body);
}

/** The event as it was stored, so a case can assert what was written as well as what came back. */
function storedEvent(eventCode: string) {
  return prisma.event.findUniqueOrThrow({ where: { eventCode } });
}

/** How many events exist, which is how a case proves that a rejected request changed nothing. */
function eventCount() {
  return prisma.event.count();
}

describe('the unique event code', () => {
  describe('on create', () => {
    it('accepts a code no other event holds', async () => {
      await seedEvent({ eventCode: VALID_UPDATE.eventCode });

      const response = await createEvent();

      expect(response.status).toBe(201);
      expect(eventOf(response).eventCode).toBe(VALID.eventCode);
      expect(await eventCount()).toBe(2);
    });

    it('refuses a code another event already uses, and creates nothing', async () => {
      const existing = await seedEvent({ eventCode: VALID.eventCode });

      const response = await createEvent();

      expect(response.status).toBe(409);
      expect(failureOf(response).error.code).toBe('EVENT_CODE_TAKEN');
      expect(response.body).not.toHaveProperty('data');
      expect(await eventCount()).toBe(1);

      const stored = await storedEvent(VALID.eventCode);

      expect(stored.id).toBe(existing.id);
      expect(stored.createdAt).toEqual(existing.createdAt);
    });

    it('refuses a code that differs only in case or surrounding whitespace', async () => {
      await seedEvent({ eventCode: VALID.eventCode });

      for (const eventCode of ['summer-beats-2027', '  Summer-Beats-2027  ']) {
        const response = await createEvent({ ...VALID, eventCode });

        expect(response.status).toBe(409);
        expect(failureOf(response).error.code).toBe('EVENT_CODE_TAKEN');
      }

      expect(await eventCount()).toBe(1);
    });

    it('refuses the code of a cancelled event', async () => {
      await seedEvent({ eventCode: VALID.eventCode, status: 'CANCELLED' });

      const response = await createEvent();

      expect(response.status).toBe(409);
      expect(failureOf(response).error.code).toBe('EVENT_CODE_TAKEN');
      expect(await eventCount()).toBe(1);
    });
  });

  describe('on update', () => {
    it('accepts an event that keeps its own code', async () => {
      const event = await seedEvent({ eventCode: VALID.eventCode });

      const response = await updateEvent(event.id, {
        ...VALID_UPDATE,
        eventCode: VALID.eventCode,
      });

      expect(response.status).toBe(200);

      const updated = eventOf(response);

      expect(updated.id).toBe(event.id);
      expect(updated.eventCode).toBe(VALID.eventCode);
      expect(updated.name).toBe(VALID_UPDATE.name);
      expect(await eventCount()).toBe(1);
      expect((await storedEvent(VALID.eventCode)).name).toBe(VALID_UPDATE.name);
    });

    it('accepts its own code sent in another case or with padding', async () => {
      const event = await seedEvent({ eventCode: VALID.eventCode });

      const response = await updateEvent(event.id, {
        ...VALID_UPDATE,
        eventCode: '  summer-beats-2027  ',
      });

      expect(response.status).toBe(200);
      expect(eventOf(response).eventCode).toBe(VALID.eventCode);
      expect(await eventCount()).toBe(1);
      expect((await storedEvent(VALID.eventCode)).id).toBe(event.id);
    });

    it('refuses a code another event holds, and leaves the event unchanged', async () => {
      const target = await seedEvent({ eventCode: VALID.eventCode });

      await seedEvent({ eventCode: VALID_UPDATE.eventCode });

      const response = await updateEvent(target.id);

      expect(response.status).toBe(409);
      expect(failureOf(response).error.code).toBe('EVENT_CODE_TAKEN');
      expect(response.body).not.toHaveProperty('data');
      expect(await eventCount()).toBe(2);

      const stored = await storedEvent(VALID.eventCode);

      expect(stored.id).toBe(target.id);
      expect(stored.name).toBe(target.name);
      expect(stored.venue).toBe(target.venue);
      expect(stored.startsAt).toEqual(target.startsAt);
      expect(stored.ticketPrice.toFixed(2)).toBe(target.ticketPrice.toFixed(2));
      expect(stored.updatedAt).toEqual(target.updatedAt);
    });

    it('refuses a code another event holds in another case or with padding', async () => {
      const target = await seedEvent({ eventCode: VALID.eventCode });

      await seedEvent({ eventCode: VALID_UPDATE.eventCode });

      for (const eventCode of ['winter-jazz-2027', '  Winter-Jazz-2027 ']) {
        const response = await updateEvent(target.id, { ...VALID_UPDATE, eventCode });

        expect(response.status).toBe(409);
        expect(failureOf(response).error.code).toBe('EVENT_CODE_TAKEN');
      }

      expect(await eventCount()).toBe(2);
      expect((await storedEvent(VALID.eventCode)).updatedAt).toEqual(target.updatedAt);
    });

    it('refuses the code of a cancelled event', async () => {
      const target = await seedEvent({ eventCode: VALID.eventCode });

      await seedEvent({ eventCode: VALID_UPDATE.eventCode, status: 'CANCELLED' });

      const response = await updateEvent(target.id);

      expect(response.status).toBe(409);
      expect(failureOf(response).error.code).toBe('EVENT_CODE_TAKEN');
      expect(await eventCount()).toBe(2);
      expect((await storedEvent(VALID.eventCode)).updatedAt).toEqual(target.updatedAt);
    });
  });
});
