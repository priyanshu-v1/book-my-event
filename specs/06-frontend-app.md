# 06 — Frontend Application

**Status:** agreed · **Owns:** the SPA's routes and screens, its data layer, session handling, route
guards, design foundation, feedback states and test conventions.

## Purpose

Give the assessment a polished single-page client for the API specified in `specs/00`–`05`: somewhere
to discover events, book tickets, manage one's own bookings, and — for an admin — publish and maintain
events. The SPA presents the API's decisions and makes none of its own. Every rule that protects data
(seat limits, ownership, unique event codes, past-event rules) stays server-side, so the client can be
wrong about the world without corrupting it.

## Scope

**In:** the route map and screens, the typed API client and envelope handling, token persistence and
the session, the protected and admin route guards, the design foundation and the shared component set,
server-state caching with its invalidation rules, the loading / empty / error / validation states, the
booking modal, the My Bookings page, the admin event screens, and the frontend test conventions.

**Out:** payments and refunds, seat selection, waitlists, ticket files or QR codes, guest browsing
(every read in `specs/03`–`05` needs a token, so an unauthenticated visitor sees only login and
registration), pagination or sorting controls, saved searches, internationalisation, a theme toggle or
a user-selectable dark mode, server-side rendering, offline or installable behaviour, end-to-end tests
(one or two Playwright flows stay an optional entry in `tasks.md`), and any external image, font or
icon service — the SPA ships as a self-contained bundle.

## Screens and routes

| Route | Screen | Access | Reads |
| --- | --- | --- | --- |
| `/` | Dashboard: hero band, search and filter bar, upcoming events | signed-in user | `specs/03` list, `specs/04` search |
| `/login` | Login | guest | `specs/02` |
| `/register` | Registration | guest | `specs/02` |
| `/bookings` | My Bookings | signed-in user | `specs/05` |
| `/admin/events` | Admin event list: create, add seats, cancel | admin | `specs/03`, `specs/05` |
| `/admin/events/new` | Create event form | admin | `specs/03` |
| `/admin/events/:id/edit` | Edit event form | admin | `specs/03` |
| anything else | Not found, with a way back to the dashboard | anyone | — |

Notes on the table:

- A guest who reaches a protected route is sent to login and returned to that route afterwards.
- A signed-in visitor who reaches `/login` or `/register` is sent to the dashboard instead.
- There is deliberately no event-details route: the event card is the whole surface for an event, and
  the booking modal is the only place a booking is made.
- Admin creation and editing are their own routes, reached from the admin event list. A started or
  cancelled event is not listed, so it cannot be managed through the UI without its id — the
  limitation `specs/03` already records and `tasks.md` tracks as an optional enhancement.

## Behaviour

### Session

1. Signing in is the only way a session starts: the API answers the token together with the user it
   belongs to, and the app keeps both.
2. Registering answers the created account and nothing else — no token (`specs/02`). The register form
   therefore signs the new account in over the same login endpoint, with the credentials still in form
   state, so a registration ends on the dashboard rather than on a second form.
3. The token is kept under one local-storage key, `book-my-event:access-token`, and the user the login
   returned beside it under `book-my-event:user`. A page load restores the session from those two
   entries, with no request of its own.
4. Every protected request carries the token, and the token alone is what the API answers about.
5. The stored user is a rendering copy — the navigation entries a role shows, a greeting, a name in the
   header — and never a statement of identity: no guard, request or visibility rule asks it what the
   caller may do. It cannot drift in this application either, because nothing changes a role after
   registration (`specs/02` rule 1).
6. The first protected request is what tests a restored token. The API verifies the token itself and
   reads no account row, so no endpoint could answer "who is this token?" and none is invented: a
   `401` — missing, malformed or expired alike (`specs/02` rule 6) — discards both entries, clears the
   cached data and returns the visitor to login with a notice.
7. Signing out discards both entries locally — the API is stateless, so there is nothing to revoke.
8. A `403` is a permissions answer, not a session problem: the session is kept and the visitor is told
   why the action was refused.
9. Navigation shows only what the current role may use — the admin entries for an admin — while the
   route guards are what keep an unauthorised visitor away from a screen at all.

### Data layer

1. One module makes every HTTP request: it builds the URL from `VITE_API_BASE_URL`, attaches the
   bearer token when there is one, parses the envelope, and returns the payload inside `data`.
2. A failure becomes one typed error carrying the envelope's `code`, `message` and optional `details`,
   so a screen can branch on a code and show a message without ever parsing a response itself.
