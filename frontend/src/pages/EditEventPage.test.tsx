import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { storeSession } from '../lib/sessionStorage';
import { eventFixture } from '../test/fixtures/events';
import { refusal, TEST_ADMIN_SESSION } from '../test/mocks/handlers';
import { eventAnswer, eventsAnswer, eventsUrl, eventUrl } from '../test/mocks/events';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import { EditEventPage } from './EditEventPage';

/**
 * The edit event form (`specs/06-frontend-app.md`, "Admin screens" 2–3 and "Feedback and states").
 *
 * It is the same field set `specs/03` defines, minus the capacity — seats change only through add
 * seats, so this form carries no way to move them ("Admin screens" 2) — and it opens holding the
 * event it edits rather than empty, which is this screen's own subject: `specs/03` has no read for
 * one event, so the event is the one the list this route is reached from already holds, found by the
 * id in the address.
 *
 * The case that replaces the event reads the body, because the body is the contract: the six fields
 * `PUT` accepts and nothing else — a capacity sent to that endpoint is refused, so its absence is
 * asserted rather than assumed — with the event's own code among them, since an event may keep the
 * code it has. A successful replacement is a change to a list, so the event lists are read again and
 * the administrator is handed back to them, where the invalidation table says the change is visible
 * ("Admin screens" 6). That refresh is read as the second read of the list, because this screen is
 * already reading that list for the event it edits, so no cached mark is asserted here.
 *
 * The two refusals are the ones this screen can meet: a code another event already holds —
 * `EVENT_CODE_TAKEN`, which names no field and is therefore marked against the code field, the rule
 * `CreateEventPage.test.tsx` pins for the form that writes one — and a refusal about the event
 * itself, such as `EVENT_CANCELLED` for an event cancelled while the form was open, which belongs to
 * the form rather than to any field. A `details` entry is marked on the field it names, the shared
 * reading every form in this app uses.
 *
 * What no case states, deliberately: the wording between the labels a case has to find, the
 * confirmation a saved event gets, and the loading and error states — pinned by no suite, as the
 * dashboard's error state already is.
 */

/** The page's own title, and the control that sends the form. */
const PAGE_TITLE = 'Edit event';
const SAVE_ACTION = 'Save changes';

/** The fields the form is made of, by the label a visitor reads. */
const CODE_FIELD = 'Event code';
const NAME_FIELD = 'Name';
const VENUE_FIELD = 'Venue';
const CATEGORY_FIELD = 'Category';
const START_FIELD = 'Starts at';
const PRICE_FIELD = 'Ticket price';

/** The one field this screen deliberately does not carry (`specs/06`, "Admin screens" 2). */
const CAPACITY_FIELD = 'Capacity';

/** The list the form hands the administrator back to, and the title that screen shows. */
const LIST_TITLE = 'Admin events';

/** What the visitor changes, and what the request therefore has to carry. */
const CHANGED_NAME = 'Rock Night Reloaded';

/** What the API answers a code another event already holds; it names no field of its own. */
const CODE_TAKEN = 'An event with that code already exists';

/** What it answers an event that was cancelled while this form was open. */
const EVENT_CANCELLED = 'This event has been cancelled';

/** A day, so the event's start sits plainly in the future. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** An instant `days` from now, aligned to the minute the form's own control holds. */
function minuteAlignedInDays(days: number): string {
  const moment = new Date(Date.now() + days * DAY_MS);

  moment.setSeconds(0, 0);

  return moment.toISOString();
}

/**
 * The event this suite edits.
 *
 * Its start is aligned to the minute because the control holds a moment to the minute: a case
 * comparing a second-precision instant would be pinning the control's own precision rather than the
 * write, and saving an event through this form rounds its start the same way.
 */
const EVENT = eventFixture({ startsAt: minuteAlignedInDays(30) });

/** A two-digit part of a moment, as a `datetime-local` control spells it. */
function pad(part: number): string {
  return String(part).padStart(2, '0');
}

/** The moment the form's control holds an instant as: the viewer's own zone, to the minute. */
function localMomentOf(instant: string): string {
  const moment = new Date(instant);
  const day = `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`;
  const time = `${pad(moment.getHours())}:${pad(moment.getMinutes())}`;

  return `${day}T${time}`;
}

/** The event list the form returns to; the screen itself is its own suite's subject. */
function EventList() {
  return <h1>{LIST_TITLE}</h1>;
}

