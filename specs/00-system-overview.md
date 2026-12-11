# 00 — System Overview

**Status:** agreed · **Owns:** the conventions every other spec depends on.

## Purpose

Fix the shared vocabulary, actors and contracts of Book My Event so each feature spec can stay
short and focused on its own behaviour.

## Actors

| Actor | Credentials | Can do |
| --- | --- | --- |
| Guest | none | Register, log in |
| User | JWT, role `USER` | Browse and search events, book tickets, view and cancel own bookings |
| Admin | JWT, role `ADMIN` | Everything a user can do, plus create/update/cancel events and add seats |

## Application shape

- A REST API served under `/api`, and one React single-page application as its client.
- Backend is modular by feature — `auth`, `events`, `bookings` — each split into
  routes → controller → service → repository. Business rules live in services; data access lives in
  repositories.
- Frontend is a client-side SPA and holds no business rules. Anything that protects data (seat
  limits, ownership, unique codes, past-event rules) is enforced by the API.

## Authentication and authorisation

- Token-based authentication (JWT). Logging in returns a signed token.
- Protected endpoints require `Authorization: Bearer <token>`.
- Admin-only endpoints require a valid token whose role is `ADMIN`.
- A single access token is issued; there are no refresh tokens. Expiry is environment-configured.
- Passwords are stored only as a strong hash and never appear in any response.

## API conventions

| Aspect | Convention |
| --- | --- |
| Base path | `/api`, JSON request and response bodies |
| Success | `{ "success": true, "data": { "<name>": <object or array> } }` |
| Failure | `{ "success": false, "error": { "code", "message", "details"? } }` |
| Collections | always named inside `data` (e.g. `data.events`), never a bare array |
| `code` | stable machine-readable string that clients may branch on |
| `message` | human-readable and safe to show in the UI |
| `details` | optional; validation failures only, as `{ field, message }` entries |
| `meta` | reserved for pagination and currently unused (pagination is not required) |
| Timestamps | stored in UTC and returned as ISO-8601 strings |
| Money | see `specs/01-data-model.md` |

HTTP status codes carry meaning: 200/201 success, 400 invalid input or a violated rule, 401 not
authenticated, 403 authenticated but not allowed, 404 unknown resource, 409 conflict with the
current state, 500 unexpected failure.

## Error code catalogue

| HTTP | Code | Meaning |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | malformed, missing or invalid input (includes `details`) |
| 401 | `UNAUTHENTICATED` | missing, malformed or expired token |
| 401 | `INVALID_CREDENTIALS` | email and password do not match |
| 403 | `FORBIDDEN` | admin-only action by a normal user; cancelling another user's booking |
| 404 | `NOT_FOUND` | unknown event or booking |
| 409 | `EMAIL_ALREADY_REGISTERED` | registering with an email that already exists |
| 409 | `EVENT_CODE_TAKEN` | duplicate event code on create or update |
| 409 | `EVENT_CANCELLED` | booking, updating, adding seats to, or re-cancelling a cancelled event |
| 409 | `EVENT_ALREADY_STARTED` | booking a past event; cancelling after the event has started |
| 409 | `INSUFFICIENT_SEATS` | requested tickets exceed seats available (sold out included) |
| 409 | `BOOKING_ALREADY_CANCELLED` | cancelling a booking that is already cancelled |
| 500 | `INTERNAL_ERROR` | unexpected failure; never leaks internals |

## Cross-cutting rules

1. All request input (body, path parameters, query) is validated before it reaches a controller;
   failures return 400 `VALIDATION_ERROR`.
2. A request that violates a business rule changes no data.
3. Every "now" comparison for dates happens server-side, in UTC.
4. Unknown routes return 404; unexpected errors return 500 `INTERNAL_ERROR` with no stack trace or
   database message.
5. Responses never include password hashes or internal fields outside the contract.
6. Unknown or unexpected request fields are rejected with 400 `VALIDATION_ERROR` rather than ignored,
   so client mistakes stay visible instead of being silently dropped.

## Dependencies

Every other spec depends on this one. A change here affects the whole API, so it must be reflected
in `specs/*`, `project-context.md` and the frontend API client.