3. Resource modules (`auth`, `events`, `bookings`) expose the endpoints as typed calls over the contract
   types the client reads — the session, the event, the booking and the search filters — so a response
   is typed where it arrives; no component names a URL.
4. Reads and writes reach the app as hooks in `src/hooks/`, the only place the server-state cache is
   read or updated. A component holds presentational state only — what is open, which filter is typed,
   which field is in error — never a copy of server data.
5. The session lives in one place the request module, the guards and the header all read — the token
   and the rendering copy together — so "who is signed in" has a single answer.
6. Display helpers in `src/lib/` format money and time and check input shape; they hold no rule.

### Dashboard and search

1. The dashboard reads the plain upcoming list while no filter is applied — the list `specs/03` gives
   every signed-in user — and switches to the search endpoint as soon as any filter is supplied.
2. The filter bar maps one-to-one onto the parameters of `specs/04`: a name fragment, a venue
   fragment, a category, a date range and a price range. A cleared or emptied filter returns to the
   plain list rather than searching for nothing.
3. A filter the API refuses is reported as the refusal it is, with the field it names marked, instead
   of being silently dropped, so the reversed-range rules of `specs/04` are visible to the visitor.
4. Results are rendered in the order the API returns them — soonest first — and the client never
   re-sorts, because the order is part of the contract.
5. Each card presents the event's own data: its name, venue, category treatment, start date and time
   in the viewer's local zone, its price, and how many seats are left.
6. A card's booking control is offered while an event can be booked, and is disabled with the reason
   stated in text once it cannot be: every seat is taken, or the event has started — read at the same
   instant the API refuses a booking at, so the card never disagrees with the answer it would get.
   The API's `INSUFFICIENT_SEATS` and `EVENT_ALREADY_STARTED` answers remain the authority.
7. Zero matches is an empty state, never an error (`specs/04`): it says which filters produced it and
   offers to clear them.

### Booking

1. The booking modal opens from an event card and asks for one thing: a whole number of tickets.
2. The control allows a whole number of at least 1, bounded by the seats the event has available, and
   the bound is shown rather than guessed at.
3. The modal previews the total for the chosen count in rupees, from the unit price the event carries
   and the count, and it does that arithmetic in exact hundredths rather than in floating point.
4. The preview is a courtesy: once the booking exists, the total the API returned is what is shown,
   and that is the number a receipt would state.
5. A successful booking is confirmed in the modal with its ticket count and total, and the event's
   remaining seats are updated from that answer, so the list cannot keep showing seats that are gone.
6. A refused booking leaves the modal open with the API's own message, so the visitor can adjust the
   count and try again instead of losing what they typed.
7. Closing the modal discards an unfinished booking: nothing is written before the request is sent.

### My Bookings

1. The page lists the caller's own bookings, most recently booked first, in the order the API returns
   them.
2. Each entry states the event summary, the ticket count, the total paid, when it was booked, and its
   status as text — a cancelled booking is shown as cancelled, never hidden (`specs/05`).
3. A cancel action is offered only while cancelling is still possible — the booking is `CONFIRMED` and
   its event has not started — and it asks for confirmation before it acts.
4. After cancelling, the entry shows its new status and the event's seats are refreshed, because a
   rule the API has applied is a fact the UI must not keep showing wrongly.
5. The empty case is a friendly empty state pointing back at the dashboard, not a blank page.

### Admin screens

1. The admin event list shows the manageable events with their codes, seat counters and status, and
   carries the actions for an event: edit, add seats, cancel.
2. Creating and editing use one form shape over the field set `specs/03` defines; capacity is absent
   from the edit form, because seats change only through add seats.
3. A field the API refuses is marked with the API's own message, and a duplicate event code — the one
   refusal a form cannot anticipate — is shown against the code field rather than as a general error.
4. Adding seats asks for a whole number of at least 1 and outlines the capacity it will produce, since
   the answer raises the counter.
5. Cancelling an event asks for confirmation that names the event and warns that the confirmed
   bookings it had sold will be cancelled with it.
6. Every successful write refreshes the lists it affects, so the admin sees the new or changed event
   without reloading the page.

## Design foundation

The SPA is light-first with one deliberate dark moment, aimed at someone browsing events in their
spare time rather than at an operator watching a dashboard: a warm, contemporary editorial page, with
event-night energy where it counts. The foundation is declared once, so a screen composes it instead
of inventing a look of its own.

### Visual direction

- A warm neutral page rather than the usual cool grey-blue, so cards and type sit on something with
  temperature.
- Strong, near-black typography at a comfortable size, with confident headings and a generous measure.
- One coral-orange primary carries every action of importance: the primary button, the active filter,
  the price emphasis and the focus ring. It is used sparingly, so it stays a signal rather than a wash.
