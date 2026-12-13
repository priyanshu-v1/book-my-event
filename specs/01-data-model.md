# 01 — Data Model

**Status:** agreed · **Owns:** entities, constraints, and the invariants the database guarantees.

## Purpose

Describe the persistent shape of Book My Event and the rules that must hold in storage independently
of any endpoint. Feature specs refer to these entities instead of redefining them.

## Entities

### User

| Field | Type | Rules |
| --- | --- | --- |
| `id` | UUID | primary key |
| `name` | text | required, trimmed, 1–120 characters |
| `email` | text | required, unique, stored lower-cased and trimmed |
| `passwordHash` | text | required, never returned by the API |
| `role` | `Role` | `USER` or `ADMIN`, defaults to `USER` |
| `createdAt` / `updatedAt` | timestamp | UTC |

### Event

| Field | Type | Rules |
| --- | --- | --- |
| `id` | UUID | primary key |
| `eventCode` | text | required, unique, trimmed and upper-cased, 3–30 characters |
| `name` | text | required, trimmed, 1–120 characters |
| `venue` | text | required, trimmed, 1–160 characters |
| `category` | `Category` | concert, conference, sports or theatre |
| `startsAt` | timestamp | required, a UTC instant |
| `ticketPrice` | decimal(10,2) | required, greater than 0 |
| `totalSeats` | integer | required, at least 1 — capacity |
| `seatsAvailable` | integer | required, 0 ≤ available ≤ total |
| `status` | `EventStatus` | `ACTIVE` or `CANCELLED` |
| `cancelledAt` | timestamp, nullable | set when the event is cancelled |
| `createdAt` / `updatedAt` | timestamp | UTC |

### Booking

| Field | Type | Rules |
| --- | --- | --- |
| `id` | UUID | primary key |
| `userId` | UUID | required, references the user who booked |
| `eventId` | UUID | required, references the booked event |
| `tickets` | integer | required, at least 1 |
| `totalPrice` | decimal(10,2) | required; ticket price at booking time × tickets |
| `bookedAt` | timestamp | required, set by the server |
| `status` | `BookingStatus` | `CONFIRMED` or `CANCELLED` |
| `cancelledAt` | timestamp, nullable | set when the booking is cancelled |
| `createdAt` / `updatedAt` | timestamp | UTC |

A user may hold several bookings for the same event; each is its own record.

## Enums

- `Role`: `USER`, `ADMIN`
- `Category`: `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`
- `EventStatus`: `ACTIVE`, `CANCELLED`
- `BookingStatus`: `CONFIRMED`, `CANCELLED`

`Category` is a deliberate closed set of the categories named in the assessment; extending it later
requires a migration.

## Invariants enforced by the database

| Invariant | Enforcement |
| --- | --- |
| No two events share an event code | unique index on `eventCode` |
| No two users share an email | unique index on `email` |
| Available seats can never be negative | `CHECK (seats_available >= 0)` |
| Available seats can never exceed capacity | `CHECK (seats_available <= total_seats)` |
| Capacity is at least one seat | `CHECK (total_seats >= 1)` |
| Ticket price is positive | `CHECK (ticket_price > 0)` |
| A booking is for at least one ticket | `CHECK (tickets >= 1)` |
| Bookings always reference a real user and event | foreign keys |

Enforcing these in the database means a bug in a service cannot silently corrupt data. Tests assert
them directly as well as through the API.

## Status lifecycles

- **Event:** `ACTIVE` → `CANCELLED`, one-way. There is no reactivation endpoint.
- **Booking:** `CONFIRMED` → `CANCELLED`, one-way. Reached either by the booking's owner cancelling
  it or by an admin cancelling the event it belongs to.

## Logical deletion

Events are never physically removed. `DELETE /api/events/:id` (see `specs/03-events.md`) sets
`status = CANCELLED` and stamps `cancelledAt`. Reasoning: the assessment requires booking records to
be preserved with a status, so physically deleting an event would erase the history that references
it — a cancelled event is the honest record of "this event was withdrawn". Consequences:

1. Cancelled events disappear from listings and search, and cannot be booked, updated or topped up.
2. A cancelled event's code stays reserved, keeping event codes unique across all history.
3. Bookings of a cancelled event become `CANCELLED` and stay visible in the owner's booking list.

## Seat accounting model

- `totalSeats` is capacity; `seatsAvailable` is what can still be booked.
- Booking tickets decrements `seatsAvailable` only.
- A user cancelling their booking returns its tickets to `seatsAvailable` only.
- Adding seats raises both counters by the same amount.
- Cancelling an event changes no counter — the event is no longer bookable at all.

## Money and time

- **Money:** stored as `DECIMAL(10,2)`, calculated in decimal arithmetic (never floating point), and
  returned as two-decimal JSON numbers. `totalPrice` is a snapshot: later edits to an event's price
  never change an existing booking.
- **Time:** stored in UTC, compared server-side against the current UTC instant, and returned as
  ISO-8601 strings. A "no past events" check therefore cannot be faked by a client clock.

## Indexes

`event_code` (unique) and `email` (unique), plus `starts_at`, `category` and `name` on events, and
`user_id` and `event_id` on bookings. These support listing order, search filters and looking up a
user's bookings.

## Seeding

One seed script creates the initial admin from the `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`
environment variables, and one demo normal user from `USER_NAME`, `USER_EMAIL` and `USER_PASSWORD`;
both passwords are hashed exactly like a registered account's. It must be idempotent (safe to run
repeatedly), must never contain a hardcoded credential, and is the only way an admin account is
created. An account that already holds the admin email is reused and never recreated: each run
refreshes its password from `ADMIN_PASSWORD` and leaves its name and every other detail as they
stand, and the seed refuses to run when that email belongs to a non-admin account. The demo user
exists so a seeded database can be used end to end without registering first;
every other account registers through the API.

## Dependencies

API behaviour is specified in `specs/02`–`05`; frontend types mirror these entities. Any change to an
entity, enum or invariant must be reflected in the specs that describe it and in the frontend client.

