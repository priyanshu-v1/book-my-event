# Book My Event — Test Report

**Run date:** 13 December 2026 · **Purpose:** the verification record for submission — the complete
backend and frontend test suites and both production builds, run against a real PostgreSQL test
database on the development machine.

Every result below is copied from the output of the commands listed in "Commands executed". Nothing
is estimated: the file and test counts, the durations and the build sizes are the numbers the tools
printed.

## Scope and summary

| Run | Command | Result |
| --- | --- | --- |
| Backend suite | `npm test` — backend half | 31 files · 302 tests · all passed |
| Frontend suite | `npm test` — frontend half | 34 files · 201 tests · all passed |
| Backend production build | `npm run build` — backend half | exit 0, no diagnostics |
| Frontend production build | `npm run build` — frontend half | exit 0, 133 modules built |

Each root script chains the two app scripts: `npm test` runs `NODE_ENV=test vitest run` in `backend/`
and then `vitest run` in `frontend/`; `npm run build` runs `tsc -p tsconfig.build.json` in `backend/`
and then `tsc -b && vite build` in `frontend/`.

**Totals: 65 test files, 503 tests, 0 failed, 0 skipped.** Both production builds succeeded.

Deliberately not part of this run: coverage (`npm run test:coverage`) and lint (`npm run lint`). No
coverage percentage is reported, because coverage was not measured.

## Environment

| Item | Value |
| --- | --- |
| Operating system | macOS 26.5.1 (build 25F80) |
| Node.js | v24.18.1 |
| npm | 12.0.2 |
| Docker | 29.6.2 |
| Database | PostgreSQL 16 — `postgres:16` container `book-my-event-db`, healthy, `localhost:5432` |
| Test database | `book_my_event_test`, migrations applied with nothing pending |
| Test runner | Vitest 5.1.2 in both apps |
| Frontend bundler | Vite 8.4.2 |

Every package declares Node `>=24.15.0`; this run used 24.18.1. Runtime library versions are declared
in `backend/package.json` and `frontend/package.json`.

## Commands executed

Run from the repository root, in this order:

| # | Command | What it does |
| --- | --- | --- |
| 1 | `npm run db:up` | starts the PostgreSQL 16 container (`docker compose up -d db`) |
| 2 | `npm run migrate:test` | `NODE_ENV=test prisma migrate deploy` against `book_my_event_test` |
| 3 | `npm test` | the backend suite, then the frontend suite |
| 4 | `npm run build` | the backend production build, then the frontend production build |

`npm run db:up` reported the container already running. `npm run migrate:test` reported
`1 migration found in prisma/migrations` and `No pending migrations to apply.`, so the test database
matched the committed schema before the suite ran. `npm test` and `npm run build` each exited 0.

## Backend suite

The backend was run twice the same day with the same command: the full verification run, and a re-run
after the seed's admin-password change. The figures in this section are from that second run, which is
the current state of the suite; the frontend figures below come from the earlier run.

```
 Test Files  31 passed (31)
      Tests  302 passed (302)
   Start at  14:54:51
   Duration  11.18s (tests 78%, import 21%, transform 1%)
```

Per-file results, in the order the runner printed them:

| Test file | Tests | Time |
| --- | --- | --- |
| `tests/modules/auth/login.test.ts` | 8 | 857 ms |
| `tests/modules/auth/register.test.ts` | 10 | 623 ms |
| `tests/database/seed-idempotency.test.ts` | 4 | 527 ms |
| `tests/database/seed.test.ts` | 5 | 523 ms |
| `tests/database/seed-user.test.ts` | 4 | 504 ms |
| `tests/modules/events/search.test.ts` | 34 | 466 ms |
| `tests/modules/events/create.test.ts` | 22 | 329 ms |
| `tests/modules/bookings/add-seats.test.ts` | 15 | 299 ms |
| `tests/modules/events/update.test.ts` | 15 | 288 ms |
| `tests/modules/bookings/cancel.test.ts` | 12 | 297 ms |
| `tests/modules/bookings/cascade.test.ts` | 10 | 267 ms |
| `tests/database/constraints.test.ts` | 13 | 253 ms |
| `tests/modules/events/list.test.ts` | 12 | 244 ms |
| `tests/modules/events/cancel.test.ts` | 10 | 243 ms |
| `tests/modules/events/event-code.test.ts` | 9 | 222 ms |
| `tests/modules/bookings/my-bookings.test.ts` | 8 | 229 ms |
| `tests/modules/bookings/book.test.ts` | 7 | 228 ms |
| `tests/modules/bookings/event-state.test.ts` | 5 | 187 ms |
| `tests/modules/bookings/concurrency.test.ts` | 3 | 178 ms |
| `tests/database/seed-events.test.ts` | 4 | 141 ms |
| `tests/modules/bookings/seats.test.ts` | 2 | 139 ms |
| `tests/modules/bookings/tickets.test.ts` | 2 | 141 ms |
| `tests/helpers/database.test.ts` | 4 | 121 ms |
| `tests/app.test.ts` | 1 | 80 ms |
| `tests/database/prisma.test.ts` | 1 | 52 ms |
| `tests/http/error-handler.test.ts` | 11 | 29 ms |
| `tests/modules/auth/authorization.test.ts` | 11 | 28 ms |
| `tests/config/env.test.ts` | 28 | 5 ms |
| `tests/database/seed-target.test.ts` | 17 | 3 ms |
| `tests/errors/app-error.test.ts` | 8 | 2 ms |
| `tests/http/envelope.test.ts` | 7 | 2 ms |