- Complementary colours are few and subdued: a deep ink tone for the dark band and the most important
  headings, and the four category accents below. Nothing else competes for attention.
- Subtle borders and soft, low shadows instead of heavy chrome; corners are gently rounded, and the
  radius is a token rather than a per-screen improvisation.
- Deliberately avoided: layered or neon gradients, everything shaped like a pill, glass panels, the
  interchangeable furniture of a generic admin dashboard, and a page so bare it reads as unfinished.

### The dark hero band

The dashboard opens on a dark, high-contrast band that carries the product's character: the product
name, one line about what the visitor can do here, the entry point to search, and a generated visual
motif. It is the only place the dark surface appears — that is what makes it feel like event night
rather than a theme — and no toggle switches the rest of the application.

### Colour roles

Every colour is declared once as a role, and a component names the role rather than a hue, so the
palette can be adjusted in one place:

| Role group | Carries |
| --- | --- |
| Surfaces | page, raised card, sunken field, and the dark band |
| Text | heading, body, muted, text on the dark band, text on the primary |
| Lines | the hairline border, and a stronger border for focus and emphasis |
| Primary | the single accent, its hover and pressed states, its soft tint for selected states |
| Category | four accents, one per category, each with a soft tint for badges |
| Status | confirmed/success, warning, danger, cancelled — always paired with words, never colour alone |

### Typography, spacing and surfaces

- A small, fixed type scale: a display step for the hero and page titles, a heading step, a body step,
  and a small step for metadata such as dates and seat counts.
- Body text stays on the platform's own UI stack. No third-party font is fetched, so the bundle keeps
  no external dependency and makes no request of its own; adding a webfont later is a dependency
  decision to be agreed before it is taken.
- Spacing follows one rhythm derived from a single step, with generous whitespace around content and a
  comfortable density inside a card. Nothing is spaced by eye, screen by screen.
- At most two elevation levels — a resting card and an overlay — so a raised surface means something.

### Shared components

One small set, each with its states settled once, keeps the screens consistent: a button (primary,
secondary, ghost and destructive, with disabled and busy states), a text input and a select with a
label and an inline message, a field wrapper that ties a message to its input, a card, a badge for
status and for category, a modal used for booking and for confirmations, one inline notice for whatever
the app has to say — a cleared session, a refused action, a filter the API rejected — a skeleton, an
empty state, an error state with a retry, and the application header that holds the navigation and the
session controls. A page renders its own title inside the layout rather than introducing a second
header component.

### Category treatments

Each of the four categories has its own treatment — a distinct combination of accent, gradient and a
simple geometric motif — and the four stay visibly related to one another, so a card is recognisable
at a glance without a photograph. The treatments live in one map, so a category is described once and
used by the card, the badge and the modal header alike. No external image is ever loaded.

### Layout and navigation

- Mobile first: one column of cards on a phone and a grid as the viewport grows, with the filter bar
  collapsing into a panel on small screens.
- The application header carries the product name, the primary destinations and the session controls;
  the admin entries appear for an admin only.
- The dashboard reads as an editorial page — hero, then filter bar, then grid — rather than a toolbar
  above a table.

### Accessibility

Labels are tied to their inputs and a message is announced with the field it belongs to; a modal moves
focus into itself, closes on Escape and hands focus back to whatever opened it; focus is always
visible, using the primary accent; status is never signalled by colour alone; and the contrast of the
dark band, and of text on the accent, is checked rather than assumed.

## Data layer and caching

The app groups by role, as `project-context.md` records, and the data layer has one home per job so a
screen composes it rather than reaching past it:

| Home | Holds |
| --- | --- |
| `src/api/` | the one request module (URL, token, envelope, typed error) and one module per resource |
| `src/types/` | the contract types the client reads, so a response is typed where it arrives |
| `src/hooks/` | one hook per read and per write; the only place the cache is touched |
| `src/context/` | the session — the token, the user copy it renders from, signing in and out, restoring on load |
| `src/lib/` | display helpers: money, dates, and the shape checks the forms use |
| `src/components/` | the shared set above, the route guards, and the layouts the header belongs to |
| `src/pages/` | one screen per route in the table above, composing hooks and components only |

### Query keys

Three kinds of server state, each with a key of its own so a change can be aimed at exactly what moved.
The session is deliberately not among them: it is what the app holds rather than something it fetches,
so it belongs to the session and not to the cache.

| Key | Holds |
| --- | --- |
| the upcoming list | `GET /api/events` — no parameters, as `specs/03` defines it |
| a search result | the filter object the search was made with, so each set of filters caches separately |
| my bookings | the caller's own bookings, in the API's order |

