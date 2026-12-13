import { QueryClient } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { EVENT_LISTS_KEY } from '../hooks/queryKeys';
import { storeSession } from '../lib/sessionStorage';
import { eventFixture } from '../test/fixtures/events';
import { refusal, TEST_ADMIN_SESSION } from '../test/mocks/handlers';
import { eventAnswer, eventsUrl } from '../test/mocks/events';
import { server } from '../test/mocks/server';
import { renderWithProviders } from '../test/renderWithProviders';
import { CreateEventPage } from './CreateEventPage';

/**
 * The create event form (`specs/06-frontend-app.md`, "Admin screens" 2–3 and "Feedback and
 * states").
 *
 * It is the form `specs/03` defines, over the field set that endpoint accepts: the code, the name,
 * the venue, the category, the start moment, the price and the capacity an event opens with. What a
 * visitor typed is checked for shape before anything is sent — a field left empty, a price that is
 * not above zero, a capacity that is not a whole number of at least one — so a mistake is answered
 * on the spot rather than by a round trip, while everything about the world stays the API's: a start
 * date in the past is sent rather than refused, because nothing forbids it (`specs/03` rule 2).
 *
 * What the form sends is part of the contract, so a case reads the body: the seven fields, the
 * instant the picked local moment names (the control holds a moment in the viewer's own zone, while
 * the API reads an instant), and the price and the capacity as numbers — `specs/03`'s request types
 * are strict, so a string would be refused. A created event is a change to a list, so the write
 * refreshes the event lists and hands the administrator back to them, which is where the
 * invalidation table says the new event is soon visible ("Admin screens" 6).
 *
 * The duplicate code is the one refusal this form cannot anticipate (`specs/06`'s own edge case):
 * `EVENT_CODE_TAKEN` arrives with no `details`, so it is marked against the code field rather than
 * shown as a general failure, and the rest of the form is kept. That rule is pinned here alone —
 * `EditEventPage.test.tsx` pins what is that screen's own — while the shape rules are pinned on both
 * screens the phase builds, because each is a form of its own until the phase's Refactor gives them
 * one shared shape.
 *
 * What no case states, deliberately: the wording between the labels a case has to find, the
 * confirmation a created event gets, and the loading and error states — pinned by no suite, as the
 * dashboard's error state already is. The three controls that hold a moment or an amount are set in
 * one change rather than typed into, the way the filter bar's own date controls are set.
 */

/** The page's own title, and the control that sends the form. */
const PAGE_TITLE = 'Create an event';
const CREATE_ACTION = 'Create event';

/** The fields the form is made of, by the label a visitor reads. */
const CODE_FIELD = 'Event code';
const NAME_FIELD = 'Name';
const VENUE_FIELD = 'Venue';
const CATEGORY_FIELD = 'Category';
const START_FIELD = 'Starts at';
const PRICE_FIELD = 'Ticket price';
const CAPACITY_FIELD = 'Capacity';

/** The seven of them, so a case can walk the whole form. */
const FORM_FIELDS = [
  CODE_FIELD,
  NAME_FIELD,
  VENUE_FIELD,
  CATEGORY_FIELD,
  START_FIELD,
  PRICE_FIELD,
  CAPACITY_FIELD,
];

/** What a visitor fills in. */
const TYPED = {
  eventCode: 'LATE-NIGHT-2027',
  name: 'Late Night Live',
  venue: 'Nehru Centre, Mumbai',
  category: 'CONCERT',
  startsAt: '2027-02-15T19:30',
  ticketPrice: '1250.50',
  totalSeats: '200',
};

/** The price and the capacity as `specs/03` reads them, which are the numbers the form sends. */
const SENT_PRICE = 1250.5;
const SENT_CAPACITY = 200;

/** A start moment already behind us, which the API accepts and the client must not refuse. */
const PAST_START = '2020-01-05T18:00';

