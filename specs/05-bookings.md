# 05 — Bookings

**Status:** agreed · **Owns:** booking tickets, viewing own bookings, cancelling, adding seats, and
the event-cancellation cascade.

## Purpose

Turn interest into a confirmed booking while guaranteeing that seats are never oversold and that
every booking is a faithful, cancellable record.

## Scope

**In:** `POST /api/events/:id/book`, `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`,
`POST /api/events/:id/add-seats`, and the cascade when an admin cancels an event.
**Out:** payments and refunds, ticket files or QR codes, seat selection, waitlists, transferring a
booking to another user, admin views of other users' bookings.

## Endpoints

| Method | Path | Access | Body | Success | Failure |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/events/:id/book` | user, admin | `tickets` | 201 `data.booking` | 400 `VALIDATION_ERROR`, 404 `NOT_FOUND`, 409 `INSUFFICIENT_SEATS` / `EVENT_ALREADY_STARTED` / `EVENT_CANCELLED` |
| GET | `/api/bookings/me` | user, admin | — | 200 `data.bookings` | 401 `UNAUTHENTICATED` |
| POST | `/api/bookings/:id/cancel` | booking owner | — | 200 `data.booking` | 403 `FORBIDDEN`, 404 `NOT_FOUND`, 409 `BOOKING_ALREADY_CANCELLED` / `EVENT_ALREADY_STARTED` |
| POST | `/api/events/:id/add-seats` | admin | `seats` | 200 `data.event` | 400, 404 `NOT_FOUND`, 409 `EVENT_CANCELLED` |

A booking in a response carries `id`, `tickets`, `totalPrice`, `bookedAt`, `status`, plus an event
summary (`id`, `eventCode`, `name`, `venue`, `startsAt`, `category`) and the booker's `userId`.

## Behaviour

**Booking**
1. The caller must be authenticated; any signed-in user may book, admins included.
2. The event must exist, be `ACTIVE`, and start in the future.
3. `tickets` must be a whole number of at least 1 and at most `seatsAvailable`.
4. `totalPrice` is the event's ticket price at this moment multiplied by `tickets`.
5. Store the booking as `CONFIRMED` with a server-set `bookedAt`, and decrease `seatsAvailable` by
   `tickets` in the same transaction.

**My bookings**
1. Return only the caller's own bookings, most recently booked first.
2. Cancelled bookings stay in the list with `status: CANCELLED`, so history is never hidden.

**Cancellation**
1. Only the user who made the booking may cancel it; anyone else receives 403.
2. The booking must still be `CONFIRMED`, and its event must not have started.
3. Mark the booking `CANCELLED`, stamp `cancelledAt`, and return its tickets to `seatsAvailable`
   in the same transaction. `totalSeats` is unchanged.

**Adding seats**
1. Admin only. `seats` must be a whole number of at least 1.
2. Raise `totalSeats` and `seatsAvailable` by the same amount, reopening that many seats.
3. Rejected while the event is cancelled.

**Event cancellation cascade**
1. When an admin cancels an event (`specs/03-events.md`), every `CONFIRMED` booking for it becomes
   `CANCELLED` with its `tickets` and `totalPrice` untouched.
2. No seats are returned, because the event is no longer bookable at all.

## Business rules

1. Seat accounting lives in exactly one place so booking, cancelling, adding seats and event
   cancellation can never drift apart.
2. A request that fails validation or a business rule changes no data — in particular, a rejected
   booking must leave `seatsAvailable` exactly as it was.
3. A booking's `totalPrice` is a snapshot and never changes afterwards, even if the event's price is
   edited later.
4. The decrement is atomic: seats are taken only if enough remain, so concurrent requests can never
   oversell an event. The losing request receives `INSUFFICIENT_SEATS`.
5. Past events cannot be booked, and bookings for events that have started cannot be cancelled.
6. A booking can be cancelled once. A cancelled booking can never become confirmed again.

## Edge cases

- `tickets` of 0, a negative number, 1.5, `"2"` or missing → 400 `VALIDATION_ERROR`, seats unchanged.
- `tickets` greater than `seatsAvailable` → 409 `INSUFFICIENT_SEATS`, no booking, seats unchanged.
- `tickets` exactly equal to `seatsAvailable` → succeeds, and the event is then sold out.
- Booking a sold-out event → 409 `INSUFFICIENT_SEATS`; the UI disables the button beforehand.
- An id that is not a UUID is bad input rather than a missing resource → 400 `VALIDATION_ERROR`,
  because `specs/00` rule 1 validates path parameters like any other input.
- Unknown event id → 404 `NOT_FOUND`; unknown booking id on cancel → 404 `NOT_FOUND`.
- No token → 401 `UNAUTHENTICATED`.
- Booking an event that already started → 409 `EVENT_ALREADY_STARTED`.
- Booking or adding seats on a cancelled event → 409 `EVENT_CANCELLED`.
- Two parallel requests for the last seats → exactly one succeeds; the other gets `INSUFFICIENT_SEATS`.
- Cancelling someone else's booking → 403 and seats unchanged.
- Cancelling twice → 409 `BOOKING_ALREADY_CANCELLED` and seats unchanged.
- Cancelling after the event started → 409 `EVENT_ALREADY_STARTED` and seats unchanged.
- Cancelling returns exactly the number of tickets originally booked.
- An admin cancelling an event with confirmed bookings → those bookings appear cancelled, with prices
  and ticket counts intact, in each owner's `GET /api/bookings/me`.
- `add-seats` with 0, a negative number or a fraction → 400 and no change.

## Considerations

Payments are out of scope: reaching `CONFIRMED` ends the flow, and money is only recorded.
Cancellation deliberately releases seats for other users rather than creating a waitlist.

## Dependencies

- Needs the `Event` and `Booking` entities (`specs/01-data-model.md`) and authentication
  (`specs/02-authentication.md`), and relies on the event lifecycle in `specs/03-events.md`.
- The frontend booking modal, the My Bookings page and the admin add-seats control depend on these
  contracts; the "Book" button is disabled when an event is sold out or has already started.
