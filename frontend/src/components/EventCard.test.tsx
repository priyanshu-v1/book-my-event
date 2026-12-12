import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Event } from '../types/event';
import { EventCard } from './EventCard';

/**
 * The event card's contract (`specs/06-frontend-app.md`, "Dashboard and search").
 *
 * The card is the whole surface for an event (`specs/06`, "Screens and routes"), so it is where a
 * visitor reads an event and where booking it is offered: the card presents the event's own data,
 * and its booking control is offered only while the event can be booked. The two states pinned here
 * are the ones the client already knows from the answer it was given — every seat is taken, or the
 * start date is behind us — while the API stays the authority for both refusals
 * (`INSUFFICIENT_SEATS`, `EVENT_ALREADY_STARTED`). That is why no case here makes a request, and why
 * no case pins what a refusal does: that belongs to the booking flow.
 *
 * The clock is frozen for the whole file, and only `Date` is faked. Both states are a comparison
 * against "now", so with one instant fixed a start date is unambiguously on one side of it and the
 * boundary itself can be pinned exactly rather than approached from a safe distance. No timer is
 * faked, because the card starts no work of its own: the runtime's scheduling is left as it is.
 */

/** The instant every case in this file reads the clock at. */
const NOW = new Date('2026-12-12T18:30:00.000Z');

/** A day, so a fixture's start date lands plainly on one side of `NOW`. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** What a card says once every seat has been taken. */
const SOLD_OUT_REASON = 'Sold out — every seat is taken.';

/** What a card says once the event has started. */
const STARTED_REASON = 'This event has already started.';

/** The locale the app writes in, and the way a card writes a start date (`specs/06` rule 4). */
const VIEWER_LOCALE = 'en-IN';

const START_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
};

/**
 * One event, as `data.event` reports it (`specs/03-events.md`), with only the field a case is about
 * overridden. It stays local to this file: the card is the first reader of an event, and the fixture
 * moves to the shared harness when a second suite needs it.
 */
function eventFixture(overrides: Partial<Event> = {}): Event {
  return {
    id: '7c1d0f2a-5b4e-4d3c-8a19-2f6e7b8c9d01',
    eventCode: 'ROCK-NIGHT',
    name: 'Rock Night Live',
    venue: 'Nehru Centre, Mumbai',
    category: 'CONCERT',
    startsAt: startIn(30 * DAY_MS),
    ticketPrice: 1250.5,
    totalSeats: 200,
    seatsAvailable: 3,
    status: 'ACTIVE',
    cancelledAt: null,
    createdAt: NOW.toISOString(),
    updatedAt: NOW.toISOString(),
    ...overrides,
  };
}

/** A start date `offset` milliseconds away from the frozen instant. */
function startIn(offset: number): string {
  return new Date(NOW.getTime() + offset).toISOString();
}

/**
 * A start date written the way the viewer's own zone writes it, which is what a card has to show:
 * the format is the card's, the zone is whoever is reading it (`specs/06`, business rule 4).
 */
function viewerRenderingOf(instant: string): string {
  return new Intl.DateTimeFormat(VIEWER_LOCALE, START_FORMAT).format(new Date(instant));
}

/** Renders one card the way the app mounts it: an event, and where a booking press is reported. */
function renderCard(event: Event, onBook: (event: Event) => void = vi.fn()) {
  return render(<EventCard event={event} onBook={onBook} />);
}

/** The booking control, which every state of the card offers. */
function bookControl(): HTMLElement {
  return screen.getByRole('button', { name: 'Book' });
}

beforeEach(() => {
  // Only the clock: faking the timers as well would starve whatever else the runtime schedules.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('EventCard', () => {
  it('offers the booking control while an event can be booked', () => {
    renderCard(eventFixture());

    expect(bookControl()).toBeEnabled();
    expect(screen.queryByText(SOLD_OUT_REASON)).not.toBeInTheDocument();
    expect(screen.queryByText(STARTED_REASON)).not.toBeInTheDocument();
  });

  it('disables the booking control and says why once every seat is taken', () => {
    renderCard(eventFixture({ seatsAvailable: 0 }));

    expect(bookControl()).toBeDisabled();
    expect(screen.getByText(SOLD_OUT_REASON)).toBeVisible();
    expect(bookControl()).toHaveAccessibleDescription(SOLD_OUT_REASON);
  });

  it('disables the booking control and says why once the event has started', () => {
    renderCard(eventFixture({ startsAt: startIn(-DAY_MS) }));

    expect(bookControl()).toBeDisabled();
    expect(screen.getByText(STARTED_REASON)).toBeVisible();
    expect(bookControl()).toHaveAccessibleDescription(STARTED_REASON);
  });

  it('treats an event starting at this very instant as started', () => {
    // The API refuses a booking at or after the start instant (`specs/05`, business rule 5), so the
    // card reads the boundary the same way: this instant has begun, the next millisecond has not.
    const { unmount } = renderCard(eventFixture({ startsAt: startIn(0) }));

    expect(bookControl()).toBeDisabled();
    unmount();

    renderCard(eventFixture({ startsAt: startIn(1) }));

    expect(bookControl()).toBeEnabled();
  });

  it("presents the event it is for", () => {
    const event = eventFixture();
    renderCard(event);

    expect(screen.getByRole('heading', { name: event.name })).toBeVisible();
    expect(screen.getByText(event.venue)).toBeVisible();
    expect(screen.getByText('Concert')).toBeVisible();
    expect(screen.getByText(viewerRenderingOf(event.startsAt))).toBeVisible();
    expect(screen.queryByText(event.startsAt)).not.toBeInTheDocument();
  });

  it('counts the seats left in words', () => {
    const { unmount } = renderCard(eventFixture({ seatsAvailable: 3 }));

    expect(screen.getByText('3 seats left')).toBeVisible();
    unmount();

    renderCard(eventFixture({ seatsAvailable: 1 }));

    expect(screen.getByText('1 seat left')).toBeVisible();
  });

  it('shows the ticket price in rupees, with the two decimals the API sends', () => {
    const { unmount } = renderCard(eventFixture({ ticketPrice: 1250.5 }));

    expect(screen.getByText('₹1,250.50')).toBeVisible();
    unmount();

    renderCard(eventFixture({ ticketPrice: 125000 }));

    expect(screen.getByText('₹1,25,000.00')).toBeVisible();
  });
});
