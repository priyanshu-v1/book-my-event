# Book My Event 🎟️

A full-stack **Event Ticket Booking System** — the Incubyte internship take-home assessment (TDD kata).

> **Status:** planning complete. The specification and project documentation are in place; application
> code is built next, phase by phase. See `tasks.md` for live progress.

## What the application does

- Browse all upcoming events on a responsive dashboard.
- Search and filter events by name, venue, category, date range and price range.
- Register and log in, with JWT-based authentication.
- Book tickets for an event; seats available decrease accordingly.
- View "My Bookings" and cancel a booking while its event has not started.
- Admins can create, update and cancel events, and add seats to an event.

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js, Express, TypeScript, Prisma, JWT, zod |
| Database | PostgreSQL |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend testing | Vitest + Supertest against a PostgreSQL test database |
| Frontend testing | Vitest + React Testing Library |

## Repository layout

```
book-my-event/
├── specs/               feature specifications
├── prompts/             raw AI conversation history (see prompts/README.md)
├── docs/                screenshots and test report
├── tasks.md             task tracker
├── project-context.md   architecture and conventions
├── .env.example         environment variable reference
├── backend/             Express + TypeScript API (created in Phase 0)
└── frontend/            React single-page application (created in Phase 0)
```

## Documentation map

| File | Purpose |
| --- | --- |
| `project-context.md` | stack, architecture decisions, conventions, commands |
| `tasks.md` | every task, with completion status |
| `specs/00-system-overview.md` | actors, API conventions, error codes |
| `specs/01-data-model.md` | entities, constraints, invariants |
| `specs/02-authentication.md` | registration, login, tokens, roles |
| `specs/03-events.md` | event creation, listing, update, logical delete |
| `specs/04-event-search.md` | search and filters |
| `specs/05-bookings.md` | booking, my bookings, cancellation, seats |

## Local setup

> Completed in Phase 11, once the application is finished. This section will then contain
> prerequisites, environment variables, database start-up, migrations, and the commands to run the
> API, the SPA, and both test suites. Seeding has its own section below.

## Database seeding

The seed gives a fresh database the accounts and events the application is used with end to end.
Nothing is hardcoded: every credential is read from the environment, and a credential that is missing
or unusable stops the run with an explanation naming the variable to fix.

### What a run creates

| Written | Read from | What a repeated run does |
| --- | --- | --- |
| The admin account | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | preserves the account it finds — never recreated or overwritten |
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

## Screenshots

> Added in Phase 10: dashboard, search, booking flow, My Bookings and the admin screens.

## Test report

> Added in Phase 10: the output of a full test suite run (`npm test`), kept in `docs/test-report.md`.

## My AI Usage

This section is required by the assessment and is kept honest and specific. It is completed as the
project progresses.

### Tools used

| Tool | How it was used |
| --- | --- |
| **Cline** (VS Code extension) with **OpenRouter** (DeepSeek V4.1 Flash) | Primary AI assistant: writing the specifications and project documentation, generating Red-phase tests, drafting service and controller code, and reviewing edge cases. |
| **codebase-memory-mcp** | Code-graph navigation (`search_graph`, `trace_path`, `get_code_snippet`) so the assistant reasons about real call chains instead of guessing. |

### How AI was used

- **Planning:** AI was used to structure the assessment requirements into feature specs, a dependency
  order and a task breakdown — reviewed and corrected by me before anything was written.
- **Testing:** Red-phase test cases were drafted with AI assistance and then reviewed to ensure they
  assert real business behaviour rather than implementation details.
- **Implementation:** AI proposed boilerplate and API shapes; business rules and edge cases were
  checked line by line against the specs.
- **Documentation:** README, setup instructions and this section were drafted with AI assistance.

### Reflection

> Written in Phase 10, describing honestly where AI accelerated the work, where it was wrong, what I
> changed, and how I kept ownership of the design and the business rules.

## Development methodology

This project follows strict Test-Driven Development: a failing test first, then the minimum
implementation, then a refactor — one commit per step, so the Red → Green → Refactor cycle is visible
in the history. Every AI-assisted commit carries an AI co-author trailer:

```
Co-authored-by: 4. Cline <205137888+cline[bot]@users.noreply.github.com>
```