The suite runs serially against the one shared `book_my_event_test` database, with every table
truncated before each test, so the times above include that reset.

## Frontend suite

```
 Test Files  34 passed (34)
      Tests  201 passed (201)
   Start at  14:41:20
   Duration  3.61s (environment 44%, tests 33%, setup 15%, import 6%, transform 2%)
```

Per-file results, in the order the runner printed them:

| Test file | Tests | Time |
| --- | --- | --- |
| `src/App.test.tsx` | 10 | 201 ms |
| `src/pages/EditEventPage.test.tsx` | 4 | 356 ms |
| `src/pages/BookingsPage.test.tsx` | 13 | 421 ms |
| `src/components/BookingModal.test.tsx` | 11 | 444 ms |
| `src/pages/AdminEventsPage.test.tsx` | 7 | 465 ms |
| `src/pages/LoginPage.test.tsx` | 7 | 920 ms |
| `src/components/AppLayout.test.tsx` | 5 | 127 ms |
| `src/components/EventCard.test.tsx` | 7 | 87 ms |
| `src/context/AuthProvider.test.tsx` | 7 | 221 ms |
| `src/components/Modal.test.tsx` | 6 | 133 ms |
| `src/components/Button.test.tsx` | 6 | 171 ms |
| `src/pages/RegisterPage.test.tsx` | 7 | 1150 ms |
| `src/pages/CreateEventPage.test.tsx` | 7 | 1393 ms |
| `src/components/Select.test.tsx` | 4 | 86 ms |
| `src/api/client.test.ts` | 12 | 126 ms |
| `src/components/TextInput.test.tsx` | 7 | 145 ms |
| `src/components/AppHeader.test.tsx` | 7 | 108 ms |
| `src/pages/NotFoundPage.test.tsx` | 2 | 61 ms |
| `src/components/ErrorState.test.tsx` | 3 | 87 ms |
| `src/components/Notice.test.tsx` | 5 | 117 ms |
| `src/pages/DashboardPage.test.tsx` | 21 | 1773 ms |
| `src/components/RequireAuth.test.tsx` | 3 | 120 ms |
| `src/api/auth.test.ts` | 3 | 67 ms |
| `src/components/RequireAdmin.test.tsx` | 3 | 64 ms |
| `src/components/LoadingState.test.tsx` | 2 | 46 ms |
| `src/test/mocks/server.test.ts` | 1 | 53 ms |
| `src/components/Badge.test.tsx` | 2 | 72 ms |
| `src/components/RequireGuest.test.tsx` | 2 | 64 ms |
| `src/components/Skeleton.test.tsx` | 1 | 12 ms |
| `src/components/EmptyState.test.tsx` | 4 | 91 ms |
| `src/components/CategoryMotif.test.tsx` | 1 | 14 ms |
| `src/lib/formChecks.test.ts` | 13 | 5 ms |
| `src/lib/sessionStorage.test.ts` | 6 | 4 ms |
| `src/lib/money.test.ts` | 2 | 4 ms |

The frontend suite runs in jsdom against the MSW mock server defined in `src/test/`, so it needs no
database and no running API.

## Production builds

### Backend — `tsc -p tsconfig.build.json`

The TypeScript compiler finished with no diagnostics and the script exited 0, so the API compiles
cleanly to JavaScript. The output goes to `backend/dist/`, which is ignored by git and rebuilt by this
command.

### Frontend — `tsc -b && vite build`

Both TypeScript steps completed with no diagnostics, and then Vite printed:

```
vite v8.4.2 building client environment for production...
✓ 133 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.39 kB │ gzip:   0.26 kB
dist/assets/index-fwwHPmcH.css   22.49 kB │ gzip:   4.90 kB
dist/assets/index-ymtUK-0t.js   334.15 kB │ gzip: 103.28 kB

✓ built in 91ms
```

The bundle is self-contained: the only two assets are the stylesheet and the JavaScript chunk, with no
external image, font or icon request. The output goes to `frontend/dist/`, ignored by git and rebuilt
by this command.

## Notes and limitations

- Everything above was run locally against the Docker Compose PostgreSQL 16 container on the
  development machine. CI is set up to run the same two suites in GitHub Actions — the `backend` and
  `frontend` jobs in `.github/workflows/ci.yml`.
- No test was skipped and none was marked todo: each runner's passed count equals the files and tests
  it collected, and neither log contains a failure, `FAIL` or `×` line.
- Vitest printed two performance hints — worker isolation in the backend, and jsdom instance creation
  in the frontend. They are suggestions about speed rather than failures, and nothing was changed for
  this run.
- Coverage and lint were not part of this verification, so this report states no coverage figure.
- Application screenshots are separate manual artefacts kept in `docs/screenshots/`; they are not
  produced by these commands.
- The raw terminal output was not committed; every figure above is copied from it verbatim.