/** What every field says when it was left empty, one message each. */
const REQUIRED = [
  { label: CODE_FIELD, message: 'Enter the event code.' },
  { label: NAME_FIELD, message: 'Enter the event name.' },
  { label: VENUE_FIELD, message: 'Enter the venue.' },
  { label: CATEGORY_FIELD, message: 'Pick a category.' },
  { label: START_FIELD, message: 'Enter the start date and time.' },
  { label: PRICE_FIELD, message: 'Enter a price.' },
  { label: CAPACITY_FIELD, message: 'Enter the capacity.' },
];

/** The two shape rules the form states itself, beyond asking for the fields it needs. */
const PRICE_NOT_POSITIVE = 'Enter a price greater than zero.';
const CAPACITY_NOT_A_WHOLE_NUMBER = 'Enter a whole number of at least one seat.';

/** What the API answers a code another event already holds; it names no field of its own. */
const CODE_TAKEN = 'An event with that code already exists';

/** The list the form hands the administrator back to, and the title that screen shows. */
const LIST_TITLE = 'Admin events';

/** The event list the form returns to; the screen itself is its own suite's subject. */
function EventList() {
  return <h1>{LIST_TITLE}</h1>;
}

/** Renders the form at its own address, with the list it returns to mounted beside it. */
function renderCreateForm(queryClient?: QueryClient) {
  storeSession(TEST_ADMIN_SESSION);

  return renderWithProviders(
    <MemoryRouter initialEntries={['/admin/events/new']}>
      <Routes>
        <Route path="/admin/events" element={<EventList />} />
        <Route path="/admin/events/new" element={<CreateEventPage />} />
      </Routes>
    </MemoryRouter>,
    queryClient,
  );
}

/** The instant the local moment a control spells names, which is what the request has to carry. */
function instantOf(moment: string): string {
  return new Date(moment).toISOString();
}

/** Sets a field in one change, which is how a control that holds a moment or an amount is set. */
function enterInto(control: HTMLElement, value: string): void {
  fireEvent.change(control, { target: { value } });
}

/** The form's own control for one field, by the label a visitor reads. */
function field(label: string): HTMLElement {
  return screen.getByLabelText(label);
}

/** The control that sends the form. */
function submitControl(): HTMLElement {
  return screen.getByRole('button', { name: CREATE_ACTION });
}

/**
 * Fills the form the way a visitor would.
 *
 * The three text fields are typed into and the category is picked; the moment and the two amounts
 * are set in one change, because a date and a number are composed by their own control rather than
 * typed into a text box — the way the filter bar's date controls are set.
 */
async function fillForm(user: ReturnType<typeof userEvent.setup>, values = TYPED) {
  await user.type(field(CODE_FIELD), values.eventCode);
  await user.type(field(NAME_FIELD), values.name);
  await user.type(field(VENUE_FIELD), values.venue);
  await user.selectOptions(field(CATEGORY_FIELD), values.category);
  enterInto(field(START_FIELD), values.startsAt);
  enterInto(field(PRICE_FIELD), values.ticketPrice);
  enterInto(field(CAPACITY_FIELD), values.totalSeats);
}

/** Answers the create, recording the body of every request that reached it. */
function recordCreate() {
  const sent = vi.fn();

  server.use(
    http.post(eventsUrl(), async ({ request }) => {
      sent(await request.json());

      return eventAnswer(eventFixture(), 201);
    }),
  );

  return sent;
}

/** The body a filled-in form sends: the same seven fields, read the way `specs/03` reads them. */
function createdBody(startsAt: string) {
  return {
    eventCode: TYPED.eventCode,
    name: TYPED.name,
    venue: TYPED.venue,
    category: TYPED.category,
    startsAt: instantOf(startsAt),
    ticketPrice: SENT_PRICE,
    totalSeats: SENT_CAPACITY,
  };
}

