import { QueryClient } from '@tanstack/react-query';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { APP_LOCALE } from '../lib/locale';
import { formatMoney } from '../lib/money';
import { storeSession } from '../lib/sessionStorage';
import { bookingEventOf, bookingFixture } from '../test/fixtures/bookings';
import { eventFixture } from '../test/fixtures/events';
import { TEST_SESSION } from '../test/mocks/handlers';
import { bookingAnswer, bookingsAnswer, cancelUrl, myBookingsUrl } from '../test/mocks/bookings';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import type { Booking } from '../types/booking';
import { BookingsPage } from './BookingsPage';

/**
 * My Bookings (`specs/06-frontend-app.md`, "My Bookings" and "Feedback and states").
 *
 * The page lists the caller's own bookings — `GET /api/bookings/me`, the read that answers about
 * nobody but the owner of the token that asked — in the order the API returns them, which is most
 * recently booked first: that order is part of the contract, so a case answers the list oldest-first
 * and reads the entries as they are rendered, because a page that sorted them itself would show the
 * opposite. Every entry states the booking's own record beside the event it is for, a cancelled
 * booking stays in the list as cancelled rather than disappearing, and having booked nothing is an
 * empty state that points back at the dashboard rather than a blank page.
 *
 * The cancel action is the page's second subject, and it is offered only while cancelling is still
 * possible: the booking is still confirmed and its event has not started, read at the boundary the
 * API refuses at, so at the instant an event begins its bookings can no longer be cancelled
 * (`specs/05`, business rule 5). It asks for confirmation before it acts, so nothing is written until
 * the visitor confirms it, and confirming writes the one request that cancels that booking. Once it
 * has, the entry shows the status the API answered with, and the event lists the client was holding
 * are refreshed — because the seats a cancellation returns are shown on a card rather than here,
 * that rule is read from the cache the write refreshed and not from an element this page renders.
 *
 * What no case states, deliberately: the wording of the confirmation beyond the action it carries,
 * and the loading and error states — built to `specs/06`'s feedback table, and pinned by no suite,
 * as the dashboard's error state already is.
 */

/** The page's own title, which is also what the header's navigation calls this screen. */
const PAGE_TITLE = 'My bookings';

/** What an entry says while a booking is still good, and once it has been cancelled. */
const CONFIRMED_STATUS = 'Confirmed';
const CANCELLED_STATUS = 'Cancelled';

/** The cancel action's words: on the entry, and again on the confirmation it opens. */
const CANCEL_ACTION = 'Cancel booking';

/** What the page says when nothing has been booked, and the way back to the events. */
const EMPTY_TITLE = 'No bookings yet';
const EMPTY_HINT = 'Events you book will appear here.';
const BROWSE_EVENTS = 'Browse events';

/**
 * The key the event lists are cached under, which is what a booking write aims at so every list is
 * refreshed at once (`specs/06`, "Query keys" and "Invalidation"). `useEventList` states it today;
 * this suite is the second reader, and the phase's refactor is where it gets one home.
 */
const EVENT_LISTS_KEY = ['events'];

/** A day, so a fixture's instants sit plainly on either side of the instant a case froze. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** The instant the cases that read a start date against the clock read it at. */
const NOW = new Date('2026-12-12T18:30:00.000Z');

/** How the app writes a moment: the format the card's own suite states for an event's start. */
const MOMENT_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
};

