# 03 — Events

**Status:** agreed · **Owns:** event creation, listing, updating and logical deletion.

## Purpose

Let admins publish and maintain events, and let every signed-in user see what is coming up.

## Scope

**In:** create, list, update and cancel events, plus the unique event code rule.
**Out:** event artwork (cards use generated, category-based visuals), recurring events, seating
charts, publishing workflow, reactivating a cancelled event. Seat top-ups live in
`specs/05-bookings.md`.

## Endpoints

| Method | Path | Access | Request body | Success | Failure |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/events` | admin | `eventCode`, `name`, `venue`, `category`, `startsAt`, `ticketPrice`, `totalSeats` | 201 `data.event` | 400 `VALIDATION_ERROR`, 409 `EVENT_CODE_TAKEN` |
| GET | `/api/events` | user, admin | — | 200 `data.events` | 401 `UNAUTHENTICATED` |
| PUT | `/api/events/:id` | admin | same fields as create, minus `totalSeats` | 200 `data.event` | 400, 404 `NOT_FOUND`, 409 `EVENT_CODE_TAKEN` / `EVENT_CANCELLED` |
| DELETE | `/api/events/:id` | admin | — | 200 `data.event` (now `CANCELLED`) | 404 `NOT_FOUND`, 409 `EVENT_CANCELLED` |

## Behaviour

**Create**
1. Validate every field (`specs/01-data-model.md` defines the rules) and reject unknown fields.
2. Normalise `eventCode` by trimming and upper-casing it, then reject a code already in use.
3. Store the event as `ACTIVE`, with `seatsAvailable` equal to `totalSeats` — an event never starts
   partially sold.
4. Return the created event.

**List**
1. Return only `ACTIVE` events whose `startsAt` is now or later.
2. Order by `startsAt` ascending, so the soonest event is first.
3. Available to any signed-in user, admins included. Cancelled and already-started events are absent.

**Update**
1. Admin only; the event must exist and must still be `ACTIVE`.
2. The body fully replaces the editable fields: `eventCode`, `name`, `venue`, `category`, `startsAt`,
   `ticketPrice`. Capacity is deliberately not editable here — seats change only through
   `POST /api/events/:id/add-seats` (`specs/05-bookings.md`), which keeps one path for seat changes.
3. A code already belonging to a *different* event is rejected; an event keeping its own code is fine.
4. Return the updated event.

**Cancel (logical delete)**
1. Admin only; the event must exist and must still be `ACTIVE`.
2. Set `status = CANCELLED` and stamp `cancelledAt`; nothing is removed from the database.
3. Confirmed bookings for that event become `CANCELLED`, keeping their prices and ticket counts
   (the cascade is specified and tested in `specs/05-bookings.md`).
4. Return the cancelled event. Cancelling an already-cancelled event is rejected, not repeated.

## Business rules

1. Event codes are unique across all events, cancelled ones included, compared
   case-insensitively after normalisation.
2. A past `startsAt` is accepted when creating or updating an event — nothing forbids it — but such an
   event never appears in the upcoming list and can never be booked.
3. `ticketPrice` must be greater than zero and `totalSeats` a whole number of at least 1.
4. Reading the list needs authentication only; writing needs `ADMIN`.
5. Cancelled events are invisible in listings and search, unbookable, and cannot be updated or topped
   up. Cancellation is terminal; there is no reactivation endpoint.
6. A request that fails validation or a rule changes nothing.

## Edge cases

- No token → 401; a `USER` token on a write → 403 and no change.
- A duplicate code differing only in case or whitespace → 409, and no event is created.
- A code colliding on update → 409, and the event is left unchanged.
- `PUT` with the event's own unchanged code → accepted.
- `PUT` or `add-seats` on a cancelled event → 409 `EVENT_CANCELLED`.
- An id that is not a UUID is bad input rather than a missing event → 400 `VALIDATION_ERROR`, because
  `specs/00` rule 1 validates path parameters like any other input.
- Unknown id on `PUT`/`DELETE` → 404 `NOT_FOUND`.
- `DELETE` twice → the second attempt returns 409 `EVENT_CANCELLED`.
- `totalSeats` sent to `PUT` → 400, because capacity is changed via add-seats only.
- Editing a price after bookings exist → those bookings keep the total price they were sold at.

## Considerations

`GET /api/events` is intentionally "upcoming and active" for every role, which means an event that has
started is not listed and cannot be managed through the UI without its id. An admin-only
`?includePast=true` flag is recorded as an optional enhancement in `tasks.md` and is not part of this
spec.

## Dependencies

- Needs the `Event` entity and the `User` role from `specs/01-data-model.md` and the middleware from
  `specs/02-authentication.md`.
- `specs/04-event-search.md` reads the same rows with richer filters; `specs/05-bookings.md` owns seat
  accounting, booking rejection on cancelled events, and the cancellation cascade.
- The frontend dashboard and the admin event screens depend on the behaviour above.
