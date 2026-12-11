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

> Completed in Phase 0, once `backend/` and `frontend/` exist. This section will then contain
> prerequisites, environment variables, database start-up, migrations, seeding, and the commands to
> run the API, the SPA, and both test suites.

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
