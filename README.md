# Book My Event 🎟️

A full-stack **Event Ticket Booking System** — the Incubyte internship take-home assessment (TDD kata):
an Express + TypeScript API on PostgreSQL, and a React single-page client, both built test-first.

[![Live Demo](https://img.shields.io/badge/Live_Demo-book--my--event--wine.vercel.app-000000?logo=vercel&logoColor=white)](https://book-my-event-wine.vercel.app/)

Log in with the ready-made accounts listed under [Demo accounts](#demo-accounts).

## Video Walkthrough

A short walkthrough of the running application: signing in, browsing and filtering events, booking and
cancelling tickets, and administering events as an administrator. Click the thumbnail to watch it on
YouTube.

<p align="center">
  <a href="https://www.youtube.com/watch?v=rFI8c7qW0lI" title="Book My Event — video walkthrough">
    <img src="https://img.youtube.com/vi/rFI8c7qW0lI/maxresdefault.jpg"
         alt="Book My Event — video walkthrough thumbnail"
         width="720">
  </a>
</p>

> **Note on the demo:** the backend is hosted on Render's free tier, which sleeps after a period of
> inactivity. The first request after a quiet spell takes a little longer while the API wakes up, so
> please wait a moment for the initial response and the page will load.

> **Status:** complete. The API, the SPA, the seed data and the documentation are all in place; both
> test suites and both production builds are green (`docs/test-report.md`), and CI is set up to run
> both suites and both builds on every push. `tasks.md` carries the task-by-task record.

## What the application does

- **Register and sign in** — JWT-based authentication. A guest sees only the sign-in and registration
  screens; every other screen needs a token.
- **Browse upcoming events** on a responsive dashboard, soonest first, each card showing its venue,
  category, local start time, price and the seats left.
- **Search and filter** by name, venue, category, date range and price range. Filters combine, and a
  search that matches nothing says which filters produced it and offers to clear them.
- **Book tickets** for an event — a whole number, bounded by the seats left — and see the seats
  available drop accordingly. An event can never be oversold, even by concurrent bookings.
- **See My Bookings** and cancel one while its event has not started; the seats return to the event and
  the list refreshes.
- **Administer events** as an administrator: create, edit and cancel events, and add seats to one.
  Cancelling an event cancels the bookings it had sold, while their history survives.

## Business rules, and where they are pinned

The rules the assessment names, each enforced in a service rather than a controller and pinned by a test
suite:

| Rule | Specification | Pinned by |
| --- | --- | --- |
| Event codes are unique, ignoring case and surrounding whitespace | `specs/03-events.md` | `backend/tests/modules/events/event-code.test.ts` |
| A booking is a whole number of tickets, at least 1 and no more than the seats available | `specs/05-bookings.md` | `backend/tests/modules/bookings/tickets.test.ts` and `seats.test.ts` |
| A past event can never be booked | `specs/05-bookings.md` | `backend/tests/modules/bookings/event-state.test.ts` |
| A booking records its user, event, ticket count, total price, moment and status | `specs/05-bookings.md` | `backend/tests/modules/bookings/book.test.ts` |
| Cancelling is the owner's alone, only before the event starts, only once, and it returns the seats | `specs/05-bookings.md` | `backend/tests/modules/bookings/cancel.test.ts` |

Two edge cases the assessment names are held to the same standard: parallel bookings can never oversell
an event (`backend/tests/modules/bookings/concurrency.test.ts`), and cancelling an event cancels the
bookings it had sold, without handing their seats back
(`backend/tests/modules/bookings/cascade.test.ts`).

## Screenshots

The main events dashboard, with the search and filter bar above the upcoming-events list. A sold-out
event says so and its booking control is disabled with the reason in text.

![Dashboard: filter bar and upcoming event cards](docs/screenshots/03-dashboard.png)

Booking asks for a whole number of tickets, bounded by the seats the event has left, and previews the
total in rupees before the booking is made.

![Booking modal: ticket count, seats available and total](docs/screenshots/05-booking-modal.png)

My Bookings lists the caller's own bookings with their status, and offers to cancel one only while its
event has not started.

![My Bookings: confirmed bookings with a cancel action](docs/screenshots/06-my-bookings.png)

The admin event list, where an administrator edits an event, adds seats to it, cancels it, or creates a
new one.

![Admin events: the manageable events with their actions](docs/screenshots/07-admin-events.png)

The complete collection — login, registration, search, create event and edit event included — is in
[`docs/screenshots/`](docs/screenshots/).

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js 24, Express 5, TypeScript, Prisma ORM, JWT, zod |
| Database | PostgreSQL 16 — Docker Compose locally; a hosted instance needs only a new URL |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Query, React Router |
| Backend testing | Vitest + Supertest against a real PostgreSQL test database |
| Frontend testing | Vitest + React Testing Library + MSW |
| Continuous integration | GitHub Actions — one job per app: tests, lint, build |

## Repository layout

```
book-my-event/
├── specs/               feature specifications 00–06
├── prompts/             raw, unedited AI conversation history (see prompts/README.md)
├── docs/                screenshots and the test report
├── scripts/             local infrastructure (the PostgreSQL first-boot script)
├── .github/workflows/   CI — one job per app
├── backend/             Express + TypeScript API (own package, lockfile and node_modules)
├── frontend/            React single-page application (own package, lockfile and node_modules)
├── compose.yaml         local PostgreSQL 16 container
├── tasks.md             task tracker
├── project-context.md   architecture, decisions and conventions
├── decision-log.md      decisions recorded outside the specs
├── ai-usage-log.md      the working record behind "My AI Usage"
├── .env.example         master environment reference
└── package.json         thin root task runner that delegates to both apps
```

## Documentation map

| File | Purpose |
| --- | --- |
| `project-context.md` | stack, architecture decisions, conventions, commands |
| `tasks.md` | every task, with completion status |
| [`decision-log.md`](decision-log.md) | the important project decisions and the reasoning behind them |
| [`ai-usage-log.md`](ai-usage-log.md) | how AI tools were used throughout the project, session by session |
| `specs/00-system-overview.md` | actors, API conventions, error codes |
| `specs/01-data-model.md` | entities, constraints, invariants |
| `specs/02-authentication.md` | registration, login, tokens, roles |
| `specs/03-events.md` | event creation, listing, update, logical delete |
| `specs/04-event-search.md` | search and filters |
| `specs/05-bookings.md` | booking, my bookings, cancellation, seats |
| `specs/06-frontend-app.md` | routes, screens, data layer, session and guards |
| `docs/test-report.md` | the verification run: both suites and both builds |
| `prompts/README.md` | the convention for the raw AI conversation history |

## Local setup

Two independent npm projects sit under one thin root task runner, so every command below runs from the
repository root and delegates to the app that owns it (`npm --prefix backend|frontend`). The same
scripts can be run directly inside `backend/` or `frontend/` when working on one app alone.

### Prerequisites

- **Node.js 24.15 or newer** — every package declares the same `engines.node` floor.
- **Docker with Compose** — `compose.yaml` runs PostgreSQL 16. Any PostgreSQL 16 instance works too;
  only the connection URLs change.
- **npm**, bundled with Node.

### 1. Install both apps

```bash
npm --prefix backend install
npm --prefix frontend install
```

The apps are deliberately *not* an npm workspace: each has its own `package.json`, lockfile and
`node_modules`, so either one can be installed, built and deployed on its own.

### 2. Configure the environment

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Then edit both files. The root `.env.example` is the master reference for every variable; these are the
ones that matter:

| Variable | Purpose |
| --- | --- |
| `PORT` | the port the API listens on (4000 by default) |
| `DATABASE_URL` | the development database |
| `TEST_DATABASE_URL` | read when `NODE_ENV=test`, so tests never touch development data |
| `JWT_SECRET` | the token signing key — at least 32 characters |
| `JWT_EXPIRES_IN` | the token lifetime, with a unit (`30m`, `24h`, `7d`) |
| `CORS_ORIGINS` | the browser origins allowed to call the API |
| `ADMIN_*` and `USER_*` | the credentials the seed creates its two accounts from |
| `VITE_API_BASE_URL` | frontend: the API's base URL |

### 3. Start PostgreSQL

```bash
npm run db:up      # docker compose up -d db
```

### 4. Create the schema and seed it

```bash
npm run db:setup   # generate the Prisma client, migrate both databases, then seed
```

The seed creates the administrator, the demo user and six sample events. It is idempotent and safe to
re-run — see [Database seeding](#database-seeding) below.

### 5. Run the application

```bash
npm run dev        # API and SPA together
```

The API listens on <http://localhost:4000> and the SPA on <http://localhost:5173>. To run just one:

```bash
npm --prefix backend run dev    # API only
npm --prefix frontend run dev   # SPA only
```

### Tests, builds and lint

```bash
npm test              # the backend suite, then the frontend suite
npm run test:coverage # the same suites with coverage
npm run build         # the backend build, then the frontend production build
npm run lint          # ESLint for both apps
```

The backend suite needs the PostgreSQL container up and the test database migrated
(`npm run db:up && npm run migrate:test`); everything else needs no database.

Both builds can be served locally too: `npm --prefix backend run start` runs the compiled API from
`backend/dist/`, and `npm --prefix frontend run preview` serves the built SPA.

## Demo accounts

The assessment asks for ready-made accounts, so the seed creates two. Both are read from the
environment — `ADMIN_EMAIL` / `ADMIN_PASSWORD` and `USER_EMAIL` / `USER_PASSWORD` in `backend/.env` —
and no credential is ever hardcoded in the source.

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@bookmyevent.test` | `123456789` |
| Normal user | `user@bookmyevent.test` | `BookMe123!` |

These are demo credentials for this assessment rather than production secrets, and the env templates
ship exactly these values, so a fresh local setup reproduces both accounts. Both are read from
`backend/.env` when the seed runs: changing `ADMIN_PASSWORD` or `USER_PASSWORD` there and seeding
again updates that account's password without creating a second account.

### Creating your own account

Registration is open to everyone, so the demo accounts are only a convenience. Open
<http://localhost:5173/register>, give a name, an email and a password of at least eight characters,
and the account is created with the normal `USER` role and signed in straight away. A registered user
can browse and search events, book and cancel tickets, and see My Bookings. Nobody can register their
way to administrator: the role is fixed at registration, and only the seed creates an admin.

## Database seeding

The seed gives a fresh database the accounts and events the application is used with end to end.
Nothing is hardcoded: every credential is read from the environment, and a credential that is missing
or unusable stops the run with an explanation naming the variable to fix. The credential values this
submission's database uses are listed under **Demo accounts**.

### What a run creates

| Written | Read from | What a repeated run does |
| --- | --- | --- |
| The admin account | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | reuses the account it finds — never recreated — and refreshes its password |
| The demo normal user | `USER_NAME`, `USER_EMAIL`, `USER_PASSWORD` | refreshes that same account, so its credentials keep working |
| Six sample events | built in, across all four categories | leaves every event it finds exactly as it stands |

Every password is hashed with bcrypt exactly as a registered account's is, and every email is
normalised the way a registration normalises it. The sample events start in the future — their dates
are read from the moment of the run — and they cover the open, nearly full and sold-out states the
interface renders. Seeding is idempotent: running it again creates no duplicate user and no duplicate
event.

### Local development

```bash
npm run db:up      # start PostgreSQL 16 in Docker Compose
npm run db:setup   # generate the client, migrate both databases, then seed
npm run seed       # seed the development database on its own
```

`npm run seed` targets the development database by default (`--target=development`), and prints the
target and the `host:port/database` it wrote to — never the credentials. The variables it reads are
described in `backend/.env.example`; copy that file to `backend/.env` and replace every value.

### Production

```bash
NODE_ENV=production DATABASE_URL="postgresql://…" \
  npm run seed:production -- --confirm=production
```

Production seeding is deliberately two steps, and it never runs automatically — not during a
deployment, and not as part of `db:setup`:

- `--target=production` needs `NODE_ENV=production`, which is what selects the production
  `DATABASE_URL`. A target that disagrees with the environment is refused, so a development machine
  can never write to the production database, however the command is spelled.
- `--confirm=production` is typed by the operator and read from the command's own arguments alone —
  never from an environment variable, which could outlive the command, and never from a word inside a
  script, which would make running the script the whole confirmation.

Every target rule is checked before the first row is written, so a refused run changes nothing.

### Credentials and secrets

Real credentials never belong in the repository. `.env` files are ignored by `.gitignore` — only the
`.env.example` templates are tracked, and they hold placeholders — no real credential appears in the
seed, the scripts or CI, and a seed run names the database it wrote to without the connection
string's user or password.

## Test report

The complete verification run — both test suites and both production builds — is recorded in
[`docs/test-report.md`](docs/test-report.md), taken from the commands' own output.

| Run | Result |
| --- | --- |
| Backend suite (`NODE_ENV=test vitest run`) | 31 files · 302 tests · all passed |
| Frontend suite (`vitest run`) | 34 files · 201 tests · all passed |
| Backend production build (`tsc -p tsconfig.build.json`) | exit 0, no diagnostics |
| Frontend production build (`tsc -b && vite build`) | exit 0, 133 modules, built in 91 ms |

503 tests across 65 files, with no failure and nothing skipped.

## My AI Usage

This section is required by the assessment. The working record behind it is `ai-usage-log.md`, and each
session's raw, unedited conversation is exported into `prompts/` (see `prompts/README.md`).

### Tools

| Tool | How it was used |
| --- | --- |
| **Cline** (VS Code) with **OpenRouter** (DeepSeek V4.1 Flash) | The pair-programming assistant for the whole build: drafting the specifications, writing the failing tests first, implementing the minimum to pass them, refactoring, and writing the documentation. |
| **codebase-memory-mcp** | Code-graph navigation (`search_graph`, `trace_path`, `get_code_snippet`) so the assistant reasoned about real call chains and symbols instead of guessing from a directory listing. |

### How it was used

- **Specs before code.** The assistant turned the assessment into `specs/00`–`06`, `tasks.md` and
  `project-context.md`. Every architectural decision — the seat model, logical event deletion, the one
  response envelope, PostgreSQL without an npm workspace root — was reviewed, corrected or rejected by
  me before a line of code existed.
- **Red first, every time.** Each task's failing tests were written and run before any implementation,
  and they state behaviour — a refused booking, a cascade, an oversell race — rather than internals.
- **Implementation and refactors.** The assistant wrote the API, the SPA and the seed, and carried out
  each phase's refactor: hoisting the shared test vocabulary, consolidating seat accounting, giving the
  query keys one home, and reducing the two event forms to one shared shape.
- **Documentation.** This README, the test report and the decision log were drafted with the assistant
  and edited by me.

### What I owned, and where AI was wrong

I ran every command and made every commit; the assistant executed nothing without permission. I owned
the design and the rules: the seat-accounting model, event-code uniqueness spanning both write
endpoints, leaving "past *and* cancelled" precedence deliberately unspecified, and ruling that a value
the columns cannot store is bad input rather than an invented ceiling.

Running the code is what caught the assistant's mistakes, which is why each stage's verification stayed
mine: the generated Prisma client went stale after a schema sync (fixed by chaining generation into
`migrate`), an expired-token test helper signed `expiresIn` beside an `exp` claim, a `declare global`
block tripped the no-namespace rule, `expect.any(String)` tripped the type-aware lint rules, a page
rendered its title before its data had arrived, and the first fix for a guard's redirect notice was
rejected by the project's own `react-hooks` rule and had to be redone as a keyed notice. The assistant
also corrected several of its own errors once the suites ran.

The honest summary: AI accelerated the volume of the work — specifications, tests, implementation and
documentation — while I kept ownership of the architecture, the business rules and the verification.

## Development methodology

This project follows strict Test-Driven Development: a failing test first, then the minimum
implementation, then a refactor — one commit per step, so the Red → Green → Refactor cycle is visible
in the history. Every AI-assisted commit carries an AI co-author trailer:

```
Co-authored-by: Cline <205137888+cline[bot]@users.noreply.github.com>
```