/** Renders the form at the event's own edit address, with the list it returns to beside it. */
function renderEditForm() {
  storeSession(TEST_ADMIN_SESSION);

  return renderWithProviders(
    <MemoryRouter initialEntries={[`/admin/events/${EVENT.id}/edit`]}>
      <Routes>
        <Route path="/admin/events" element={<EventList />} />
        <Route path="/admin/events/:id/edit" element={<EditEventPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

/** The form's own control for one field, by the label a visitor reads. */
function field(label: string): HTMLElement {
  return screen.getByLabelText(label);
}

/** The control that sends the form. */
function submitControl(): HTMLElement {
  return screen.getByRole('button', { name: SAVE_ACTION });
}

/** Waits for the form to hold the event it is editing, which is when every field is filled in. */
async function awaitPrefill(): Promise<void> {
  await screen.findByDisplayValue(EVENT.name);
}

/**
 * Answers the event list with the event this suite edits, recording every address that asked.
 *
 * This route is reached from the list and reads it for the event it edits, because `specs/03` has no
 * read for one event, so the recorder is how a case reads the second read a successful write causes.
 */
function answerEvents(): string[] {
  const asked: string[] = [];

  server.use(
    http.get(eventsUrl(), ({ request }) => {
      asked.push(request.url);

      return eventsAnswer([EVENT]);
    }),
  );

  return asked;
}

/** Answers the replacement of the event, recording the body of every request that reached it. */
function recordUpdate() {
  const sent = vi.fn();

  server.use(
    http.put(eventUrl(EVENT.id), async ({ request }) => {
      sent(await request.json());

      return eventAnswer({ ...EVENT, name: CHANGED_NAME }, 200);
    }),
  );

  return sent;
}

/** The body the form sends when the name is the only thing the visitor changed. */
function replacedBody() {
  return {
    eventCode: EVENT.eventCode,
    name: CHANGED_NAME,
    venue: EVENT.venue,
    category: EVENT.category,
    startsAt: EVENT.startsAt,
    ticketPrice: EVENT.ticketPrice,
  };
}

describe('EditEventPage', () => {
  it('opens holding the event it edits, without a capacity to change', async () => {
    answerEvents();
    renderEditForm();

    expect(await screen.findByRole('heading', { name: PAGE_TITLE })).toBeVisible();
    await awaitPrefill();

    expect(field(CODE_FIELD)).toHaveValue(EVENT.eventCode);
    expect(field(NAME_FIELD)).toHaveValue(EVENT.name);
    expect(field(VENUE_FIELD)).toHaveValue(EVENT.venue);
    expect(field(CATEGORY_FIELD)).toHaveValue(EVENT.category);
    expect(field(START_FIELD)).toHaveValue(localMomentOf(EVENT.startsAt));
    expect(field(PRICE_FIELD)).toHaveValue(EVENT.ticketPrice);
    expect(screen.queryByLabelText(CAPACITY_FIELD)).not.toBeInTheDocument();
  });

  it('replaces the event with what the visitor changed, back on the event list', async () => {
    const user = userEvent.setup();
    const asked = answerEvents();
    const sent = recordUpdate();
    renderEditForm();

    await awaitPrefill();
    await user.clear(field(NAME_FIELD));
    await user.type(field(NAME_FIELD), CHANGED_NAME);
    await user.click(submitControl());

    expect(await screen.findByRole('heading', { name: LIST_TITLE })).toBeVisible();
    expect(sent).toHaveBeenCalledWith(replacedBody());
    await waitFor(() => {
      expect(asked).toHaveLength(2);
    });
  });

  it('shows a duplicate event code against the code field', async () => {
    const user = userEvent.setup();
    answerEvents();
    server.use(
      http.put(eventUrl(EVENT.id), () =>
        refusal({ code: 'EVENT_CODE_TAKEN', message: CODE_TAKEN }, 409),
      ),
    );
    renderEditForm();

    await awaitPrefill();
    await user.click(submitControl());

    await waitFor(() => {
      expect(field(CODE_FIELD)).toHaveAccessibleDescription(CODE_TAKEN);
    });
    expect(field(CODE_FIELD)).toBeInvalid();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(field(NAME_FIELD)).toHaveValue(EVENT.name);
  });

  it('shows a refusal about the event itself, not against a field', async () => {
    const user = userEvent.setup();
    answerEvents();
    server.use(
      http.put(eventUrl(EVENT.id), () =>
        refusal({ code: 'EVENT_CANCELLED', message: EVENT_CANCELLED }, 409),
      ),
    );
    renderEditForm();

    await awaitPrefill();
    await user.click(submitControl());

    expect(await screen.findByRole('alert')).toHaveTextContent(EVENT_CANCELLED);
    expect(field(NAME_FIELD)).not.toBeInvalid();
    expect(field(NAME_FIELD)).toHaveValue(EVENT.name);
  });
});
