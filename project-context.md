# Book My Event — Project Context

> Read this file, `tasks.md`, and the relevant spec in `specs/` at the start of every session.
> Keep this file short. Update `tasks.md` as work progresses, not this file.

## Overview

Full-stack Event Ticket Booking System built as an Incubyte internship take-home assessment
(TDD kata). Guests browse and register; registered users book and cancel tickets; admins manage
events and seats. Nothing beyond the assessment is in scope.

## Technology stack

| Area | Choice |
| --- | --- |
| Backend | Node.js, Express, TypeScript, JWT, zod |
| Database | PostgreSQL via Prisma ORM + Prisma migrations |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend testing | Vitest + Supertest against a real PostgreSQL test database |
| Frontend testing | Vitest + React Testing Library + MSW |

Runtime: Node.js 24.15 or newer. Every package declares the same `engines.node`, and CI runs Node 24.

Tooling: VS Code, Cline (OpenRouter, DeepSeek V4.1 Flash), codebase-memory-mcp for code navigation.

## Repository layout (monorepo: two independent packages + a thin root task runner)

```
book-my-event/
├── specs/               feature specifications (read before building a feature)
├── prompts/             raw, unedited AI conversation history
├── docs/                screenshots/ and test-report.md
├── scripts/             local infrastructure (PostgreSQL first-boot script)
├── .github/workflows/   CI per app: backend (PostgreSQL, Prisma, tests, lint, build) and frontend (typecheck, lint, tests, build)
├── tasks.md             task tracker
├── project-context.md   this file
├── package.json         thin root task runner, not a workspace root (decision 7)
├── compose.yaml         local PostgreSQL 16 container
├── .env.example         master environment reference
├── backend/             Express + TypeScript API
└── frontend/            React SPA
```

`backend/` and `frontend/` are each a self-contained npm project — own `package.json`, own
`package-lock.json`, own `node_modules` — so either one can be installed, built, deployed and hosted
on its own. The root `package.json` only orchestrates them, delegating with
`npm --prefix backend|frontend` (and `concurrently` for `npm run dev`); `workspaces` is deliberately
absent so npm never hoists dependencies to the root or keeps the lockfile away from the app that is
being deployed.

Backend is module-per-feature: `src/modules/<feature>/{routes,controller,service,repository,schema}.ts`
with `auth`, `events` and `bookings` as the only features, and a feature may add files of its own
beside those five (auth has `password.ts`, `token.ts`, `middleware.ts` and `express.d.ts`; bookings
has `seats.ts`, the one place a seat counter moves).
`src/app.ts` builds the Express app and `src/server.ts` only listens, so Supertest tests need no
port. Two folders hold code that is not a feature: `src/errors/app-error.ts` is the error vocabulary
— every code with the status it is reported with, and the `AppError` a service throws — and
`src/http/` holds the transport pieces no feature owns: the response envelope (`successBody`,
`failureBody`, `sendSuccess`, `sendSuccessData`), `validate` (request input checked before a
controller sees it) and the two handlers `createApp()` mounts after every router. Prisma is
configured by
`prisma.config.ts`, which takes the connection URL from the validated environment; the schema,
migrations and seed script live in `backend/prisma/`, `src/database/prisma.ts` holds the client
singleton (`@prisma/adapter-pg`), and the generated client under `src/generated/` is the only
generated code in the tree — not committed, rebuilt with `npm run generate`.

Frontend groups by role: `src/api/`, `src/context/`, `src/hooks/`, `src/components/`, `src/pages/`,
`src/lib/`, `src/types/`, with `src/test/` holding the shared harness (the jest-dom matchers and the
MSW mock server). One `vite.config.ts` serves the build and the suite: the React and Tailwind v4
plugins plus a jsdom test block whose files are the tests co-located under `src`.

Deliberately absent: memory bank, shared-types package, DI container, microservices, npm workspaces
(see decision 7), pattern layering for its own sake.

## Key architectural decisions

1. **PostgreSQL is mandatory** (no in-memory DB). Docker Compose runs it locally; a hosted instance
   is adopted by changing `DATABASE_URL` / `TEST_DATABASE_URL` only.
2. **Prisma** is the only data-access layer; migrations are the single source of truth for schema.
   Database-level constraints (unique event code, unique email, CHECKs) are used deliberately so the
   rules are enforced and testable at the lowest level.