/** An instant `days` from the clock the case is reading. */
function inDays(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

/** The instant `instant` as the app has to write it, in the zone whoever reads the page is in. */
function writtenMoment(instant: string): string {
  return new Intl.DateTimeFormat(APP_LOCALE, MOMENT_FORMAT).format(new Date(instant));
}

/** How a count of tickets is stated, so the single ticket reads as one. */
function ticketsWord(count: number): string {
  return `${count} ${count === 1 ? 'ticket' : 'tickets'}`;
}

/** Two bookings a case can tell apart, answered in an order a page that re-sorted would reverse. */
const EARLIER = bookingFixture({
  id: '2b7f4c19-8e05-4a63-9d71-3c6b8a0e5f27',
  bookedAt: inDays(-30),
  event: bookingEventOf(
    eventFixture({ id: 'a1c4e7b2-0d39-4f58-8c16-9e2b5a7d3f04', name: 'Founders Conference' }),
  ),
});

const LATER = bookingFixture({
  id: 'c58a0d3e-17b9-42f6-8e04-5d9c2a7b1f60',
  bookedAt: inDays(-1),
  event: bookingEventOf(eventFixture()),
});

/** The same booking, as the API answers once it has been cancelled. */
function cancelledOf(booking: Booking): Booking {
  return { ...booking, status: 'CANCELLED' };
}

/** The same booking, with its event starting `days` from the clock the case is reading. */
function startingIn(booking: Booking, days: number): Booking {
  return { ...booking, event: { ...booking.event, startsAt: inDays(days) } };
}

/** Answers the caller's bookings with `bookings`, recording every address the page asked. */
function answerBookings(bookings: Booking[]): string[] {
  return answerBookingsInTurn([bookings]);
}

/**
 * Answers the caller's bookings with each of `answers` in turn — the last one repeating — and records
 * every address the page asked.
 *
 * A case that wants to say what the list shows once a write has refreshed it answers twice: the list
 * as the visitor found it, then the list as the API answers afterwards. At least one answer belongs
 * in the array, which is then the answer every request receives.
 */
function answerBookingsInTurn(answers: Booking[][]): string[] {
  const asked: string[] = [];
  let call = 0;

  server.use(
    http.get(myBookingsUrl(), ({ request }) => {
      asked.push(request.url);

      const answer = answers[Math.min(call, answers.length - 1)];
      call += 1;

      return bookingsAnswer(answer);
    }),
  );

  return asked;
}

/**
 * Answers the cancellation of `bookingId` with `answered`, and records every address that reached it.
 *
 * The address is built from the booking's own id, so a page that cancelled the wrong booking would
 * send an unhandled request and fail the case, and the recorder is what lets a case state that
 * nothing was written before the visitor confirmed the action.
 */
function answerCancellation(bookingId: string, answered: Booking): string[] {
  const asked: string[] = [];

  server.use(
    http.post(cancelUrl(bookingId), ({ request }) => {
      asked.push(request.url);

      return bookingAnswer(answered, 200);
    }),
  );

  return asked;
}

/** Renders the page as the route mounts it: with a session, inside the router. */
function renderBookings(queryClient?: QueryClient) {
  storeSession(TEST_SESSION);

  return renderWithProviders(
    <MemoryRouter>
      <BookingsPage />
    </MemoryRouter>,
    queryClient,
  );
}

/** The entries the page lists, in the order it renders them; none, when nothing has been booked. */
function entries(): HTMLElement[] {
  return screen.queryAllByRole('listitem');
}

/**
 * The entry for one booking, read from the event it names.
 *
 * An entry has no accessible name of its own, and the event it is for is the one thing a list of
 * one's own bookings cannot hold twice, so that is how a case finds it and then reads the rest from
 * inside it.
 */
function entryFor(booking: Booking): HTMLElement {
  const event = screen.getByText(booking.event.name);
  const entry = event.closest('li');

  if (entry === null) {
    throw new Error(`${booking.event.name} is not stated inside a booking entry`);
  }

  return entry;
}

/** The entry's cancel action, which the list renders once the bookings have arrived. */
async function cancelAction(): Promise<HTMLElement> {
  return screen.findByRole('button', { name: CANCEL_ACTION });
}

/** The confirmation the cancel action opens, which is what asks before anything is written. */
function confirmation(): HTMLElement {
  return screen.getByRole('dialog');
}

/** The control inside the confirmation that is what actually cancels the booking. */
function confirmCancel(): HTMLElement {
  return within(confirmation()).getByRole('button', { name: CANCEL_ACTION });
}

describe('BookingsPage', () => {
  it("reads the caller's own bookings", async () => {
    const booking = bookingFixture();
    const asked = answerBookings([booking]);
    renderBookings();

    expect(await screen.findByRole('heading', { name: PAGE_TITLE })).toBeVisible();
    expect(screen.getByText(booking.event.name)).toBeVisible();

    expect(asked.length).toBeGreaterThan(0);
    expect(asked.every((url) => url === myBookingsUrl())).toBe(true);
  });

  it('lists the bookings in the order the API answered', async () => {
    // Answered with the older booking first, which is not the order the API really uses: the API
    // answers most recently booked first, so a page that sorted the list itself would reverse these.
    answerBookings([EARLIER, LATER]);
    renderBookings();

    expect(await screen.findByText(EARLIER.event.name)).toBeVisible();

    const listed = entries().map((entry) => entry.textContent ?? '');
    const earlier = listed.findIndex((entry) => entry.includes(EARLIER.event.name));
    const later = listed.findIndex((entry) => entry.includes(LATER.event.name));

    expect(earlier).toBeLessThan(later);
  });

  it('states each booking, with the event it is for', async () => {
    const booking = bookingFixture();
    answerBookings([booking]);
    renderBookings();

    expect(await screen.findByText(booking.event.name)).toBeVisible();

    const entry = entryFor(booking);

    expect(entry).toHaveTextContent(booking.event.venue);
    expect(entry).toHaveTextContent(writtenMoment(booking.event.startsAt));
    expect(entry).toHaveTextContent(ticketsWord(booking.tickets));
    expect(entry).toHaveTextContent(formatMoney(booking.totalPrice));
    expect(entry).toHaveTextContent(writtenMoment(booking.bookedAt));
    expect(entry).toHaveTextContent(CONFIRMED_STATUS);
    // An instant is written where it is read (`specs/06`, rule 4), never as the wire format.
    expect(entry).not.toHaveTextContent(booking.bookedAt);
  });

  it('shows a cancelled booking as cancelled rather than hiding it', async () => {
    const booking = bookingFixture({ status: 'CANCELLED' });
    answerBookings([booking]);
    renderBookings();

    expect(await screen.findByText(booking.event.name)).toBeVisible();

    expect(entryFor(booking)).toHaveTextContent(CANCELLED_STATUS);
    expect(entries()).toHaveLength(1);
  });

  it('shows an empty state that points back at the dashboard', async () => {
    answerBookings([]);
    renderBookings();

    expect(await screen.findByText(EMPTY_TITLE)).toBeVisible();
    expect(screen.getByText(EMPTY_HINT)).toBeVisible();
    expect(screen.getByRole('link', { name: BROWSE_EVENTS })).toHaveAttribute('href', '/');
    expect(entries()).toHaveLength(0);
  });
});

describe('the cancel action', () => {
  beforeEach(() => {
    // Both states are read against the clock (`specs/06`, "My Bookings" 3), so one instant is frozen
    // for these cases: a start date then sits unambiguously on one side of it, and the boundary
    // itself can be pinned exactly. Only `Date` is faked, so the runtime's scheduling is left alone.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('offers to cancel a booking whose event has not started', async () => {
    answerBookings([startingIn(bookingFixture(), 30)]);
    renderBookings();

    expect(await cancelAction()).toBeEnabled();
  });

  it('offers nothing to cancel once the booking is cancelled', async () => {
    const booking = startingIn(bookingFixture({ status: 'CANCELLED' }), 30);
    answerBookings([booking]);
    renderBookings();

    expect(await screen.findByText(booking.event.name)).toBeVisible();
    expect(screen.queryByRole('button', { name: CANCEL_ACTION })).not.toBeInTheDocument();
  });

  it('offers nothing to cancel once the event has started', async () => {
    const booking = startingIn(bookingFixture(), -1);
    answerBookings([booking]);
    renderBookings();

    expect(await screen.findByText(booking.event.name)).toBeVisible();
    expect(screen.queryByRole('button', { name: CANCEL_ACTION })).not.toBeInTheDocument();
  });

  it('offers nothing to cancel at the instant the event starts', async () => {
    // The boundary is the API's own (`specs/05`, business rule 5): at the instant an event begins it
    // has started, so its bookings can no longer be cancelled there either.
    const booking = startingIn(bookingFixture(), 0);
    answerBookings([booking]);
    renderBookings();

    expect(await screen.findByText(booking.event.name)).toBeVisible();
    expect(screen.queryByRole('button', { name: CANCEL_ACTION })).not.toBeInTheDocument();
  });

  it('asks for confirmation, and writes nothing until it is given', async () => {
    const user = userEvent.setup();
    const booking = startingIn(bookingFixture(), 30);
    answerBookings([booking]);
    const cancelled = answerCancellation(booking.id, cancelledOf(booking));
    renderBookings();

    await user.click(await cancelAction());

    expect(confirmation()).toBeVisible();
    expect(cancelled).toHaveLength(0);

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(cancelled).toHaveLength(0);
    expect(entryFor(booking)).toHaveTextContent(CONFIRMED_STATUS);
  });
});

describe('cancelling a booking', () => {
  it('asks the API to cancel the booking the visitor confirmed', async () => {
    const user = userEvent.setup();
    const booking = bookingFixture();
    answerBookings([booking]);
    const asked = answerCancellation(booking.id, cancelledOf(booking));
    renderBookings();

    await user.click(await cancelAction());
    await user.click(confirmCancel());

    await waitFor(() => {
      expect(asked).toHaveLength(1);
    });
  });

  it('shows the cancelled booking the API answered with', async () => {
    const user = userEvent.setup();
    const booking = bookingFixture();
    answerBookingsInTurn([[booking], [cancelledOf(booking)]]);
    answerCancellation(booking.id, cancelledOf(booking));
    renderBookings();

    await user.click(await cancelAction());
    await user.click(confirmCancel());

    await waitFor(() => {
      expect(entryFor(booking)).toHaveTextContent(CANCELLED_STATUS);
    });
  });

  it('refreshes the event lists it was holding, so the seats that came back are current', async () => {
    const user = userEvent.setup();
    const booking = bookingFixture();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    // The event list a visitor left on the dashboard, still held in the cache after they moved on.
    client.setQueryData(EVENT_LISTS_KEY, [eventFixture()]);
    answerBookingsInTurn([[booking], [cancelledOf(booking)]]);
    answerCancellation(booking.id, cancelledOf(booking));
    renderBookings(client);

    await user.click(await cancelAction());
    await user.click(confirmCancel());

    await waitFor(() => {
      expect(client.getQueryState(EVENT_LISTS_KEY)?.isInvalidated).toBe(true);
    });
  });
});