### Invalidation

A write states which keys it refreshes, so no screen has to guess whether its data is still true:

| Write | Refreshes |
| --- | --- |
| Booking tickets | the event lists, so the seats left on every card are current, and my bookings |
| Cancelling a booking | my bookings, and the event lists, because the seats came back |
| Adding seats | the event lists |
| Creating or updating an event | the event lists |
| Cancelling an event | the event lists and my bookings — the cascade in `specs/05` cancels the bookings the event had sold |

Signing in or out is not an invalidation but a reset: the session is replaced and the cached data is
cleared outright.

### Cache rules

1. A write refetches what it invalidated rather than patching the cache by hand, because the server's
   answer is the only description of the new state.
2. Seat counters are never adjusted locally: an optimistic decrement is exactly what a stale cache
   would show wrongly after a race the API refuses, so the count always comes from an answer or a
   refetch.
3. Clearing the cached data on signing in or out is what stops a second visitor on the same browser
   from reading the first one's bookings.
4. The same read is shared: several cards asking for the same list share one request and one cache
   entry, so the dashboard is one call however many cards it renders.

## Feedback and states

A screen always says what it is doing when it is not showing content, and the vocabulary is shared
rather than reinvented per screen:

| State | What the visitor sees |
| --- | --- |
| Loading | skeletons shaped like the content — a grid loads as placeholder cards, never a bare spinner over an empty page |
| Empty | a friendly sentence, what to do next, and for a filtered list a way to clear the filters |
| Error | the API's own message with a retry; a request that never reached the API says so in the same shape |
| Invalid input | the API's `details` attached to the fields they name, and a summary when several fields are involved |
| Busy | the control that started the work is disabled and shows that it is working, so a double submit cannot be mistaken for a second action |
| Success | a brief confirmation, with the change already visible in the list behind it |
| Refused | the API's message where the action was attempted — the modal, the form — so the visitor keeps what they typed |
| Not found | a page that says so and offers the way back to the dashboard |

A `401` arriving at any moment clears the session and returns the visitor to login, whatever screen
they were on; a `403` is shown where the action was attempted and leaves the session alone.

## Business rules

1. **The API is the authority.** The SPA never decides whether a booking is allowed, whether a code is
   taken, whether an event has started or whether a seat remains, and it never reports a request as
   succeeded because it looked likely to succeed.
2. **The client checks shape, not policy.** Form validation covers what the visitor typed — a required
   field, an address shaped like an email, a password of at least eight characters, a whole number of
   at least one, a positive price — and nothing else. The server's `details` are shown exactly as they
   arrive and always win, including when they contradict a check the client made.
3. **Money is arithmetic on hundredths.** Prices are displayed as Indian rupees (₹), with the digit
   grouping an Indian reader expects, and the only amount the client calculates is the booking
   preview: the unit price multiplied by a ticket count in exact hundredths, never in floating point.
   The total the API returns for a booking is what is displayed afterwards, and the client never
   recomputes it.
4. **Time is the server's.** The client never decides that an event has started, or that one instant
   is past another: it renders the state the API sent, and it disables a control only where the API's
   answer is already known — sold out, or a start date already behind us. Timestamps are displayed in
   the viewer's own zone for readability and are never compared locally.
5. **A token is the only statement of identity.** Nothing the browser stores besides the token tells the
   API who is calling: the stored user is a rendering copy that fills in a navigation entry or a
   greeting, and no guard, request or visibility rule is settled by asking it what the caller may do.
   The API reads the role from the token on every protected call, which is what keeps the copy a
   convenience rather than a permission.
6. **One place makes a request, one place holds server state.** A component names no URL and keeps no
   copy of server data; it reads what a hook gives it and asks a hook to change something.
7. **Hiding is not protecting.** A navigation entry or a control hidden from a role is a convenience;
   the route guard is what keeps an unauthorised visitor off a screen, and the API is what keeps them
   out of the data.
8. **A refused request changes nothing it did not cause.** A failed write leaves the lists as they were
   and reports the refusal; only a success refreshes them.

## Edge cases

- A visitor with no stored token opening `/bookings` → sent to login, and returned to `/bookings`
  after signing in.
- Registering a new account → the account is created, the form signs it in over the existing login
  endpoint with the credentials it still holds, and the visitor lands on the dashboard signed in; a
  registration the API refuses leaves the visitor on the form with its message.
- A token that expired between two visits → the first request answers `401`, the session is cleared,
  and the visitor sees the login screen with a notice rather than an error page.
