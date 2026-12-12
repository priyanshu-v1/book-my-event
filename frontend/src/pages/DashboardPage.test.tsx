import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { TEST_API_BASE_URL, TEST_EVENT, TEST_SESSION } from '../test/mocks/handlers';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import type { ApiSuccess } from '../types/api';
import type { Event } from '../types/event';
import { DashboardPage } from './DashboardPage';

/**
 * The dashboard's states (`specs/06-frontend-app.md`, "Dashboard and search" and "Feedback and
 * states").
 *
 * The dashboard is where a signed-in visitor sees what is coming up, so it reads the plain upcoming
 * list — the list `specs/03` gives every role — and shows one of three things: placeholder cards
 * while that answer is on its way, the events it answered in the order they arrived in, or the
 * empty state when nothing is on offer. Every case renders the screen the route guard mounts, with
 * a session already stored, and reads what a visitor sees; none of them signs in, presses anything
 * or describes the page's insides.
 *
 * What the page asks for is part of the contract too: no parameter is applied yet, so the request
 * is the plain list and carries no query at all (`specs/06`, "Dashboard and search" 1). The
 * parameters themselves, a refusal the API answers with, the card's own fields and the error state
 * belong to the suites and tasks that own them.
 */

/** The endpoint the plain upcoming list is read through (`specs/03-events.md`). */
const EVENTS_URL = `${TEST_API_BASE_URL}/events`;

/** What the loading state says while the list is on its way. */
const LOADING_LABEL = 'Loading events';

/** What the empty state says when no upcoming event is on offer. */
const EMPTY_TITLE = 'No upcoming events';

/** What the empty state offers to do next. */
const EMPTY_HINT = 'New events appear here as soon as they are published.';

/**
 * The test id a placeholder card carries. A placeholder says nothing itself, so it has no role a
 * case could ask for — the same reason `Skeleton.test.tsx` asks for one by test id.
 */
const PLACEHOLDER_CARD = 'event-card-placeholder';

/** A day, so a case's two events sit plainly on either side of one another. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** One event, as `data.events` reports it, with the fields a case is about overridden. */
function eventFixture(overrides: Partial<Event> = {}): Event {
  return { ...TEST_EVENT, ...overrides };
}

/** An instant `days` from now. */
function inDays(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

/** The sooner of the two events a case lists. */
const SOONER = eventFixture({ startsAt: inDays(30) });

/** The later one, which the API would list second. */
const LATER = eventFixture({
  eventCode: 'FOUNDERS-2027',
  name: 'Founders Conference',
  startsAt: inDays(60),
});

/**
 * Answers the plain upcoming list with `events`, in the order it is given, recording the address
 * every request asked for.
 *
 * The page renders the answer as it arrives, so the order here is the case's: answering the later
 * event first is what tells a page that keeps the API's order apart from one that re-sorts it.
 */
function answerEvents(events: Event[]): string[] {
  const asked: string[] = [];

  server.use(
    http.get(EVENTS_URL, ({ request }) => {
      asked.push(request.url);

      return HttpResponse.json({
        success: true,
        data: { events },
      } satisfies ApiSuccess<{ events: Event[] }>);
    }),
  );

  return asked;
}

/** Holds the list open until the case lets it go, so the loading state can be seen. */
function holdEvents(): () => void {
  let release = () => {};

  const held = new Promise<void>((resolve) => {
    release = resolve;
  });

  server.use(
    http.get(EVENTS_URL, async () => {
      await held;

      return HttpResponse.json({
        success: true,
        data: { events: [TEST_EVENT] },
      } satisfies ApiSuccess<{ events: Event[] }>);
    }),
  );

  return release;
}

/** Renders the dashboard as the route mounts it: with a session, inside the router. */
function renderDashboard() {
  storeSession(TEST_SESSION);

  return renderWithProviders(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
}

describe('DashboardPage', () => {
  it('says what is loading and shows placeholder cards', async () => {
    const release = holdEvents();
    renderDashboard();

    expect(screen.getByRole('status')).toHaveTextContent(LOADING_LABEL);
    expect(screen.getAllByTestId(PLACEHOLDER_CARD).length).toBeGreaterThan(1);
    expect(screen.queryByText(EMPTY_TITLE)).not.toBeInTheDocument();

    release();

    expect(await screen.findByRole('heading', { name: TEST_EVENT.name })).toBeVisible();
  });

  it('reads the plain upcoming list, with no filters of its own', async () => {
    const asked = answerEvents([TEST_EVENT]);
    renderDashboard();

    expect(await screen.findByRole('heading', { name: TEST_EVENT.name })).toBeVisible();

    expect(asked.length).toBeGreaterThan(0);
    expect(asked.every((url) => url === EVENTS_URL)).toBe(true);
  });

  it('lists the events the API answered, in the order it gave them', async () => {
    // Answered later-first on purpose: the API's order is part of the contract, so a page that
    // re-sorted by start date would show these the other way round.
    answerEvents([LATER, SOONER]);
    renderDashboard();

    expect(await screen.findByRole('heading', { name: LATER.name })).toBeVisible();

    const listed = screen
      .getAllByRole('heading')
      .map((heading) => heading.textContent)
      .filter((name) => name === SOONER.name || name === LATER.name);

    expect(listed).toEqual([LATER.name, SOONER.name]);
    expect(screen.queryAllByTestId(PLACEHOLDER_CARD)).toHaveLength(0);
  });

  it('shows the empty state when no upcoming event is on offer', async () => {
    answerEvents([]);
    renderDashboard();

    expect(await screen.findByText(EMPTY_TITLE)).toBeVisible();
    expect(screen.getByText(EMPTY_HINT)).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryAllByTestId(PLACEHOLDER_CARD)).toHaveLength(0);
  });
});