3. **Seat model**: `totalSeats` is capacity, `seatsAvailable` is bookable seats. Booking decrements
   available atomically (guarded update, impossible to oversell); a user cancellation returns tickets
   to available; adding seats raises both.
4. **Event deletion is logical**: `status` moves `ACTIVE → CANCELLED` (with `cancelledAt`). Rows are
   never removed, so booking history survives; confirmed bookings of that event become `CANCELLED`,
   and event codes of cancelled events stay reserved.
5. **One response envelope** for every endpoint, success and failure alike
   (see `specs/00-system-overview.md`).
6. **No seeded credential is hardcoded.** The seed script reads the admin's credentials
   (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) and the demo user's (`USER_EMAIL` / `USER_PASSWORD`) from the
   environment; every other account registers normally.
7. **The monorepo is not an npm workspace root.** `backend/` and `frontend/` are independent npm
   projects with their own lockfile and `node_modules`, because the two are hosted separately. A root
   `package.json` exists only as a task runner that delegates with `npm --prefix backend|frontend`;
   `workspaces` is deliberately absent so npm never hoists a dependency out of the app being
   deployed, and `npm ci` inside either app finds its own lockfile.

## Development conventions

1. **Strict TDD.** Failing test first → minimum implementation → refactor, each step its own commit
   (`test:` proves Red, `feat:`/`fix:` is Green, `refactor:` is the cleanup).
2. Commit messages follow conventional commits.
3. Every AI-assisted commit ends with (note the two blank lines before the trailer):

   `Co-authored-by: Cline <205137888+cline[bot]@users.noreply.github.com>`
4. Each session's raw AI conversation is exported into `prompts/` — never edited or summarised.
5. Specs stay directional. No code, no pseudo-code, no step-by-step algorithms in `specs/`.
6. Business rules live in services, not controllers or routes. Validation happens before the
   controller. Tests assert behaviour, not implementation details.
7. Keep the implementation proportional to an internship assessment.

## Assumptions & defaults adopted

Chosen by recommendation during planning. Changing one means updating the affected spec, `tasks.md`
and this list.

1. Docker Compose (PostgreSQL 16) provides both `book_my_event` and `book_my_event_test`.
2. Test isolation: `prisma migrate deploy` against the test database, then
   `TRUNCATE ... RESTART IDENTITY CASCADE` before each test.
3. `category` is a database enum of the four assessment categories (concert, conference, sports,
   theatre).
4. `GET /api/events` returns `ACTIVE` events starting now or later, for every role. An admin
   `?includePast=true` flag is noted as optional and is **not** implemented by default.
5. Search defaults to active + upcoming; an explicit date range may surface past events.
6. Express 5, `tsx` for development, `tsc` for builds, `bcrypt` for password hashing, `jsonwebtoken`
   for tokens, one access token kept in `localStorage` and sent as a bearer token. No refresh tokens.
7. Frontend: TanStack Query + a thin typed API client, `react-router-dom` with auth/admin route
   guards, Tailwind v4, gradient/illustrated event cards instead of external image URLs, no E2E suite.
8. Work happens on one feature branch per phase (`feature/<phase>`, e.g. `feature/authentication`),
   merged into `main` by the developer once the phase is complete; commits stay small and
   conventional.
9. Money is stored `DECIMAL(10,2)`, computed with `Prisma.Decimal` server-side, and serialised as a
   JSON number with two decimals; the client never does money arithmetic. Single currency (₹ in the
   UI) with no currency column.
10. Registration collects `name`, `email`, `password`; the name is required and passwords are at
    least 8 characters.
11. `DELETE /api/events/:id` on an already-cancelled event returns 409 `EVENT_CANCELLED`.

## Commands

Confirmed in Phase 0. Every command runs from the repository root and delegates to the app that owns
it with `npm --prefix backend|frontend`; the same scripts can be run directly inside an app when
working on that app alone. Each app is installed separately (`npm --prefix backend install`,
`npm --prefix frontend install`).

| Command | Purpose |
| --- | --- |
| `npm run db:up` / `db:down` | start / stop the PostgreSQL container |
| `npm run db:setup` | generate the client, migrate both databases, seed the admin |
| `npm run migrate` | `prisma migrate dev`, then `prisma generate` |
| `npm run migrate:create` | author a migration without applying it (hand-written SQL goes here) |
| `npm run migrate:test` | apply migrations to the test database |
| `npm run seed` | create the admin account from environment variables |
| `npm run dev` | backend and frontend together |
| `npm test` | backend + frontend test suites |
| `npm run test:coverage` | test suites with coverage |
| `npm run build` / `lint` / `format` | production build, ESLint, Prettier |