- A signed-in normal user opening `/admin/events` → sent to the dashboard with a notice that the
  screen is for admins, while the session stays.
- A guest opening an unknown route → the not-found screen, with a way back to login.
- A search whose filters match nothing → an empty state naming the filters, not an error.
- A reversed date range in the filter bar → the refusal `specs/04` names, shown against the closing
  bound rather than as a general failure.
- A sold-out event → its card says so and the booking control is disabled with the reason in text,
  while the API's `INSUFFICIENT_SEATS` remains what a request for the last seat receives.
- An event that starts between the page loading and the booking → the modal stays open with the API's
  `EVENT_ALREADY_STARTED` message, and the list is refreshed so the card corrects itself.
- Two visitors booking the last seat at the same moment → the losing modal keeps the API's
  `INSUFFICIENT_SEATS` message, and the next refresh shows the seats that are actually left.
- A booking cancelled in another tab → the next refresh of My Bookings shows it cancelled; the client
  never assumes its earlier view is still true.
- An event cancelled by an admin → it leaves the dashboard on the next refresh, and a booking the
  visitor held for it appears cancelled in My Bookings, as the cascade in `specs/05` states.
- A duplicate event code typed into the admin form → the message against the code field, with the
  rest of the form preserved.
- Adding seats where the resulting capacity exceeds what the column holds → the 400 the API returns,
  shown against the seats field.
- The API unreachable → the error state with a retry, rather than a blank page or a skeleton that
  never resolves.
- A page load with a stored token → the session is restored from local storage with no request, and the
  copy fills in the header and the navigation at once; the first protected response is what corrects the
  session if the token is no longer good.
- A restored copy of the user that disagrees with the token → nothing branches on it: the API's answer
  stands, and the next `401` clears the copy and the token together.

## Testing

- The suite is Vitest with React Testing Library and the user-event helpers, with the mock server in
  `src/test/mocks` describing the endpoints a suite exercises, built on the same contract types, so a
  handler cannot drift from the specs.
- Suites are co-located with what they describe, as Phase 0 established, and they assert what a
  visitor sees and does — the heading, the message, the disabled control, the list after a write —
  rather than a component's internals.
- A suite never reaches the real API: the mock server already fails a test on an unhandled request,
  which is what keeps a handler honest.
- The cases worth writing are the ones with something of their own to say: a screen's loading, empty,
  error and content states, and the two rules a small mutation could break — the seats a card shows
  after a booking, and the refusal that leaves the modal open with the visitor's input intact.
- End-to-end tests stay out: `tasks.md` records one or two Playwright flows as optional, the API's own
  suite covers the rules, and this suite covers the screens.

## Considerations

- **A modal, not a details route.** The card already carries everything a visitor needs in order to
  decide, so a details page would be a second place to keep the same event contract in step.
- **One token, no renewal flow.** `specs/02` issues a single access token, so the client keeps exactly
  that and lets an expiry look like a signed-out session rather than inventing a refresh the API does
  not offer.
- **No "who am I" call.** The API verifies a token without reading an account row, so nothing can answer
  which user a token belongs to; the login answer is kept as the rendering copy instead. The
  alternative — decoding the token in the browser to re-derive its id and role — would parse a format
  the API owns and still could not produce a name, so it buys less for more.
- **Generated visuals, no images.** The category treatments and the hero motif are drawn from the
  design tokens, so the bundle carries no assets, makes no external request, cannot show a broken
  image, and the assessment runs offline.
- **Exact hundredths for the preview.** Money is stored as a two-decimal amount, so the preview
  multiplies whole hundredths; a float product would show a total the API would never return.
- **Seats are never adjusted locally.** The guarded decrement in `specs/05` exists because two requests
  can race for the same seat, so the client shows the number it was told, not the one it expected.
- **One dark surface.** The hero band is a design decision rather than a theme: a toggle would double
  the work of every screen that follows for a requirement the assessment does not make.

## Dependencies

- Needs the conventions and error codes of `specs/00`, the entities of `specs/01`, the session rules of
  `specs/02`, and the endpoints of `specs/03`–`05`. The decisions this spec rests on — TanStack Query
  with `react-router-dom`, Tailwind v4, generated category visuals, and one access token kept in
  `localStorage` — are recorded in `project-context.md`.
- `VITE_API_BASE_URL` is the only environment variable the SPA reads, and the API must be reachable at
  it.
- Phases 7–9 build the dashboard, search, booking and admin screens on this spec. A change to the
  response envelope, to an error code or to a contract reaches `src/api/`, `src/types/` and this spec
  together, as `specs/00` requires.