/** A cache holding the event lists a create refreshes, so what the success did to them can be read. */
function cacheHoldingLists(): QueryClient {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  client.setQueryData(EVENT_LISTS_KEY, [eventFixture()]);

  return client;
}

describe('CreateEventPage', () => {
  it('shows the fields the form is made of', () => {
    renderCreateForm();

    expect(screen.getByRole('heading', { name: PAGE_TITLE })).toBeVisible();

    for (const label of FORM_FIELDS) {
      expect(field(label)).toBeVisible();
    }

    expect(field(START_FIELD)).toHaveAttribute('type', 'datetime-local');
    expect(field(PRICE_FIELD)).toHaveAttribute('type', 'number');
    expect(field(CAPACITY_FIELD)).toHaveAttribute('type', 'number');
    expect(submitControl()).toBeVisible();
  });

  it('creates the event from what the visitor filled in, back on the event list', async () => {
    const user = userEvent.setup();
    const client = cacheHoldingLists();
    const sent = recordCreate();
    renderCreateForm(client);

    await fillForm(user);
    await user.click(submitControl());

    expect(await screen.findByRole('heading', { name: LIST_TITLE })).toBeVisible();
    expect(sent).toHaveBeenCalledWith(createdBody(TYPED.startsAt));
    await waitFor(() => {
      expect(client.getQueryState(EVENT_LISTS_KEY)?.isInvalidated).toBe(true);
    });
  });

  it('refuses an empty form without asking the API', async () => {
    const user = userEvent.setup();
    const sent = recordCreate();
    renderCreateForm();

    await user.click(submitControl());

    for (const { label, message } of REQUIRED) {
      expect(field(label)).toBeInvalid();
      expect(field(label)).toHaveAccessibleDescription(message);
    }

    expect(sent).not.toHaveBeenCalled();
  });

  it('refuses a price that is not above zero', async () => {
    const user = userEvent.setup();
    const sent = recordCreate();
    renderCreateForm();

    await fillForm(user);

    for (const price of ['0', '-5']) {
      enterInto(field(PRICE_FIELD), price);
      await user.click(submitControl());

      expect(field(PRICE_FIELD)).toBeInvalid();
      expect(field(PRICE_FIELD)).toHaveAccessibleDescription(PRICE_NOT_POSITIVE);
    }

    expect(sent).not.toHaveBeenCalled();
  });

  it('refuses a capacity that is not a whole number of at least one', async () => {
    const user = userEvent.setup();
    const sent = recordCreate();
    renderCreateForm();

    await fillForm(user);

    for (const capacity of ['0', '1.5']) {
      enterInto(field(CAPACITY_FIELD), capacity);
      await user.click(submitControl());

      expect(field(CAPACITY_FIELD)).toBeInvalid();
      expect(field(CAPACITY_FIELD)).toHaveAccessibleDescription(CAPACITY_NOT_A_WHOLE_NUMBER);
    }

    expect(sent).not.toHaveBeenCalled();
  });

  it('sends a start date in the past, which the API allows', async () => {
    const user = userEvent.setup();
    const sent = recordCreate();
    renderCreateForm();

    await fillForm(user, { ...TYPED, startsAt: PAST_START });
    await user.click(submitControl());

    await waitFor(() => {
      expect(sent).toHaveBeenCalledWith(createdBody(PAST_START));
    });
  });

  it('shows a duplicate event code against the code field, not as a general failure', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(eventsUrl(), () => refusal({ code: 'EVENT_CODE_TAKEN', message: CODE_TAKEN }, 409)),
    );
    renderCreateForm();

    await fillForm(user);
    await user.click(submitControl());

    await waitFor(() => {
      expect(field(CODE_FIELD)).toHaveAccessibleDescription(CODE_TAKEN);
    });
    expect(field(CODE_FIELD)).toBeInvalid();
    // A refusal that names no field of its own is still a refusal about the code, not the form.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(field(NAME_FIELD)).toHaveValue(TYPED.name);
  });
});