## Instructions for future sessions

1. Read this file, `tasks.md`, and the spec for the feature being built.
2. Mark the feature in progress in `tasks.md`; follow Red → Green → Refactor; commit each step.
3. Update `tasks.md` when tasks complete. Only edit this file when an architectural decision changes.
4. Use codebase-memory-mcp (`search_graph`, `trace_path`, `get_code_snippet`) to navigate code once
   the repository is indexed, instead of grep.
5. A task is done only when tests pass, `tasks.md` is updated, and that session's raw conversation
   has been exported into `prompts/`.

## Current state

Phase 0 (project setup) is complete. In place: the PostgreSQL Compose service, the root task runner,
the backend scaffold, the validated environment module, the Prisma wiring (CLI config, schema with
the client generator, the singleton, and migrations run against both databases), the Vitest +
Supertest harness (serial test files, a guarded truncate before each test), the response envelope
with the error-code catalogue and the central error handler, and the frontend scaffold — Vite,
React, Tailwind v4, and Vitest with React Testing Library and MSW — with a CI job per app. Phase 1
added the `users`, `events` and `bookings` tables — snake_case, with decimal money, restricted foreign
keys and the five CHECK constraints the schema language cannot express — the idempotent admin seed that
takes its credentials from the environment, and the shared test factories. Phase 2 added
authentication: registration and login over strict zod schemas, bcrypt hashing, a stateless JWT
carrying the user id and role, the `authenticate` and `requireAdmin` guards (401 for anything wrong
with a token, 403 for a valid non-admin), `JWT_SECRET` and `JWT_EXPIRES_IN` in the validated
environment, and the shared `validate` helper and `sendSuccessData` envelope the later features build
on. Phase 3 added events: create, list, update and logical delete over strict zod schemas, the unique
event code rule spanning both write endpoints (a lost race answers the same 409), the upcoming-active
listing ordered by start date, one `assertEventActive` precondition behind the two write endpoints, and
the shared event test vocabulary in `tests/helpers/events.ts`. Phase 4 added event search:
`GET /api/events/search` over strict query readers (a trimmed non-empty fragment, the exact
category, the body's instant rule, an amount spelling that keeps `0`), a reversed range reported
against its closing bound alone, and one `eventFilterOf` query object shared by the listing and the
search — the listing being the search with no filters — run by the single `findEvents(where)` read.
Phase 5 added bookings: `POST /api/events/:id/book` books a whole number of tickets for the
caller over a strict schema, answers 201 with the booking contract (seven fields plus a nested event
summary) and takes the seats with a guarded `updateMany` in the same transaction as the insert. A
request that loses the race is therefore refused with `INSUFFICIENT_SEATS` rather than overselling,
and the race is pinned by `tests/modules/bookings/concurrency.test.ts`, which starts several
bookings together and asserts the seats sold can never exceed the seats the event had. The same
phase's `GET /api/bookings/me` lists the caller's own bookings, newest first and cancelled ones
included, and `POST /api/bookings/:id/cancel` marks one the caller made `CANCELLED` — only while it
is `CONFIRMED` and its event has not started — stamping `cancelledAt` and returning its tickets
through a guarded write in the same transaction. `POST /api/events/:id/add-seats` raises an event's
capacity and its seats available by the same amount for an admin — the one path capacity moves —
refusing a cancelled event through a status-guarded write and a capacity beyond the `int4` column as
a 400 naming `seats`. Cancelling an event cancels the bookings it had sold, in the same transaction:
the event's status moves through a status-guarded write and each booking still `CONFIRMED` becomes
`CANCELLED` at the same instant, with no seat returned. The phase's refactor then gave seat
accounting one home: `modules/bookings/seats.ts` holds `takeSeats`, `returnSeats` and `raiseSeats`,
the three statements booking, cancellation and add-seats call inside the transactions they already
owned, while event creation initialises both counters and the event-cancellation cascade moves
neither. Phase 6 (frontend foundation) is complete. In place: the design foundation — the `@theme`
tokens and the shared component set — the typed API client with the session and the three route
guards (`RequireAuth`, `RequireAdmin`, `RequireGuest`), the application shell (the header, its
navigation, the shared loading, empty and error states, and the not-found screen), and the two
authentication screens over `lib/formChecks.ts`, whose refusal reading and typed-field state the
phase's refactor hoisted into `lib/formRefusal.ts` and `lib/formValues.ts`. `specs/06`'s data-layer
table names the route guards without counting them, since the guest-only redirect makes three.
Phase 7 (dashboard and search UI) is complete: the event card — the event's own data, and a booking
control disabled with the reason in text once every seat is gone or the event has started — the dashboard
over the plain upcoming list (placeholder cards under one announcement, the API's own order, the empty
state), the search beside it, and the filtered empty state that names the filters that produced it and
offers to clear them. The field set lives in `lib/eventFilters.ts` — the seven parameters, their blank
values, the label each carries, and the readers that turn a field into the request and into that
sentence — while the bar renders the seven from one entry per parameter, and `useEventList` switches
between the list and the search under one `['events']` key. Phase 8 (booking flow and My Bookings) is
complete. A booking is made from a card through `BookingModal.tsx`, asking for a whole number of
tickets bounded by the seats left, previewing the total in exact hundredths, and confirmed with the
total the API returned rather than the preview it computed, while a refusal keeps the dialog open
with the API's own message against the field it names. My Bookings lists the caller's own bookings
in the API's order with the status as text, and offers to cancel one only while cancelling is still
possible, behind a confirmation that writes nothing until it is given — the seats a cancellation
returns reaching the cards from the cache the write refreshed, never from local arithmetic.
The keys and the refresh rules those writes follow are stated once in `hooks/queryKeys.ts` —
the plain list and every search under one `['events']` root, the caller's own bookings under
`['bookings']`, and one `refreshEventListsAndBookings` both booking writes call from `onSuccess`
alone, so a refused write refreshes nothing.
Phase 9 (Admin UI) is complete. In place: the three admin screens — the event list, with each entry's
edit link, top-up dialog and cancellation confirmation, and the two forms, which read the event an
edit is for from the list the route was reached from, because `specs/03` has no read for one event.
The four event writes and the four hooks that own their refreshes arrived with them,
`refreshEventLists` joining the pair helper `queryKeys.ts` already had, and the three routes sit under
both `RequireAuth` and `RequireAdmin`. The layout's one notice is read per address, because a guard
redirects from a route the same layout instance already wraps — which is what makes the reason a
guard carried reach the screen it was meant for. The phase's refactor then gave the two forms one
shape: `components/EventForm.tsx` renders itself from one `FIELD_SPECS` entry per field — the label a
visitor reads, the control it is drawn with, the check the client makes — and owns the values, the
shape checks and the reading of a refusal, the duplicate code the API sends with no `details`
included, while the field set and the bodies the two endpoints read live in `lib/eventForm.ts` and the
two pages keep only their title, their write and the edit's own prefill. The `failureMessage` pair
three screens each kept is now one helper in `lib/formRefusal.ts`.
Phase 10 (seed data and production setup) is complete. `prisma/seed-events.ts` seeds six sample events
across the four categories, with dates read from the moment of the run and the open, nearly-full and
sold-out states the interface renders; `prisma/seed-user.ts` creates the demo normal user;
`seed-admin.ts` reads `ADMIN_EMAIL` before it writes, so an account already there is reused untouched
and a normal user holding that email is refused; every writer is keyed on the unique business key of
what it writes, so a re-run duplicates nothing; and `prisma/seed-target.ts` with `loadSeedTarget`
resolves `--target=development|production` and the operator-typed `--confirm=production`, refusing a
target that disagrees with `NODE_ENV` and printing `host:port/database` without the connection
string's credentials. Every seed rule is pinned by `tests/database/` — each writer's behaviour, the
idempotency guarantee and the target guards. Phase 11 (documentation and submission) has its
documentation in place: `docs/test-report.md` records the verification run (65 test files, 502 tests,
both suites and both production builds green), the README carries the project explanation, the local
setup for both apps, the business-rule-to-test table, the screenshots, the demo credentials and the
AI-usage section, and `docs/screenshots/` holds the nine captured screens. The two items `tasks.md`
still leaves open are the developer's own — the raw conversation exports in `prompts/` and the
submission bundle.
