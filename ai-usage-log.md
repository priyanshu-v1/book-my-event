# Book My Event — AI Usage Log

Brief record of the meaningful AI contributions to this assessment, kept as required by the AI usage
policy in `.clinerules/project-workflow.md` (rule 11).

**How to keep it:** one short entry per chat — one chat carries one task — stating what the assistant
produced and what the developer reviewed, corrected or did by hand. No play-by-play and no repeats.
This file is a working record; the README's "My AI Usage" section stays short and polished and is
written from this log at the end, so the log itself is never the deliverable. Raw, unedited
conversations live in `prompts/`.

---

## 2026-12-11 — Planning and specifications (Phase A)

- **Assistant:** turned the assessment requirements into a feature inventory, an implementation order
  and the specification set `specs/00`–`05`, together with `project-context.md`, `tasks.md`, the README
  skeleton, `.env.example` and the `prompts/` convention.
- **Developer:** reviewed and corrected every architectural decision (seat accounting model, logical
  event deletion, single response envelope, monorepo that is deliberately not an npm workspace root),
  cut options that expanded scope, and approved the specs before any code existed.

## 2026-12-11 — Phase 0: local infrastructure, root task runner, backend scaffold

- **Assistant:** designed the PostgreSQL Compose service and its test-database init script, the thin
  root task runner that delegates with `npm --prefix` (no workspaces), and the backend scaffold —
  ESM package on `nodenext`, `tsconfig.json` plus `tsconfig.build.json`, the ESLint 10 flat config with
  type-aware `typescript-eslint` and `eslint-config-prettier`, and `createApp()` with a listen-only
  `server.ts`.
- **Assistant:** checked current library versions against the npm registry instead of guessing, which
  surfaced two traps now recorded in `decision-log.md`: the `prisma` CLI's `latest` tag is an
  `8.0.0-rc` while `@prisma/client` is stable at 7.10.1, and TypeScript 7 is outside
  `typescript-eslint`'s supported peer range.
- **Developer:** approved the plan before any file was written, ran every install command, and granted
  one explicit permission for the assistant to run the scaffold verification (`lint`, `typecheck`,
  `build`, Prettier check) — running commands stays the developer's decision by default.

## 2026-12-11 — Phase 0: environment configuration (`backend/src/config/env.ts`)

- **Assistant:** wrote the Red tests first (13 cases: the `NODE_ENV`-driven database switch, required
  and malformed connection strings, port and environment validation, defaults, and reporting every
  invalid variable in one error), then the module — zod schema, `EnvValidationError`, dotenv loaded
  once, pure `loadEnv(source)` and memoised `getEnv()` — wired `server.ts` to it, and in the Refactor
  pass removed two schema entries that nothing read.
- **Developer:** approved the plan before any file was written and ran the verification commands;
  running the suite exposed the one thing the assistant had to fix inside Green (only the first
  invalid variable was reported until the database-URL check moved out of the object parse).

## 2026-12-11 — Phase 0: Prisma initialisation (Red → Green → Refactor)

- **Assistant:** planned the wiring against the installed Prisma 7 rather than assuming v6 conventions,
  wrote the failing client test first, then `prisma.config.ts` (URL from `getEnv()`, so the CLI obeys
  the same `NODE_ENV` switch as the API), the schema with the ESM `prisma-client` generator, the client
  singleton with the pg adapter, the `generate`/`migrate`/`migrate:test` scripts, `backend/.env` from
  the example, and a package-level `.gitignore`; the Refactor pass removed comments that restated
  themselves.
- **Assistant:** diagnosed the CI failure the new ignore rule caused and extended the workflow with a
  PostgreSQL 16 service, the environment the Prisma config validates, a generate step, a test-database
  migration step and the missing lint step — after checking with the developer instead of widening scope
  silently.
- **Developer:** decided that the schema stays empty until the data model task, so the Phase 1
  constraint tests still start Red; chose a package-level `.gitignore` over committing the generated
  client; approved both the plan and the CI change; ran every command and committed each TDD stage. The
  assistant executed no commands of its own.

## 2026-12-12 — Phase 0: Vitest + Supertest harness (Red → Green → Refactor)

- **Assistant:** checked the installed Vitest 5 against its bundled skill references before planning
  (serial files, `poolOptions` removed, coverage without `all`) instead of assuming older conventions,
  then wrote the failing tests first: a reset test that builds its own probe table (empties it,
  restarts its identity, refuses any environment but `test`) and a Supertest smoke test for an unknown
  route. Green added `vitest.config.ts`, `tests/helpers/database.ts` with a guarded truncate that skips
  `_prisma_migrations`, `tests/helpers/app.ts`, and the `NODE_ENV=test` test scripts plus the missing
  `test:coverage`; the Refactor pass shared the duplicated probe insert.
- **Assistant:** reviewed `ci.yml` on request and reported that the harness needs no workflow change —
  job-level `NODE_ENV=test`, generate → migrate → test order, and the migrations-table exclusion being
  the one CI-relevant risk, since truncating it would break every later `migrate deploy`.
- **Developer:** approved the plan before any file was written, ran every command in each stage,
  confirmed the Red failure was for the expected reason before Green, and asked for the CI review
  before moving on.

## 2026-12-12 — Phase 0: response envelope, error catalogue, central error handler

- **Assistant:** planned the Red tests around the contract rather than the implementation — the
  catalogue checked against the statuses `specs/00` documents, both envelopes, an unknown route, a
  thrown `AppError`, validation details, a malformed JSON body, and an unexpected error that must
  leak nothing — then wrote the failing suites, the three modules and the `createApp()` wiring, and
  in the Refactor pass shared the failure response between the two handlers and stopped exporting a
  type nothing imported.
- **Assistant:** checked Express 5's error handling against the official docs before deciding not to
  add an `asyncHandler` wrapper (the installed Express skill only points at those docs), and pinned
  the behaviour with a test so the decision cannot rot.
- **Developer:** approved the plan and the module layout before any file was written, ran the Red
  suite to confirm the failures were the expected ones, and ran every verification. Running lint
  caught what the assistant had missed: Vitest types `expect.any(String)` as `any`, which the
  type-aware rules reject inside a typed envelope, so the placeholder moved behind one typed matcher
  in the test helper.

## 2026-12-12 — Phase 0: frontend scaffold (Vite, Tailwind v4, Vitest + RTL + MSW)

- **Assistant:** planned the scaffold against the installed toolchain rather than recalled
  conventions — read the npm registry for every version, found that MSW 3 had renamed the
  unhandled-request option to `onUnhandledFrame`, took the React plugins' flat presets from their own
  READMEs, and confirmed `tsc -b` usage against the current official Vite template. Wrote the Red
  specs first (the shell heading, and MSW interception proved by a probe handler the test defines
  itself), then the single `vite.config.ts`, the split TypeScript projects, the ESLint flat config,
  the entry HTML, CSS and mount point, the minimal `App`, the typed env variable, the MSW test setup,
  the package-level `.gitignore` and the `frontend` CI job. In the Refactor pass it pinned the suite
  glob explicitly and gave the unused `@eslint/js` dependency the job of linting JS files.
- **Assistant:** produced the Node engine audit behind the version-floor question — installed
  manifests for the backend, registry metadata for the frontend additions — which showed `jsdom@31`
  was the highest requirement and that the root and backend declarations were laxer than the code
  they install.
- **Developer:** approved the plan, decided the two Phase 6 libraries ship with the scaffold, chose a
  single Vite config and jsdom, asked for the frontend `.gitignore` before the Red commit, and
  reviewed each stage's run before approving the next. Ran every verification — Red failing for the
  expected reason, then 45 backend and 2 frontend tests, lint and build green — and kept the engine
  alignment as its own commit.

## 2026-12-12 — Phase 1: data model, constraints and the admin seed

- **Assistant:** planned Phase 1 from `specs/01`/`specs/02` and the installed Prisma 7 CLI reference,
  then wrote the failing suites first — the database invariants (unique email and event code, the seat,
  price and ticket CHECKs, booking foreign keys and their delete restriction, column defaults,
  two-decimal money) and the seed (admin from the environment, bcrypt hash, idempotent re-run, every
  invalid variable reported). Green added the schema with snake_case mapping, the migration carrying the
  five hand-written CHECK constraints, the environment-validated seed loader, the shared password helper
  and the seed scripts; the Refactor moved the fixtures into `tests/helpers/factories.ts` and chained
  client generation into `migrate`.
- **Assistant:** diagnosed the one Green failure — Prisma 7 leaves the generated client stale after a
  schema sync, so the suite saw `prisma.user` undefined — and proposed the chained script plus
  `migrate:create` that followed from it, asking before changing the documented commands.
- **Developer:** chose the database naming convention (snake_case via `@@map`/`@map`), created the Phase
  1 branch, moved the password helper into the auth module instead of a new `src/lib/`, approved chaining
  generation into `migrate` (and recording it in `project-context.md`), and ran every command in every
  stage — Red, Green and Refactor, each verified and committed on its own.

## 2026-12-12 — Phase 2: authentication (Red → Green → Refactor)

- **Assistant:** planned Phase 2 from `specs/02`/`specs/00` against the code already in place and wrote
  the failing suites first — registration (user shape, normalisation, bcrypt storage, duplicate email,
  per-field `details`, no self-assigned role), login (token and user, the token read back with
  `jsonwebtoken` itself, anti-enumeration, validation) and the guards through a probe app (missing,
  malformed, foreign-signature, expired and payload-less tokens, 403 for a non-admin) — then the
  minimum implementation: JWT configuration in the validated environment, strict schemas, `token.ts`,
  password verification, the repository/service/controller/routes split, both middleware, the
  `/api/auth` mount and CI's throwaway signing values.
- **Assistant:** in the Refactor moved validation into `src/http/validate.ts`, added `sendSuccessData`
  and made the request augmentation a declaration file, and fixed two faults of its own that the runs
  exposed: an expired-token helper signing `expiresIn` beside an `exp` claim, which jsonwebtoken
  refuses, and a `declare global` block that `no-namespace` rejects.
- **Assistant:** raised one decision beyond the approved plan — shared validation as a function rather
  than middleware, because Express types `request.body` as `any` — and recorded it in
  `decision-log.md` for review.
- **Developer:** approved the plan and the four decisions it raised (32-character secret floor,
  middleware file placement, refactor scope, `feature/authentication`), ran every verification at every
  stage, and reviewed each stage's run before approving the next.

## 2026-12-12 — Phase 3: event creation Red tests

- **Assistant:** planned the Red stage from `specs/03`/`specs/01` against the code already in place and
  wrote the failing suite for `POST /api/events`: the admin-only guard, the seven required fields,
  fields the endpoint must not accept, the price, capacity and start-date rules, the four categories,
  the three-to-thirty-character code and the accepted past start date, plus the event contract and the
  stored row. It added `tokenFor(role)` to the auth helper and an `eventOf`/`PublicEvent` accessor so
  the four event suites read one contract, and checked the installed zod 4.6.7 for the date-time options
  the offset case needs instead of assuming them.
- **Assistant:** raised the one question the spec leaves open — a capacity or price the column cannot
  store — and on the developer's instruction pinned it as bad input rather than an invented business
  ceiling, recording the reasoning in `decision-log.md` along with the request types the suite fixes.
- **Developer:** approved the plan and decisions A–H, corrected decision C (no arbitrary seat limit;
  handle storage overflow safely), chose the event contract, money as a JSON number, exact enum casing
  and the ISO instant rule, and ran the Red suite, confirming it failed for the expected reason — the
  route is not mounted yet. The assistant ran no commands of its own.

## 2026-12-12 — Phase 3: unique event code Red tests

- **Assistant:** planned the Red stage from `specs/03` business rule 1 and wrote the failing suite
  `backend/tests/modules/events/event-code.test.ts`, which owns the rule across both endpoints: a free
  code still creating, an exact duplicate refused without a row being written, duplicates differing
  only in case or surrounding whitespace, a cancelled event's code staying reserved, an update
  colliding with another event's code and leaving that event untouched, an update keeping its own code
  — including the same code re-sent in another case — and a collision on update in another case. It
  gave the `createEvent` factory an optional `status` so a cancelled event can be seeded, and raised
  where the update-side cases belong as the one open question.
- **Developer:** chose one `event-code.test.ts` holding the rule for create and update, leaving the
  rest of `PUT` to the later update task, and permitted the assistant to run this stage's verification
  — typecheck and lint clean, and the nine new cases failing with 404 because the event routes are not
  mounted yet.

## 2026-12-12 — Phase 3: event listing Red tests

- **Assistant:** planned the Red stage from `specs/03` (List) against the code already in place and
  wrote the failing suite `backend/tests/modules/events/list.test.ts`: the upcoming active events, the
  already-started and near-boundary exclusions, a cancelled event absent whether it is upcoming or
  started, start-date ordering seeded deliberately out of order, a sold-out event still listed, the
  empty list named inside `data`, the shared event contract, 401 without a token and the same answer
  for both roles. It added `eventsOf` to the event helper and an optional `startsAt` to the event
  factory.
- **Assistant:** raised how strictly to pin the "now or later" boundary, since the server reads its
  own clock mid-request, and on the developer's instruction approached it from five seconds either
  side; after the first run it also moved the contract case's status assertion ahead of reading
  `data`, so that case fails on the 404 rather than on a helper `TypeError`.
- **Developer:** approved the plan and the boundary approach, and permitted the assistant to run the
  stage's verification — typecheck and lint clean, and the twelve new cases failing with 404 because
  the event routes are not mounted yet.

## 2026-12-12 — Phase 3: event update Red tests

- **Assistant:** planned the Red stage from `specs/03` (Update) and wrote the failing suite
  `backend/tests/modules/events/update.test.ts`: the full replacement of the editable fields, the
  response contract, capacity and sold seats left alone, `totalSeats` and the fields a client may not
  set, one case per field-rule family, a past start date, a cancelled event, an id that is not a UUID
  and one that names no row, both guards, and the price a booking was sold at — with an
  `expectUntouched` helper that proves every refusal wrote nothing.
- **Assistant:** raised the subjects the spec leaves to other suites — the code collision, owned by
  `event-code.test.ts`, and how deep the field matrix should go — and, after the developer chose one
  case per family, left the exhaustive matrix in `create.test.ts`.
- **Assistant:** after the developer's run showed one case passing — a 404 expectation the unmounted
  route's own not-found handler satisfies — and the contract case failing on a helper `TypeError`,
  reordered that case's assertions and paired the unknown-id case with a successful update, so all
  fifteen fail at Red on the assertion the case is about.
- **Developer:** approved the plan and that choice, ran the suite to confirm the expected Red failure
  (404, because the event routes are not mounted yet), decided that a malformed id is 400
  `VALIDATION_ERROR` rather than 404, and asked for that rule to be written into `specs/03` and
  `specs/05` instead of the decision log. The assistant ran no commands of its own.

## 2026-12-12 — Phase 3: event cancellation Red tests

- **Assistant:** planned the Red stage from `specs/03` (Cancel — logical delete) and wrote the failing
  suite `backend/tests/modules/events/cancel.test.ts`: the `CANCELLED` status and the `cancelledAt`
  stamp pinned inside the request's own window, the unchanged contract, the row and the event code
  surviving the request, cancelling an event that has already started, the seats left alone with
  tickets already sold, the refusal of a second cancellation, a malformed and an unknown id, and both
  guards — every refusal paired with proof that nothing was written.
- **Assistant:** kept the suite at the event row, raising the subjects `specs/03` leaves to other
  suites — the event code rule and the booking cascade — and moved the non-null `cancelledAt`
  assertion ahead of reading the stamp, so a Green that forgot to stamp it fails on a clean
  assertion instead of on an invalid date.
- **Developer:** approved the plan and decisions A–E (suite named for the subject, the booking kept as
  context only, no request-body case, the stamp window, helpers staying local until the phase
  Refactor) and permitted the assistant to run this stage's verification: typecheck and lint clean,
  the ten new cases failing with 404, and the full backend suite red only in the five event suites.

## 2026-12-12 — Phase 3: event endpoints and service rules (Green)

- **Assistant:** planned the Green stage from the five failing suites and `specs/03`/`specs/01`, checked the
  installed zod 4.6.7 declarations it depended on rather than assuming them (`z.iso.datetime({ offset })`,
  `z.int()`, `z.uuid()`, `z.enum()` over a readonly tuple) plus the generated Prisma input that accepts a
  decimal string, then added the events module: the strict create/update schemas sharing one editable-field
  map, the repository, the service rules with one `assertEventCodeFree` serving both endpoints, the
  verb-named controllers, the guarded router and the mount in `createApp()`.
- **Assistant:** raised the three open points the plan left — a duplicate code lost to a race, where the
  event contract serializer lives, and how the controller handlers are named beside the service functions
  they call — and recorded the race path as still untested rather than implying it was covered.
- **Developer:** chose the `P2002` translation so a lost race answers 409 `EVENT_CODE_TAKEN`, kept
  `toPublicEvent` in the service for Phase 5's add-seats, chose verb-named handlers, and ran the stage's
  verification before committing it.

## 2026-12-12 — Phase 3: events refactor pass

- **Assistant:** reviewed the five event suites and the events module for duplication, then hoisted the
  shared test vocabulary into `tests/helpers/events.ts` — the contract keys, the two valid bodies,
  `UNKNOWN_ID`, the row readers, `expectUntouched`, and request helpers named for the verb
  (`postEvent`, `putEvent`, `deleteEvent`, `getEvents`) behind one `withToken` — moved
  `invalidFieldsOf` into `tests/helpers/response.ts`, dropped the `createEvent as seedEvent` alias, and
  extracted `assertEventActive` in the events service so both write endpoints state one precondition.
  It matched Prettier's 100-column width by hand, wrapping the one line the rename had pushed over.
- **Assistant:** recorded the two decisions and the one copy deliberately left behind (auth's
  `invalidFieldsOf`) in `decision-log.md`, and corrected `project-context.md`'s "Current state", which
  still named Phase 3 as next.
- **Developer:** chose the refactor's scope — hoist the shared data and assertions *and* the request
  helpers, extract the service guard, and leave the completed Phase 2 suite untouched — then committed
  the `refactor:` stage.

## 2026-12-12 — Phase 4: event search Red tests

- **Assistant:** planned the Red stage from `specs/04`/`specs/00` against the events module and the five
  existing suites, settling five decisions with the developer before writing anything — one suite for the
  whole endpoint, strict query readers (trimmed non-empty text, exact category, full ISO instant, amount
  spelling with `0` allowed, unknown parameters refused), price bounds kept as the validated decimal
  strings, a reversed range naming only its closing bound, and the implicit "now or later" bound living in
  the service. It then wrote `tests/modules/events/search.test.ts`: 34 cases over the filters, their AND
  combination, visibility, the contract, the guards and every rejected query, with `searchEvents` added to
  the event helper and the name, venue and category a filter case states added to the event factory.
- **Assistant:** checked the installed Supertest 7.3.2 declarations for `.query()` before relying on them
  (it takes an object or a raw string, which is what let the repeated-parameter case stay inside the shared
  helper), and kept the suite free of clock-sensitive boundary cases — rule 8 is pinned by an explicit past
  bound instead, which is deterministic.
- **Developer:** approved the plan and decisions A–F, chose one Red chat for all three Phase 4 Red tasks,
  and ran the stage's verification — typecheck and lint clean, the 34 new cases failing with 404 because
  the route is not mounted yet — before committing the `test:` stage. The assistant ran no commands.

## 2026-12-12 — Phase 4: event search endpoint (Green)

- **Assistant:** implemented `GET /api/events/search` from the 34 failing cases: strict query readers in
  the events schema (a trimmed non-empty fragment, the exact category, the body's instant schema, an
  amount pattern shared with the price rule), one `superRefine` reporting a reversed range against its
  closing bound, the filter builder in the service (AND by construction, the clock's bound only while
  neither date bound is given), a shared `findEvents(where)` read, and the guarded route.
- **Assistant:** checked the installed zod 4.6.7 and generated Prisma declarations before relying on
  them rather than assuming — `$RefinementCtx.addIssue` accepting an explicit path, a check being
  skipped after an aborted parse, and `DateTimeFilter`/`DecimalFilter` accepting a `Date` and a
  `string`.
- **Assistant:** raised the four implementation decisions the plan left open — the rule-8 reading, exact
  hundredths instead of a float, the closing-bound issue paths, and keeping `findUpcomingEvents` for the
  Refactor — and recorded them in `decision-log.md`.
- **Developer:** approved decisions A–E before any file was written and gave one explicit permission for
  the assistant to run this stage's verification — typecheck and lint clean, 203 backend tests green
  including the 34 search cases — then committed the `feat:` stage.

## 2026-12-12 — Phase 4: event search refactor pass

- **Assistant:** reviewed the events module for the duplication the Green had knowingly left — the
  visibility rule written as a repository literal in `findUpcomingEvents` and again as the service's
  filter builder — and consolidated it: `searchFilterOf` became `eventFilterOf(query, now)`, the
  listing calls it with no filters, and `findUpcomingEvents` was deleted so `findEvents(where)` is the
  one read behind both endpoints. The comments were rewritten to state the shared rule where it now
  lives, and no test, endpoint or schema was touched.
- **Assistant:** raised the one design choice the refactor had — whether the listing keeps its own
  `findEvents(eventFilterOf({}, new Date()))` call or simply delegates to `searchEvents({})` — and
  recommended the first, so each endpoint keeps its own `now` read and its own doc.
- **Developer:** approved the plan and chose the recommended option, then permitted the assistant to
  run the stage's verification — typecheck, lint and Prettier clean, and all 203 backend tests green
  with the list and search suites included — before committing the `refactor:` stage.

## 2026-12-12 — Phase 5: booking success Red tests

- **Assistant:** planned the Red stage from `specs/05`/`specs/00` against the events module and the
  four event suites, settling six decisions with the developer before writing anything — the booking
  contract (seven fields plus a nested event summary, no `cancelledAt`), the booking test vocabulary
  as a helper from the first suite rather than at the phase Refactor, the `tickets` rules and every
  refusal left to the next Red tasks, the price snapshot left to `update.test.ts`, both authentication
  cases kept here, and the `feature/bookings` branch. It then wrote `tests/helpers/bookings.ts` and
  the seven-case suite `tests/modules/bookings/book.test.ts`, and gave `createUser` an optional role.
- **Assistant:** raised the one trap the event helpers would have carried over — a defaulted token
  names no row, which for a booking is a foreign-key violation reported as a 500 — and made the
  booking helper's token a required argument instead; it also chose `19.99 × 3` for the
  decimal-arithmetic case because a float round trip makes that amount visibly wrong, and kept every
  case's status assertion ahead of reading `data` so a Red cannot fail on a helper `TypeError`.
- **Developer:** approved the plan and decisions A–F, chose the optional `role` parameter, created and
  switched to the `feature/bookings` branch, and permitted the assistant to run the stage's
  verification — typecheck and lint clean, the seven new cases failing with 404 because the route is
  not mounted, and the existing 203 tests green — before committing the `test:` stage.

## 2026-12-12 — Phase 5: invalid ticket counts Red tests

- **Assistant:** planned the Red stage from `specs/05` (Booking rule 3, business rule 2 and the
  edge case naming 0, a negative number, 1.5, `"2"` and a missing count) and wrote
  `backend/tests/modules/bookings/tickets.test.ts`: the five shapes plus `null`, each a 400
  `VALIDATION_ERROR` naming `tickets`, and each refusal proved to have written no booking and left
  `seatsAvailable` untouched. No source, helper or factory needed changing — `postBooking`,
  `bookingCount` and `expectUntouched` already carried everything the cases read.
- **Assistant:** raised the four points the plan left open — the suite's name and split, whether
  the 409 `INSUFFICIENT_SEATS` refusals belong to this task, whether `null` joins the loop, and
  whether the validation-before-lookup ordering gets a case — and recorded the answers in
  `decision-log.md`.
- **Developer:** approved the plan and all four decisions (suite named for the field, 400 shapes
  only, `null` included, ordering documented but not pinned) and ran the stage's verification —
  typecheck and lint clean, the two new cases failing with 404 because the route is not mounted,
  and the existing 210 tests green — before committing the `test:` stage.

## 2026-12-12 — Phase 5: booking seat and event-state Red tests

- **Assistant:** planned the Red stage from `specs/05` (Booking rules 2 and 3, business rules 2 and 5,
  the edge cases) against the two existing booking suites and settled five decisions with the
  developer before writing anything — two suites split by the question they ask, the malformed id 400
  in the state suite, the sold-out state seeded through the factory, the started boundary approached
  from five seconds past, and no precedence invented between a past and a cancelled event. It then
  wrote `tests/modules/bookings/seats.test.ts` (two cases) and `event-state.test.ts` (five cases,
  including the paired-success 404 the event suites established), reusing `postBooking`, `bookingOf`,
  `bookingCount`, `expectUntouched`, `storedEvent` and `UNKNOWN_ID` unchanged.
- **Assistant:** chose the part-sold fixture (`totalSeats: 10, seatsAvailable: 3`) so the two counts
  tell `seatsAvailable` apart from `totalSeats`, kept every comment inside the 100-column convention
  by hand, and recorded the five decisions in `decision-log.md`.
- **Developer:** approved the plan and decisions A–E, and permitted the assistant to run this stage's
  verification — typecheck, lint and Prettier clean, the seven new cases failing with 404 because the
  route is not mounted, and the full suite at 203 passing with all 16 failures confined to the four
  booking suites — before committing the `test:` stage.

## 2026-12-12 — Phase 5: booking endpoint (Green)

- **Assistant:** planned the Green stage from the four failing booking suites and `specs/05`/`specs/00`
  and settled six decisions with the developer before writing anything — the bookings router mounted
  at `/api` and owning `/events/:id/book`, `callerOf` in the auth middleware, the events schema's
  `eventIdSchema` reused for the path parameter, a readable seat pre-check beside an atomic guarded
  decrement, the names `bookTickets`/`book`/`bookTicketsSchema`/`toPublicBooking`/`insertBooking`, and
  one interactive `prisma.$transaction`. It then added the bookings module (schema, repository,
  service, controller, routes), the mount in `createApp()`, the `callerOf` helper, and widened the
  `eventIdSchema` doc comment the reuse had made stale.
- **Assistant:** checked the installed Prisma 7 declarations before relying on them rather than
  assuming them — the runtime's bundled decimal.js (`mul(n: Decimal.Value): Decimal`, `toFixed`),
  `Prisma.BookingGetPayload`, and the interactive `$transaction` overload — and kept the guarded
  `updateMany` free of the event's status so its zero count stays unambiguous.
- **Developer:** approved the plan and decisions A–F, granted one explicit permission for the
  assistant to run the stage's verification (typecheck, lint and Prettier clean, and 219 tests green
  with the 16 booking cases included and no existing test touched), and committed the `feat:` stage
  before the documentation update.

## 2026-12-12 — Phase 5: concurrency Red tests

- **Assistant:** planned the Red stage from `specs/05` (business rule 4 and the parallel-requests edge
  case) against the four existing booking suites, and wrote
  `tests/modules/bookings/concurrency.test.ts`: three cases that start several bookings together and
  await them together — two requests for the last seat, a burst of six requests of one ticket on a
  three-seat event, and two requests of four tickets on a five-seat event. Each case pins the seats
  the bookings were sold against the seats the event gave up, asserts every refusal is the 409
  `INSUFFICIENT_SEATS` the spec names rather than the 500 the `seats_available` CHECK raises, and
  checks the winning booking belongs to the caller that sent the winning request. No helper or factory
  needed changing, and no event-code race was written — the stage stayed on the oversell rule.
- **Assistant:** raised the one problem the stage had — the atomic guard had been written by the Green
  (which needed it for booking to be correct), so the suite could not fail on its own — and, on the
  developer's instruction, evidenced the Red by temporarily removing the `seatsAvailable` condition
  from the guarded decrement, confirming the burst and the seat-amount cases fail with 500 instead of
  409, and restoring the guard verbatim (an empty `git diff` proves it). It also chose the burst shape
  over a lock-forcing interleaving, keeping the suite at the requests a caller would actually make.
- **Developer:** approved the plan and the mutation approach, and gave one explicit permission for the
  assistant to run this stage's verification — typecheck, lint and Prettier clean, the three new cases
  green and stable across repeated runs, and the full backend suite at 222 passing — then committed
  the `test:` stage.

## 2026-12-12 — Phase 5: my-bookings (Red → Green → Refactor)

- **Assistant:** planned the task from `specs/05` (My bookings), settled the seven decisions it raised
  with the developer before writing anything, and wrote
  `backend/tests/modules/bookings/my-bookings.test.ts`: only the caller's own bookings, the
  newest-first order, a cancelled booking staying in the list, the empty list inside `data`, the shared
  booking contract, a booking whose event has already started, the request with no token, and both
  roles. It added `bookingsOf` and `getMyBookings(token)` to the booking helper and gave the booking
  factory a fourth optional options object, leaving the four existing call sites untouched, and kept
  every case's status assertion ahead of reading `data`.
- **Assistant:** implemented the Green as one read, one serializer and no new contract —
  `findBookingsByUser` reading the caller's rows with `bookedAt` descending and the event included,
  `listMyBookings` reusing `toPublicBooking`, a `listMine` handler reading the caller through
  `callerOf`, and the guarded route on the router already mounted at `/api` — then, at the Refactor,
  corrected the two comments the Green had made stale and let the service read as the one expression
  the event list functions use. It weighed the suite's local `idsOf` and its positional assertions and
  left both deliberately, with reasons recorded in `decision-log.md`.
- **Assistant:** under the developer's per-stage permission ran typecheck, lint, a Prettier check and
  the backend suite at both stages (230 tests green), and found the repository-wide Prettier drift that
  per-file checks had hidden: the generated Prisma client is not in `.prettierignore`, and nine
  committed files lack a final newline. Both were reported rather than changed.
- **Assistant:** on request added the rule that a task labeled `RED/GREEN` in `tasks.md` carries its
  Red, Green, Refactor and documentation in one chat, after the developer decided this task's Green
  would follow its Red here instead of in a fresh chat, and then rewrote this log entry to describe the
  whole task rather than its first stage.
- **Developer:** approved the plan and its decisions, committed each stage separately (`test:`,
  `feat:`, `refactor:`), and ran the suite and Prettier checks of its own as well.

## 2026-12-12 — Phase 5: cancelling a booking (Red → Green → Refactor)

- **Assistant:** planned the task from `specs/05` (Cancellation) against the four existing booking
  suites and settled the decisions with the developer before writing anything — the refusals' order
  (exists → owner → already cancelled → event started) with no case pinning a combination the spec
  leaves open, no `EVENT_CANCELLED` refusal because the cascade owns that state, the response contract
  unchanged with `cancelledAt` asserted on the stored row, no request-body case, and the new
  `cancelBooking` helper's token required like the other booking calls'. It then wrote
  `tests/modules/bookings/cancel.test.ts` — twelve cases over the cancellation itself, the contract,
  the tickets returned, the three ownership answers, the second cancellation, the started event at
  both its far and near boundaries, the malformed id, the unknown id paired with a successful cancel,
  and the request with no token, every refusal proving the booking and the seats untouched — and added
  `cancelBooking` to the booking helper.
- **Assistant:** implemented the Green as the schema rename (`eventIdSchema` → `idParamSchema`, one
  reader for both features' UUID path parameters), `findBookingById` plus the transactional
  `cancelBookingAndReturnSeats` with its guarded `updateMany`, the `cancelBooking` rule with
  `assertBookingCancellable`, the `cancel` handler and the route; then, at the Refactor, extracted
  `hasStarted` so the event-start boundary is stated once for booking and for cancelling. It left seat
  accounting split deliberately, since consolidating it is the phase-level task that must also cover
  add-seats and the cascade.
- **Developer:** approved the plan and its decisions — choosing the rename over a duplicate schema —
  and ran and reviewed every stage's verification (Red: the twelve cases failing with 404; Green and
  Refactor: 242 tests green, typecheck, lint and Prettier clean), committing each stage separately
  (`test:`, `feat:`, `refactor:`) before the documentation update.

## 2026-12-12 — Phase 5: adding seats (Red → Green → Refactor)

- **Assistant:** planned the RED/GREEN task from `specs/05` (Adding seats), `specs/03` and `specs/01`
  against the bookings and events modules and settled six decisions with the developer before writing
  anything — the endpoint's home and contract, the exported precondition, the capacity ceiling, the
  guarded write, the started-event case, and the suite's shape with a required token. It then wrote
  `VALID_ADD_SEATS` and `addSeats(eventId, token, body)` in `tests/helpers/bookings.ts` and the
  fifteen-case suite `tests/modules/bookings/add-seats.test.ts`, which the developer ran at Red: all
  fifteen failing with 404 because the route was not mounted, while typecheck, lint and Prettier were
  clean.
- **Assistant:** implemented the Green as the exported `MAX_TOTAL_SEATS`, `assertEventActive` returning
  the row it read, `addSeatsSchema`, the status-guarded `raiseEventSeats`, `addSeatsToEvent` with
  `assertCapacityFits`, the `addSeats` handler and the guarded route; at the Refactor it gave the two
  seat guards one shape and the suite a local `fieldsRefused` helper, as `search.test.ts` has. It read
  `validate` and the error handler before relying on a service-raised 400 that names a field, and
  raised the naming the handler/service split forced (handler `addSeats`, service `addSeatsToEvent`,
  repository `raiseEventSeats`) instead of hiding it behind an import alias. The runs caught two faults
  of its own refactor — an unused `supertest` import and a signature Prettier wanted wrapped — both
  fixed before the stage was handed over, and consolidating seat accounting was left to the
  phase-level task, which also has the cascade to cover.
- **Developer:** approved the plan with one change — a status-guarded write rather than a plain update,
  so a cancellation arriving mid-request cannot reopen seats — and ran and reviewed every stage's
  verification (Red: the fifteen cases failing with 404; Green and Refactor: 257 tests green,
  typecheck, lint and Prettier clean), committing each stage separately (`test:`, `feat:`,
  `refactor:`) before the documentation update.

## 2026-12-12 — Phase 5: the event-cancellation cascade (Red → Green → Refactor)

- **Assistant:** planned the RED/GREEN task from `specs/05` (Event cancellation cascade), `specs/03`
  and `specs/01` against the events and bookings modules, and settled five decisions with the
  developer before writing anything — the suite's home, the cascade staying in the events repository,
  the status-guarded write, one instant for both stamps, and the request-window assertion. It then
  wrote `backend/tests/modules/bookings/cascade.test.ts` (ten cases: the cascade over each confirmed
  booking, the tickets, price and booking moment kept, no seats returned, other events' bookings and
  already-cancelled ones left alone, each owner's list, the stamp window, the refused second
  cancellation, a refused cancellation paired with an admin's success, and an event that has already
  started), pairing every case that asserts what survived with a booking that must move so none of
  them passes before the cascade exists. It also raised one case beyond the plan — an event that has
  already started, whose booking its owner can no longer cancel, so the cascade is its only path to
  `CANCELLED`.
- **Assistant:** implemented the Green as one transaction in `markEventCancelled` — a status-guarded
  `updateMany` whose zero count is `EVENT_CANCELLED`, then the guarded write over the event's
  confirmed bookings at the same instant, then the row read back — and corrected the two docblocks the
  change had made incomplete; at the Refactor it hoisted `expectBookingUntouched` into
  `tests/helpers/bookings.ts`, the move the cancellation suite's own decision-log entry had deferred
  until a second suite needed it, and left the Phase 3 event suite untouched. The runs caught one
  fault of its own: a new docblock line at 101 characters, rewrapped before the stage was handed over.
- **Developer:** approved the plan and decisions A–E, choosing the status-guarded write and keeping the
  paired refused-cancellation case, and ran and reviewed every stage's verification (Red: the ten
  cases failing because the cascade did not exist; Green and Refactor: the full backend suite green
  with typecheck, lint and a Prettier check clean), committing each stage separately (`test:`,
  `feat:`, `refactor:`) before the documentation update.

## 2026-12-12 — Phase 5: consolidating seat accounting (Refactor)

- **Assistant:** planned the phase's Refactor from `specs/05` business rule 1 by locating every place
  a seat counter moved and settled five decisions with the developer before writing anything — the new
  `modules/bookings/seats.ts` as the single home, the names `takeSeats`/`returnSeats`/`raiseSeats`,
  capacity validation staying with the service and the events schema, `createEvent`'s initial counters
  left in place as the documented exception, and the repository-layout line in `project-context.md`
  gaining the new file. It then created the module (three functions taking `Prisma.TransactionClient`,
  each carrying the guard its own statement needs), rewired `insertBooking`,
  `cancelBookingAndReturnSeats` and `raiseEventSeats` to call it inside the transactions they keep,
  and recorded in the cascade's and `createEvent`'s docblocks that they deliberately move no seat
  through it.
- **Assistant:** verified the transaction-client type in the generated client rather than assuming it
  (`Prisma.TransactionClient` in `prismaNamespace.ts`), kept the returned-seats statement an `update`
  so its behaviour is byte-for-byte unchanged, and re-wrapped the two docblock lines of its own that
  came out at 101 characters.
- **Developer:** approved the plan and decisions A–E, and granted one explicit permission for the
  assistant to run this stage's verification — typecheck and lint clean, `prettier --check` over
  `backend/src/modules` clean, and 267 backend tests green with no test touched — then reviewed and
  committed the `refactor:` stage before this documentation update.

## 2026-12-12 — Phase 6: the frontend application specification

- **Assistant:** planned the phase's first task from `specs/00`–`05`, `project-context.md` and the
  existing scaffold, settled the decisions it raised before writing anything (the screen inventory, the
  booking modal as the only booking surface, the money preview, the theme, the admin-route refusal, the
  data-layer homes and the storage key), then wrote `specs/06-frontend-app.md`: the route map, the
  session, the typed client and its typed failure, the query keys with the invalidation each write
  causes, the feedback states, the design foundation and the eight rules that keep the client out of
  the business. It raised the conflict between `tasks.md`'s "total price preview" and
  `project-context.md`'s "the client never does money arithmetic" rather than choosing silently, and
  found that `prettier` ignores every `.md` file before proposing a formatting check that would have
  proved nothing.
- **Developer:** approved the plan and decisions A–H, chose the design direction (a light-first warm
  editorial page with one dark hero band, a coral primary, and category treatments instead of images),
  chose exact hundredths over a float for the preview and INR display, chose the redirect with a notice
  for a non-admin on an admin route, and named the storage key `book-my-event:access-token`. Committed
  the specification on its own.

## 2026-12-12 — Phase 6: the specification reviewed against the backend

- **Assistant:** reviewed the spec against the running implementation rather than against its prose —
  `routes.ts`, `controller.ts`, `service.ts`, `token.ts` and `middleware.ts` in the auth module — and
  found two faults of its own: registration cannot start a session, because that endpoint answers
  `data.user` and no token, and the session section stored a token alone while also claiming a stored
  user renders the screens, which no endpoint can resolve. It proposed the corrections instead of
  editing: login as the only sign-in flow with registration signing in over the same login endpoint,
  the token and the login's user in two local-storage keys, the user strictly a rendering copy, the
  first protected request as the validity test, and no "who am I" endpoint invented. It also cut the
  production-level extras it had written itself — a toast beside the inline notice, a second header
  component, a type mirror of every spec, and one invalidation that bought nothing — and recorded the
  rejected browser-side token decode where the decision is read.
- **Developer:** approved all four correction groups, chose the automatic sign-in after registration
  with the credentials still in form state, and required the stored user to stay UI-only with the
  backend authoritative. Committed the revised specification, the only file the change touched.

## 2026-12-12 — Phase 6: the design foundation (Green)

- **Assistant:** planned the Green stage from the seven failing suites and `specs/06`, and settled the
  three decisions it raised with the developer before writing anything — `cn.ts` and the category
  treatment map in `src/lib/`, the field wrapper shared from the start rather than duplicated for the
  Refactor to hoist, and four notice tones with only a refusal assertive — then wrote the `@theme` block
  in `src/index.css` (role-named colours, a four-step type scale on the platform's own UI stack, one
  spacing rhythm, three radii, two elevations, and the page surface in a base layer), `src/lib/cn.ts`,
  `src/lib/categoryTreatments.ts` and the eight components — `Field`, `Button`, `TextInput`, `Select`,
  `Card`, `Badge`, `Modal`, `Notice` and `CategoryMotif`.
- **Assistant:** checked Tailwind v4's theme-variable namespaces against the official documentation
  instead of assuming them, which is what settled the naming rule the tokens follow: `--text-*` and
  `--color-*` both feed the `text-*` utility, so a name shared between the two would emit one class
  carrying two roles. It left `App.tsx` and every backend file untouched, since the layout task owns the
  shell, and reported two limits rather than hiding them: `cn` appends a caller's `className` instead of
  reconciling it (no `tailwind-merge` in the bundle), and Tailwind omits theme variables no class uses,
  so `--text-display` reaches the stylesheet when the layout names it.
- **Developer:** approved the plan and its three decisions, granted one explicit permission for the
  assistant to run the stage's verification, and committed the `feat:` stage before this documentation
  update. The Red baseline was confirmed first — 7 of the 9 suite files failing to resolve their
  component imports, the expected reason — then 9 files and 33 tests green, typecheck and lint clean, and
  the production build carrying the tokens and every role utility the components name.

## 2026-12-12 — Phase 6: the design foundation refactor pass

- **Assistant:** read the seven foundation suites and the nine components and named the duplication the
  Green had knowingly left — the field control's look and id wiring copied between `TextInput` and
  `Select`, and the focus ring restated by the button, the text input and the select. Before designing the
  fix it read the installed `eslint-plugin-react-refresh` rule instead of assuming it, and found that a
  `.tsx` component module cannot export a helper or a hook without failing `only-export-components`, which
  is what moved both to `src/lib/`. It then added `focusRing.ts` (`FOCUS_RING`) and `fieldControl.ts`
  (`fieldControlClasses`, `useFieldControl`), rewired the three components, left `Field.tsx` and every test
  untouched, and kept the badge's and notice's tone maps independent on the developer's instruction.
- **Assistant:** confirmed the outcome in the tree rather than by memory — the ring string and the control
  string each occurring once, in the new modules — and disclosed the two class-list orderings the
  composition moved, with the reason neither is a rendered change.
- **Developer:** set the scope (the ring and the field control, no shared status map), required behaviour
  and rendered output to be preserved, and ran the four verification commands himself — the suite,
  typecheck, lint and the production build all green — before committing the `refactor:` stage.

## 2026-12-12 — Phase 6: the API client, the session and the route guards (Red → Green → Refactor)

- **Assistant:** planned the RED/GREEN task from `specs/06`'s session, data-layer, caching and feedback
  sections with `specs/00` and `specs/02`, and settled the decisions with the developer before writing
  anything — the request module as the reader of the session's stored token, the `401` that ends a
  session only when it refused a token, the client's own two failure codes, the admin guard reading the
  stored role copy, the suite's fixed API address, and where the task's boundary lies. It then wrote the
  six failing suites — the session's two storage entries, the request module's address, token, envelope
  and failures, the two auth endpoints, the session's restore/sign-in/sign-out/cache-reset/refused-request
  rules, and the two guards — together with the harness they needed: the shared address, fixtures and
  auth handlers, the `refusal` builder, and the providers a screen is rendered under.
- **Assistant:** implemented the Green as the contract types (`types/api.ts`, `types/auth.ts`), the
  storage module, the request client (`ApiError`, `request`, `onUnauthenticated`, the public-endpoint
  opt-out), the auth resource module, the context and its provider, and `RequireAuth`/`RequireAdmin`.
  The developer's single run caught one fault of its own: a context callback declared with method syntax,
  which `unbound-method` rejects when a suite destructures it, fixed by declaring both as properties.
- **Assistant:** at the Refactor it read the whole implementation again and changed only what earned it —
  one `refusal` builder for the failure envelope both suites had spelled out, one `failureOf` helper for
  the client suite's six identical "read the rejection as an `ApiError`" blocks, and the three comments
  this task had made stale (`vite-env.d.ts`, `types/event.ts`, `mocks/server.test.ts`). It reported the
  two guards, the client's single envelope path and the provider's two cache clears as deliberately left
  alone, with the reason each is not duplication.
- **Developer:** approved the plan and its decisions — the login and register screens became a pending
  task of their own rather than part of this one, the stored user stays a rendering concern and never an
  authorisation boundary, only a token-carrying `401` may end a session, and no retry or refresh
  machinery is introduced. Ran the Red suite to confirm the expected failure (six suites failing to
  resolve the modules they import), granted one explicit permission for the four verification commands,
  and committed each stage separately (`test:`, `feat:`, `refactor:`) before this documentation update.

## 2026-12-12 — Phase 6: the layout, navigation and the loading/error/empty states (Red → Green → Refactor)

- **Assistant:** planned the RED/GREEN task from `specs/06`'s "Shared components", "Layout and
  navigation", "Feedback and states" and "Screens and routes" against the code already in place, and
  settled the ten decisions it raised with the developer before writing anything — the route table
  wired with no placeholder pages, `App.tsx` owning the router and `main.tsx` the providers, one layout
  wrapping every route, a guest header with the product name alone, a primitive `Skeleton` with the
  announcement in a shared loading state, presentational `EmptyState`/`ErrorState`, a guard's reason
  handled by the layout, the not-found page's single link to `/`, and the component names and homes. It
  then wrote the eight failing suites (26 cases) and reported the Red: seven suites failing to resolve
  the modules they name, and the App suite failing on the shell it still rendered.
- **Assistant:** implemented the six components, the not-found page, the route table and the providers,
  and the runs caught two faults of its own — a `navigate` promise the lint rule requires to be marked
  with `void`, and a button whose text child Prettier wants on its own lines — both fixed inside the
  stage. At the Refactor it hoisted the content column and the state surface into `lib/`, and found that
  Tailwind's scanner had been reading a docblock word as a candidate: "container" was emitting the
  whole `.container` utility, 287 bytes of dead CSS, removed by rewording one comment — after which the
  emitted stylesheet matched the previous build byte-for-byte.
- **Developer:** approved the plan and decisions A–J, granted permission to run the verification at each
  stage, reviewed and committed each stage separately (`test:`, `feat:`, `refactor:`), and asked that
  the next task — the login and register screens — be divided one stage per chat.

## 2026-12-12 — Phase 6: the login and register screens (Green)

- **Assistant:** planned the Green stage from the four committed Red suites and `specs/06`'s "Screens
  and routes", "Session" and "Feedback and states" sections, and settled six decisions with the
  developer before writing anything — how the login screen learns the interrupted route, the
  per-screen refusal reading this stage's Refactor will hoist, the values sent as typed because the API
  normalises the email, `noValidate` so the client's checks report first, a form-level refusal as a
  `Notice`, and what an unexpected fault should look like. It then wrote `lib/formChecks.ts` (the three
  shape checks and the length `specs/02` asks for), `components/RequireGuest.tsx`, the two screens with
  their controlled forms, busy submit and refusals, and mounted both under one `RequireGuest` route
  inside the layout.
- **Assistant:** fixed the bug the plan's one open decision was about — `AppLayout` had been clearing
  *every* history state, so `RequireAuth`'s `from` was destroyed before the login screen could read it
  — by emptying the entry only when it actually carried a reason, and changed nothing else there. It
  kept each submit handler synchronous at the JSX boundary (`void`ed async work) so
  `no-misused-promises` and `no-floating-promises` stay satisfied, hand-wrapped every comment and JSX
  line to Prettier's 100 columns, and kept the input handlers short for the same reason. It also
  reported that the repo-wide Prettier check still fails on 23 files that are not this stage's (the
  generated Prisma client, `index.css` among the committed files missing a final newline, the installed
  skills' YAML) and left them alone as outside the task.
- **Developer:** approved the plan with one change — narrow the layout's clearing rather than capture
  the destination in the page — and set the unexpected-fault rule (a logged, generic message, never an
  unhandled rejection) and the scope (the five planned files plus that one `AppLayout` change, no test
  edits). Granted one explicit permission for the five verification commands — 118 frontend tests green
  across 26 files, typecheck, lint and build clean, and Prettier clean on the six touched files — then
  reviewed the implementation and committed the `feat:` stage before this documentation update.

## 2026-12-12 — Phase 6: the two authentication screens' refactor pass

- **Assistant:** read both screens and named the duplication the Green had deliberately left — the two
  types, `UNEXPECTED_FAILURE`, the refusal reader and one updater per field, each stated once per
  screen — then hoisted them into `src/lib/formRefusal.ts` and `src/lib/formValues.ts`, and disclosed
  the two `refusalOf` branches no suite reaches. The chrome markup, the link treatment, the submit flow
  and the per-screen `DASHBOARD` were left as they are, with the reason each is not this stage's work.
- **Assistant:** fixed the fault its own first attempt carried: the hook's `Record<string, string>`
  constraint refused both screens, because an interface never receives an implicit index signature. The
  constraint now names the form's own fields, and the reason sits in the docblock so it is not
  "simplified" back.
- **Developer:** chose the minimal scope — the refusal reader and the field updater, no shared chrome
  component and no link constant — and granted one explicit permission for the four verification
  commands: 118 tests green across 26 files with no test touched, typecheck, lint and the production
  build clean. Asked for `project-context.md`'s "Current state" to be corrected as well, since the
  screens it still named as the phase's last task are built. Committed the `refactor:` stage before
  this documentation update.

## 2026-12-12 — Phase 6: the frontend spec's route guard count

- **Assistant:** found the phase's last open line in `tasks.md`, read `specs/06`'s data-layer table and
  the three guards in the tree (`RequireAuth`, `RequireAdmin`, `RequireGuest`), and confirmed the count
  was the only stale claim — the route table's own notes already describe both redirects — while
  flagging that the spec names no component identifier anywhere. It offered three wordings, made the
  one-line edit only after the developer chose one, and verified it by re-reading the table around it
  and searching the repository for the old count.
- **Developer:** chose the count-free wording ("the route guards") over naming the guards or correcting
  the number, so a fourth guard cannot falsify the spec, and left the Scope line's "the protected and
  admin route guards" as it is. Committed the spec change before this documentation update, and asked
  for the phase's last task to be marked complete.

## 2026-12-12 — Phase 7: the event card's Red tests

- **Assistant:** planned the Red stage from `specs/06`'s "Dashboard and search" and "Testing" sections
  with `specs/03`/`specs/04` and the backend's own event contract, and settled decisions A–H with the
  developer before writing anything — the card's states *and* its content, the started-event conflict,
  the frozen clock, the copy, the contract types, the props, the local fixture and the omissions. It
  reported the disagreement `tasks.md`, `specs/06` §Dashboard 6 and §Business rules 4 state about a
  passed start date instead of choosing silently, and confirmed the boundary the API itself uses
  (`hasStarted`, `startsAt <= now`) before pinning the card to the same one. It also checked the
  installed Vitest 5 declarations for the fake-timer form it intended (`toFake: ['Date']`) rather than
  assuming it, and re-read the project's Prettier and ESLint configuration before writing a line.
- **Assistant:** then wrote `frontend/src/components/EventCard.test.tsx` — seven cases over the four
  states and the event the card presents, with every status assertion ahead of reading a value — and
  added the `Event` contract with its two enumerations to `src/types/event.ts`, the type arriving with
  the `test:` commit because types carry no behaviour and the suite is typed against it.
- **Assistant:** under one explicit permission ran the four verification commands: the suite failing to
  resolve `./EventCard` (the expected Red, no tests run), the full suite at 118 tests green across the
  other 26 files, typecheck reporting only that missing module, and lint clean.
- **Developer:** approved the plan and decisions A–H — the control disabled with a reason rather than
  absent, with `specs/06`'s contradictory sentence to be corrected in the documentation — created the
  `feature/dashboard-search` branch, committed the `test:` stage, and granted the permission to run the
  verification commands.

## 2026-12-12 — Phase 7: the dashboard's states (Red)

- **Assistant:** planned the Red stage from `specs/06`'s "Dashboard and search" and "Feedback and
  states" with `specs/03` and the code already in place, and settled the decisions it raised before
  writing anything — the suite's home, the harness's events handler and fixture, the copy the states
  pin, the loading case's shape, and the hero band being the Green's. It reported that the task line
  names two states while the Green's own line and the spec's feedback table imply the listing as well,
  and asked rather than choosing silently, which is why no case pins the error state. It then wrote
  `frontend/src/pages/DashboardPage.test.tsx` — four cases over the loading placeholder cards and their
  announcement, the plain list asked for with no query at all, the API's answer rendered in its own
  order, and the empty state with no error — and added `TEST_EVENT` plus the `GET /api/events` handler
  to `src/test/mocks/handlers.ts`, with the fixture's start date read from the clock so it never goes
  stale. It left `EventCard.test.tsx` untouched and the error state unverified, both stated rather than
  hidden.
- **Assistant:** under one explicit permission ran the four verification commands: the new suite
  failing to resolve `./DashboardPage` (the expected Red, no tests run), 118 tests green across the
  other 26 files, typecheck reporting only the two missing modules — this suite's and the card's, whose
  Green is still ahead — lint clean, and Prettier clean on both touched files.
- **Developer:** chose the scope (loading, empty and the content listing, no error case), approved the
  plan before any file was written, committed the `test:` stage, and asked for this documentation
  update.

## 2026-12-12 — Phase 7: the filter behaviour's Red tests

- **Assistant:** planned the Red stage from `specs/06` §"Dashboard and search" 1–3 and its feedback table
  with `specs/04` and the dashboard suite already in place, and settled the decisions the stage raised
  with the developer before writing anything — the suite's home, the local-day reading of the date
  range, the seven field labels with the API's enum values for the category options, both reversed
  ranges, and the three things deliberately left unpinned. It then extended
  `frontend/src/pages/DashboardPage.test.tsx` with ten cases: each of the seven parameters read off the
  address the page asked, parsed into endpoint and parameters; the bar emptied of every filter returning
  to `GET /api/events` with no query; and both reversed ranges shown against the bound the API named,
  with no general failure beside it. It added the helpers those cases read through — a recorder over
  both list endpoints, the parsed-address readers, the local-day arithmetic, the reversed-range handler
  and the field helpers — and rewrote the suite's docblock, which had deferred the parameters and the
  refusal to this task.
- **Assistant:** checked the installed user-event's `selectOptions` before relying on the empty value
  that clears a category, and handed the two native date controls over in one change with
  `fireEvent.change`, since a keystroke sequence is not how a picker sets a day — the reason recorded in
  the helper's docblock and in `decision-log.md`.
- **Developer:** approved the plan and its decisions, asking that the cases verify the parameters
  themselves rather than that a request happened, that the clearing case empty every filter, and that the
  refusal cases mark the field the API identified; granted one explicit permission for the four
  verification commands — the suite failing to resolve `./DashboardPage` (the expected Red, no tests
  run), 118 tests green across the other 26 files, typecheck reporting only the two missing modules,
  lint and Prettier clean — and committed the `test:` stage before this documentation update.

## 2026-12-12 — Phase 7: the event card (Green)

- **Assistant:** planned the Green stage from the committed card suite and the phase's decisions, settling
  seven points with the developer before writing anything — the card alone as this chat's task, the
  `Badge` paint union, the three display-helper files, `hasStarted` staying local, and every exclusion. It
  then wrote `EventCard.tsx` — the gradient imagery band over `CategoryMotif`, the category badge, the
  name, venue, start, seats-left and price, and the `Book` control disabled with its reason in text and as
  the control's accessible description — added `lib/locale.ts`, `lib/money.ts` and `lib/dates.ts`, and
  gave `Badge` the mutually exclusive `category` prop that paints it from `CATEGORY_TREATMENTS`, because
  the neutral tone's `bg-field` beside a treatment's tint would have put two fighting classes on one
  element, which `cn`'s docblock rules out.
- **Assistant:** reported the one gap the approved decisions left — where a category's *words* come from
  — and kept them in a `CATEGORY_LABELS` map inside the card rather than widening the treatment map the
  decision log records as four fields, leaving the filter bar's task to decide whether to hoist them.
  Under the chat's explicit permission it ran the verification commands: 125 tests green with the card's
  seven included and the dashboard's Red suite the one unresolved import, typecheck reporting only that
  module, lint clean, `vite build` green with the emitted CSS carrying the card's classes
  (`bg-linear-to-br` and the concert treatment's stops among them), and Prettier clean after it matched the
  two files to what Prettier wanted — the paint union on one line after the `=`, the conditional reason
  broken across lines, both the opposite of the assistant's first hand-wrapping.
- **Developer:** approved the plan and decisions A–G, granted permission for this chat's verification
  commands, and committed the `feat:` stage before this documentation update.

## 2026-12-12 — Phase 7: the dashboard's listing (Green)

- **Assistant:** planned the stage from `specs/06` (§"Dashboard and search", "Data layer", "Query keys",
  "Feedback and states") and the Red suite already committed, and raised the one thing the plan could not
  settle alone: `DashboardPage.test.tsx` holds both the listing's four cases and the filter bar's ten,
  while `tasks.md` gives the two Green lines separately. On the developer's choice it took line 112
  alone, leaving the ten red. It then wrote `src/api/events.ts`, the first cache hook
  `src/hooks/useEventList.ts`, `EventCardPlaceholder`, `HeroBand` and `DashboardPage` with its four list
  states, and mounted `/` under `RequireAuth`.
- **Assistant:** under the developer's per-stage permission it ran typecheck, lint, a Prettier check and
  the suite: 129 passing, the four listing cases green, and the ten filter cases failing for the
  expected reason (no filter bar yet). It reported three things rather than leaving them implicit — the
  hero band sits inside the page's column because the shared layout owns the content width, the error
  state is built though no case pins it, and the suite's two event fixtures share an id, so keying the
  list by the event's own id prints React's duplicate-key warning, whose fix belongs in the fixture.
  Prettier also caught what the assistant had hand-wrapped wrongly: the hero's wrapper is one line once
  the padding moves to the section, and four of its own docblock lines ran to 101–102 columns. All were
  corrected before the stage was handed over.
- **Developer:** approved the plan and the scoping choice, granted permission for this chat's
  verification commands, and committed the `feat:` stage before this documentation update.

## 2026-12-13 — Phase 7: the search and filter bar (Green)

- **Assistant:** planned the stage from the ten committed filter cases, `specs/06` §"Dashboard and search"
  and `specs/04`, and settled six decisions with the developer before writing anything — the filtered empty
  state left to a Red task of its own, no debounce and each value sent as typed, the previous answer kept
  on screen, retries off, the hero band's anchor to the bar, and a responsive grid rather than a collapsing
  panel. It then added `EventFilterBar` and the module behind it (`lib/eventFilters.ts`: the field set, its
  blank values and each field's reading into the endpoint's parameters, with `startOfLocalDay` and
  `endOfLocalDay` joining `lib/dates.ts`), `searchEvents` in `src/api/events.ts`, the two-key read in
  `src/hooks/useEventList.ts`, the page's wiring over the existing `refusalOf`, the hero anchor, and the
  `retry: false` query client the last decision asked for.
- **Assistant:** recognised from the recorded decision that a `.tsx` module may export a component and
  nothing else (`react-refresh/only-export-components`) and moved the bar's field set into `src/lib/`
  before lint could say so, hoisted `CATEGORY_LABELS` out of `EventCard.tsx` into the treatment map so the
  bar's options and the card's badge write a category once, and re-read every file it had touched to
  confirm the state it was handing over.
- **Developer:** approved the plan and all six decisions, ran the four verification commands — typecheck,
  lint, the frontend suite with the ten filter cases green, and a Prettier check — and committed the
  `feat:` stage before this documentation update.

## 2026-12-13 — Phase 7: the filtered empty state's Red tests

- **Assistant:** planned the Red stage from `specs/06` "Dashboard and search" 7, the feedback table's
  Empty row, the "a search whose filters match nothing" edge case and the dashboard suite already
  committed, settling four decisions with the developer before writing anything — decision A, naming
  each supplied filter by the label its field carries and the value the visitor gave, with a date
  as the calendar day the control spells and a price as it was typed; decision B, one readable
  sentence inside `EmptyState`'s `children`, with no new prop on the component; decision C, a
  secondary `Clear filters` `Button` resetting the bar to `BLANK_FILTERS`; and the suite's scope. It
  then wrote the five cases — every supplied filter named, no field left empty mentioned, the
  control emptying all seven fields, the plain list asked again with no query once cleared, and the
  plain empty state keeping no such control — plus the harness they read through: the named-filter
  constants, `answerSearchWithNothing`, the function-matcher sentence reader, `namesFilter` and a
  subset filler.
- **Assistant:** reported the two things the plan could not settle alone rather than deciding them
  silently — that the filtered state's own title and the wording between its descriptions stay
  unpinned, so the Green keeps that copy, and that the field labels gain a second reader, which the
  Green or the phase's Refactor should state once. Its run of the stage's verification commands
  confirmed the Red: the five cases failing on the state naming no filter, or offering no control,
  with 139 tests green and typecheck, lint and a Prettier check clean.
- **Developer:** approved the plan with decisions A–C, narrowed the suite to the four things it had to
  verify, granted one explicit permission for the stage's verification in this chat, and committed the
  `test:` stage before this documentation update.

## 2026-12-13 — Phase 7: the filtered empty state (Green)

- **Assistant:** planned the Green from the five committed cases and `specs/06` "Dashboard and search" 7,
  settling four decisions with the developer before writing anything — the seven field labels hoisted into
  `lib/eventFilters.ts` as `FILTER_FIELD_LABELS`, one `suppliedParametersOf` read by both `filtersOf` and
  the new `namedFiltersOf`, the approved title and sentence, and a secondary `Clear filters` `Button` —
  then changed the three files the plan named and nothing else: the field set gained the labels, the shared
  reading and the naming (a category through `CATEGORY_LABELS` behind an `isCategory` predicate, so no
  cast); the bar reads each field's label from the map; the page gained `clearFilters`, which sets every
  parameter back to `BLANK_FILTERS`, and `emptyStateOf`, which chooses between the filtered state and the
  plain one.
- **Assistant:** checked the installed `@testing-library/dom` rather than assuming how it matches text —
  `getNodeText` joins only an element's direct text children, so one text node in one `<p>` is what makes
  the suite's function matcher find the sentence exactly once and leaves the plain state's own words
  unmatched — and kept the sentence to the visitor's values rather than the request's, which is what the
  day and the price assertions read.
- **Developer:** approved the plan and decisions A–D, ran the four verification commands — the five cases
  green with the existing 139, typecheck, lint and a Prettier check — and committed the `feat:` stage
  before this documentation update.

## 2026-12-13 — Phase 7: the card's states and the field set stated once (Refactor)

- **Assistant:** planned the phase's Refactor from `tasks.md` line 116 and the record's own notes — "The
  harness answers the events list, and the card's fixture stays local" (the two fixtures becoming one) and
  "The filtered empty state names the filters the bar carries" (the field set's rendering) — and put the
  scope to the developer as one question with four options rather than deciding it silently, because the
  line's wording ("shared by the dashboard and the search view") did not settle whether the card's own
  state derivation moved, whether the bar's markup changed, or both. It then wrote the approved A + B: the
  new `frontend/src/test/fixtures/events.ts` (`eventFixture`, whose start date is read when it is built,
  with `TEST_EVENT` built from it), `handlers.ts` importing that fixture instead of holding its own
  literal, both suites building from it — the dashboard's `LATER` given an id of its own, which is the
  fixture-side change the duplicate-key entry had asked for — and the bar's `FIELD_KINDS` plus a private
  `FilterField` rendering the seven fields from one entry per parameter. `EventCard`'s state derivation,
  `EventCardPlaceholder` and every test case were left untouched.
- **Assistant:** checked the installed types and configuration instead of assuming them — that a
  `ChangeEvent<HTMLInputElement | HTMLSelectElement>` handler is assignable to both controls' `onChange` by
  parameter contravariance (the spread props object), that `FieldErrors` indexes to `string | undefined`,
  and that `src/test/**` is already outside coverage, so the new module needs no config change — and kept
  the new docblocks and the wrapped arrow inside Prettier's 100 columns by hand. It ran no verification
  commands, as the developer asked, and named the four to run instead.
- **Developer:** chose the scope (A + B only, with the event fixture in a dedicated `src/test/fixtures/`
  module rather than in `handlers.ts`, and no widening to the card's shape), reviewed the change and
  committed the `refactor:` stage before this documentation update.

## 2026-12-13 — Phase 8: the booking modal's count and preview (Red)

- **Assistant:** planned the Red stage from `specs/06` §"Booking" 1–3 and business rules 2 and 3 with
  `specs/05` and the code already in place, and settled five decisions with the developer before
  writing anything — the modal's home and props, the control as a `TextInput type="number"` with
  `min`/`max` and the seats left as its hint, the exact-hundredths product as a `previewTotal` helper
  in `lib/money.ts` with a suite of its own, the count's shape check joining `lib/formChecks.ts`, and
  the count opening at one. It then wrote `components/BookingModal.test.tsx` (six cases over the
  control and the preview, rendering the modal directly so the press that opens it and the write stay
  with the tasks that own them), `lib/money.test.ts` (the ordinary products and the three amounts a
  float product answers differently) and the five count cases in `lib/formChecks.test.ts` — no
  production file was touched.
- **Assistant:** read the installed `user-event` rather than assuming it — `number` is an editable
  input type there and `editInputElement` guards number inputs with `isValidNumberInput`, so `clear()`
  and `type()` reach the control — and read the preview by the word its label carries, so a case states
  the total a visitor sees without pinning the wording between the label and the amount or any unit
  price beside it.
- **Assistant:** raised the two things the plan could not settle alone rather than deciding them
  silently — the above-bound count as a client check, which this task line asks for while `specs/06`
  business rule 2 lists only "a whole number of at least one", documented in both suites with the API's
  `INSUFFICIENT_SEATS` still the authority; and the `lib/money.ts` docblock sentence that says the
  preview arithmetic belongs to the screen, which the Green corrects. Its run of the four verification
  commands confirmed the Red — the two missing exports, the modal suite failing to resolve its module,
  144 tests green across the other 27 files, typecheck naming exactly the three symbols, Prettier clean
  — and reported the 17 `no-unsafe-call` errors as what they are: those same three missing symbols,
  reached by a lint rule the earlier Red stages' component imports never triggered.
- **Developer:** approved the plan and all five decisions, granted one explicit permission for the four
  verification commands, accepted the Red with its lint state rather than reshaping the suites for it,
  and committed the `test:` stage before this documentation update.

## 2026-12-13 — Phase 8: the booking write, My Bookings and its cancellation (Red)

- **Assistant:** planned the phase's four remaining Red lines in one session at the developer's request —
  the booking write and the seats it moves, the My Bookings list, the cancel action, and the
  cancellation — from `specs/06` §"Booking" 4–6, §"My Bookings", the invalidation table, cache rules 1–2,
  the feedback table's *Busy*, *Success*, *Refused* and *Invalid input* rows and §"Testing"'s two named
  cases, with `specs/05`'s record and summary. It settled five decisions before writing anything (the
  confirmation read by `role="status"` with the preview's figure gone; the two labels a case must find;
  the contract type, fixtures and endpoint helpers arriving with the `test:` commit; the two suites' split
  of subjects; and the busy-control case, which is wider than the line's own words), then wrote the new
  `src/types/booking.ts`, `src/test/fixtures/bookings.ts` and `src/test/mocks/bookings.ts`, five cases in
  `BookingModal.test.tsx`, two in `DashboardPage.test.tsx` and the new `BookingsPage.test.tsx` in three
  blocks — twenty cases, no production file touched.
- **Assistant:** chose what tells a real behaviour change from a mutation — the dashboard's second list
  answer carries fewer seats than a local decrement would give, and the cancellation case reads the
  refresh from the seeded cache because the seats a cancellation returns are shown on a card rather than
  on that page — and checked what it was relying on instead of assuming it: `QueryState.isInvalidated` in
  the installed `@tanstack/query-core` 5.108.7, and the frozen-clock pairing (`toFake: ['Date']` alone, so
  user-event's own delays stay real). It also read the two failing suites' evidence rather than the
  summary alone, to be sure every case failed for its intended reason.
- **Assistant:** raised the one thing it could not settle rather than deciding it silently — `specs/06`
  business rule 8 ("only a success refreshes them") disagreeing with its own `EVENT_ALREADY_STARTED` edge
  case ("the list is refreshed so the card corrects itself") — so no case pins what a refused booking does
  to the lists, and the conflict is recorded as open. Its run of the four verification commands, on the
  developer's explicit permission, confirmed the Red: 9 tests failing for the intended reasons (the two
  suites whose module does not exist yet, the dashboard's two new cases, and the seven cases the earlier
  Red left red), 144 green, typecheck naming exactly the four unbuilt symbols, lint's 17 errors all from
  those same symbols, and Prettier clean on every file this session touched — with the four files it did
  not touch reported as already unformatted before this chat and deliberately left alone.
- **Developer:** approved the plan and the five decisions, asked for all four Red lines in one session and
  one commit (departing from the one-stage-per-commit boundary, recorded in `decision-log.md` as their
  decision for this batch), and committed the single `test:` stage before this documentation update.

## 2026-12-13 — Phase 8: the booking modal, My Bookings and the cancellation (Green)

- **Assistant:** planned the batch from the five committed Red suites and `specs/06`, put the two judgement
  calls it could not settle alone to the developer before writing anything — hoist `hasStarted` into
  `lib/eventTime.ts` now, and follow business rule 8 for a refused write — then implemented all three Green
  lines against the suites unchanged: `BookingModal` over `checkTicketCount` and `previewTotal`,
  `BookingsPage` with its entries, empty state and confirmation dialog, the new `api/bookings.ts`, the three
  hooks that own the cache rules, `/bookings` mounted under `RequireAuth`, and the moved predicate.
- **Assistant:** the first verification run caught the one thing the plan had got wrong — the page rendered
  its title while the read was pending, which the suite's first case reads as "the read has settled" — so the
  loading state now owns the page and the title arrives with the answer, recorded in `decision-log.md`. It
  also normalised its own files to Prettier's actual output (the confirmation's `Notice` and a stray EOF
  newline) and reported the repository-wide drift it found rather than reformatting it inside a feature
  commit: a pre-existing `action={...}` line in `DashboardPage.tsx`, plus three files it never touched.
- **Developer:** approved the plan and both judgement calls, asked for one `feat:` commit for the three Green
  lines with a separate documentation commit after review, and granted one explicit permission for the
  assistant to run the verification — 60 focused cases and then all 177 frontend tests green, typecheck,
  lint and build clean — before committing the `feat:` stage.

## 2026-12-13 — Phase 8: the cache keys and the refresh rules get one home (Refactor)

- **Assistant:** planned the phase's Refactor from `specs/06`'s "Query keys", "Invalidation" and
  "Cache rules", the two entries the Red and Green had left for it, and put the three judgement calls it
  could not settle alone to the developer before writing anything — the module's home, one pair helper
  rather than one per write, and the suite's local key literal. On approval it created
  `frontend/src/hooks/queryKeys.ts` holding `EVENT_LISTS_KEY`, `MY_BOOKINGS_KEY` and
  `refreshEventListsAndBookings(queryClient)`, and rewired the four readers: `useEventList` composes the
  search beside the plain list's root, `useMyBookings` reads its key, and both write hooks call the one
  helper from `onSuccess` alone. It kept the helper synchronous so `onSuccess` still returns `undefined`,
  exactly as the two inline blocks did — returning the invalidations' promise would have made every
  success wait for the refetch.
- **Assistant:** updated `BookingsPage.test.tsx` to import the hoisted key instead of restating it, the
  change that suite's own docblock had asked this refactor for, and left one copy deliberately:
  `context/AuthProvider.test.tsx` seeds `['events']` and `['bookings']` as arbitrary cached content to
  prove `clear()` on signing in and out — the reset rule rather than what a write refreshes — so it
  names no key the app reads. It reported rather than edited the optional line in `specs/06`'s
  data-layer table that could name the new module, and hand-wrapped every docblock to the 100-column
  convention. It ran no commands, naming the four to run instead.
- **Developer:** approved the plan and the three judgement calls, reported the frontend suite green, and
  committed the `refactor:` stage before this documentation update.

## 2026-12-13 — Phase 9: the admin screens' Red (the four lines in one session)

- **Assistant:** planned the phase's four Red lines from `specs/06`'s "Admin screens", "Screens and
  routes", "Feedback and states", the invalidation table and the business rules, with `specs/03` and
  `specs/05`, and put the four decisions it could not settle alone to the developer before writing
  anything — the admin screens as three pages with the form as two of them, the forms returning to the
  list on success, the edit screen reading its event from the list it is reached from, and the two
  labels the amounts carry. It then wrote the new `frontend/src/test/mocks/events.ts`, the three suites
  (`AdminEventsPage.test.tsx` with seven cases, `CreateEventPage.test.tsx` with seven, and
  `EditEventPage.test.tsx` with four) and the six route cases in `App.test.tsx`, and touched no file
  under `src/` outside the tests — the three suites import the screens the Green builds, so they fail
  resolving them.
- **Assistant:** checked the installed libraries instead of assuming them — `@testing-library/jest-dom`'s
  `getSingleElementValue` reads a `number` input as a number and every other input's own value, which is
  what the amount, date and select assertions are written against, and `@tanstack/query-core`'s
  `invalidateQueries` marks a query and refetches only the ones an observer holds, so a cached mark is
  evidence only on a list the screen does not read. That is why the three refresh readings differ, and
  the reasoning is recorded in `decision-log.md`.
- **Assistant:** named the four verification commands rather than running them, then ran them under the
  developer's permission; the run found two faults of the assistant's own — an `await` inside a `waitFor`
  callback that was not `async`, and one file Prettier had not been run over beside another whose import
  it collapsed. Both were fixed and the commands re-run: the three new suites failing to resolve their
  screens, the six route cases failing on the admin addresses, 177 tests still green, typecheck naming
  exactly the three unbuilt screens, lint and Prettier clean.
- **Developer:** approved the plan and decisions A–D, granted one explicit permission for the four
  verification commands, approved the formatter fix the run needed, and committed the single `test:`
  stage before this documentation update.

## 2026-12-13 — Phase 9: the admin screens' Green (the three lines in one session)

- **Assistant:** planned the batch from the three committed Red lines and `specs/06`, and implemented
  all of them against the suites unchanged: the three admin pages (`AdminEventsPage` with its
  cancellation confirmation and its top-up dialog, `CreateEventPage` and `EditEventPage` as two
  separate forms), the four event writes in `api/events.ts` over the new request-body types, the four
  write hooks, `refreshEventLists` in `queryKeys.ts`, the seven shape checks in `lib/formChecks.ts`,
  the `datetime-local` round trip in `lib/dates.ts`, and the three routes under both guards.
- **Assistant:** checked the two mechanics the suites depend on in the installed libraries rather than
  assuming them — `Mutation.execute` awaiting the hook-level `onSuccess` before it dispatches success,
  and `invalidateQueries` starting an active query's refetch synchronously — which is what makes the
  edit form's "second read of the list" and the cached-mark readings both true.
- **Assistant:** the run found one thing the plan had not foreseen: the three `App.test.tsx` cases that
  assert a normal user is sent off an admin screen *with the reason* failed, because the layout
  captures a guard's reason at mount and a guard redirects from a route the same layout instance
  already wraps. Its first fix — capturing the reason in an effect — was rejected by the project's
  `react-hooks/set-state-in-effect` rule, so the notice is now a `ReasonNotice` keyed by the address,
  which sets no state in an effect and leaves all five of the layout's own cases passing. A second,
  smaller fault was its own: one import block in `api/events.ts` that Prettier wanted collapsed onto a
  single line.
- **Developer:** approved the plan and judgement calls A–G, fixed the boundaries for the batch (the two
  forms stay separate, the shared cache helpers are used, the duplicate-code reading stays local, no
  invented states, no success confirmation), asked for one `feat:` commit with a separate documentation
  commit after review, and granted one explicit permission for the six verification commands — the 36
  focused cases and then all 201 frontend tests green, with typecheck, lint and build clean and
  Prettier clean over every file the session touched.

## 2026-12-13 — Phase 9: the admin forms' shared shape (Refactor)

- **Assistant:** planned the phase's Refactor from `specs/06` "Admin screens" 2 and the two committed
  form pages, and settled the one open scope question with the developer before writing anything: the
  core refactor, plus the `failureMessage`/`NO_FIELDS` triplication the decision log had already named
  as this task's work. It then wrote the two new modules — `lib/eventForm.ts` for the contract side, and
  `components/EventForm.tsx`, which renders itself from one `FIELD_SPECS` entry per field and owns the
  values, the checks and the reading of a refusal — and reduced the two pages to their title, their
  write and, for the edit, the prefill with its loading, error and missing states: 267 → 57 lines and
  357 → 150 lines, with no test file touched.
- **Assistant:** checked the two constraints the design rests on rather than assuming them — that this
  project's ESLint config sets no `argsIgnorePattern`, so a per-field check takes the values alone and
  the category entry narrows its own value instead of carrying an unused argument, and that a `.tsx`
  component module may export types but nothing else, which is what puts the vocabulary in `lib/`. It
  also preserved the one behaviour a tidy-up could have dropped silently: `reset` is called on every
  press, so an API refusal goes even when a local check then refuses — which the two pages did and no
  committed case pins.
- **Developer:** approved the plan and the scope choice (the core refactor plus the `failureMessage`
  hoist), reviewed the two new modules and the rewritten pages, granted the permission for the
  verification commands, and committed the single `refactor:` stage before this documentation update.

## 2026-12-13 — Phase 10: realistic sample events (first seed item)

- **Assistant:** after loading the context, identified Phase 10 as the next phase, surfaced the one
  conflict in it (Phase 10's "the seed must not overwrite the admin" against the existing upsert and
  its pinned test) and laid out the phase's ten items; on the developer's instruction it then scoped
  the chat to the **first** item only, keeping the remaining nine for their own chats. It added
  `prisma/seed-events.ts` — six `SAMPLE_EVENTS` over the four categories, with relative start dates,
  a price range and the open, nearly-full and sold-out availability states — written as one
  transactional upsert keyed by `eventCode`, and wired it into `prisma/seed.ts` with a count in the
  summary line.
- **Assistant:** raised the two judgement calls its plan could not settle — re-runnability now versus
  at the idempotency task, and command verification versus a test now — and the developer chose upsert
  now (task 4 keeps the formal guarantee and its tests) and manual verification (`npm run seed`), with
  the formal seed suite left to task 10. No command was run and no existing behaviour, schema, env or
  frontend file was touched.
- **Developer:** approved the plan and the two judgement calls, ran `npm run seed` to confirm the six
  events are created, and committed the single `feat:` stage before this documentation update.

## 2026-12-13 — Phase 10: the seeded demo user (second seed item)

- **Assistant:** loaded the mandatory context, identified this item as the next pending one, and
  surfaced the conflict it carried: `specs/01-data-model.md` §Seeding said the seed creates only the
  admin and that "Normal users register through the API", which the assessment item contradicts. It
  proposed the narrow wording change to that paragraph and to `project-context.md` assumption 6 rather
  than implementing against a spec it knew to be false, and settled three things with the developer
  before touching a file — the `USER_*` variable naming, that the credential rules would be stated
  once in `env.ts`, and that this task writes no tests (item 10 owns the seed suite, as in item 1).
- **Assistant:** implemented the shared `accountFieldSchemas` and a private `seedIssuesError`, added
  `loadSeedUserEnv` while leaving `loadSeedEnv`'s signature and returned shape untouched so its
  committed cases stayed green, wrote `prisma/seed-user.ts`, called it from the seed entry point, and
  added the `USER_*` block to both `.env.example` files. It deliberately did not merge the two account
  writers, because item 3 diverges the admin's rule; no schema, API, frontend or test file changed.
- **Assistant:** verified with the full backend and frontend suites (267 and 201 passing), the backend
  type-check and lint, and two `npm run seed` runs — reading the rows back to confirm one `USER`
  account beside the untouched `ADMIN`, and running once with the variables absent to show the refusal
  names all three. It also diagnosed the first silent failure: the `!` in the demo password was being
  expanded by the interactive shell, which is why the values are quoted in the instructions it left.
- **Developer:** approved the plan, the `USER_*` naming and the two wording changes, ruled out new
  tests for this task, granted permission for the verification commands, and confirmed the single
  `feat:` stage was committed before this documentation update. The three variables still need adding
  to the local `backend/.env`, since the verification supplied them to the process instead.

## 2026-12-13 — Phase 10: preserving an existing admin (third seed item)

- **Assistant:** loaded the mandatory context, identified this item as the next pending line, and
  located the conflict it carries: `prisma/seed-admin.ts` upserted over the admin on every run —
  refreshing its name and password hash — and `tests/database/seed.test.ts` pinned that refresh in a
  case of its own, so the task could not be done without rewriting a committed case. It then
  implemented the rule the developer chose: a read by the normalised `ADMIN_EMAIL` before any write,
  an account already there returned untouched (row, hash and `updatedAt` all preserved, no bcrypt work
  spent, `create` reached only when the email is free), and a refusal naming `ADMIN_EMAIL` when that
  email belongs to an account that is not an admin.
- **Assistant:** raised the one rule its plan could not settle — how the seed identifies the admin
  when `ADMIN_EMAIL` is held by a normal user — offering reuse-unchanged, a refusal, and keying the
  seed on the role instead, and recorded the developer's choice in `decision-log.md`. It also
  corrected what the change made stale rather than leaving it: `loadSeedEnv`'s docblock, which said
  the seed "creates" the admin, and the admin block in both `.env.example` files.
- **Assistant:** rewrote the seeding suite's third case as a preservation case (same row id, name,
  hash and `updatedAt`, the first password still verifying and the second not) and added a case
  asserting a normal user's row is identical after the refusal, leaving the create, hashing and
  incomplete-environment cases untouched.
- **Developer:** approved the plan and the one-sentence addition to `specs/01-data-model.md`
  §Seeding, chose the refusal for the non-admin collision, granted one permission for the verification
  commands (the focused seed suite at 5/5, the full backend suite at 268, typecheck and lint clean) and
  committed the `feat:` stage before this documentation update.

## 2026-12-13 — Phase 10: an idempotent seed (fourth seed item)

- **Assistant:** loaded the mandatory context, identified this item as the next pending line, and
  checked what the code already guaranteed: every writer is keyed on the unique business key of what
  it writes, so no duplicate user or event could be created even before the task. It also found the
  one incoherence the wider question exposed — `seed-events.ts`'s `update` branch reset the counters
  and forced `status: 'ACTIVE'` while leaving `cancelledAt` behind — and put two questions to the
  developer before touching a file: whether this chat or item 10 owns the tests (a conflict the
  two earlier Phase 10 chats had recorded in opposite directions) and what a re-run should do to a
  sample event someone has booked or cancelled.
- **Assistant:** on the developer's answers — the duplicate-prevention cases here, and the admin's
  preserve-and-reuse rule for the events — replaced the upsert with one interactive
  `prisma.$transaction` whose private `sampleEventRow(tx, sample, now)` reads each sample event by
  its `eventCode` and writes only when the code is free, corrected the two docblocks the change made
  wrong — the events' "refreshed rather than inserted again" and `seed-user.ts`'s claim about a
  re-run behaving "as `seedAdmin` does" — and wrote `tests/database/seed-idempotency.test.ts` with
  three cases: the two seeded accounts, the sample events, and a sample event that changed since the
  first run surviving the second, read through the `updatedAt` witness the event suites use for a
  refused request.
- **Assistant:** ran the four verification commands under one permission and the Prettier check under a
  second — 3 new cases green, the full backend suite at 271, typecheck, lint and Prettier clean — and
  corrected its own fault after the run: an over-eager line break in the suite, where the `findMany`
  call fits the 100-column width at 99 characters, so Prettier would have collapsed it.
- **Developer:** chose the narrower test split (item 10 keeps each writer's behaviour and the
  production guards), chose preserve-and-reuse for the sample events over refreshing them, approved
  keeping the case that pins a changed sample event surviving a re-run, and committed the single
  `feat:` stage before this documentation update.

## 2026-12-13 — Phase 10: the seed's targets and the production guard (items 5–7)

- **Assistant:** loaded the mandatory context, identified Phase 10's next pending item, and read the
  seed modules, `src/config/env.ts`, both `package.json` files, `ci.yml`, the two `.env.example` files
  and the installed `prisma-cli` skill's `db-seed` reference, which documents how extra arguments after
  `--` reach the seed script, then put the decision the three items turned on to the developer: where
  the production URL comes from and how the opt-in is given.
- **Assistant:** on the answer — the production environment's `DATABASE_URL` behind
  `NODE_ENV=production`, plus an operator-typed `--confirm=production` — added `SeedTarget` and
  `loadSeedTarget` to `env.ts`, wrote the new `prisma/seed-target.ts` (strict argument reading, target
  agreement, the production confirmation, `databaseLabelOf`), turned `prisma/seed.ts` into a guarded
  entry point that resolves the target before the first writer, prints target and host/database and
  always disconnects, and gave `seed` `--target=development` with a new `seed:production` that passes
  the target alone, plus its delegating root script. It deliberately left the client singleton, the
  three writers, `.env.example`, `ci.yml`, `specs/` and the README untouched, and wrote no tests.
- **Assistant:** ran the verification under one permission — typecheck, lint and the backend suite
  green (28 files, 271 tests) — and, with Prettier reporting one trailing blank line it had left in
  `env.ts`, removed it and re-checked to "All matched files use Prettier code style!".
- **Developer:** chose the target and confirmation mechanism over the alternatives, approved handling
  items 5–7 in one chat and one commit against the one-item-per-chat rule, reviewed and committed the
  single `feat:` stage before this documentation update, and left the machine-level seed runs
  (`npm run seed` and the refused `npm run seed:production`) as their own check — with the guard's
  tests still with item 10 and the README instructions with item 9.

## 2026-12-13 — Phase 10: the secrets audit, the seeding instructions and the last seed suites (items 8–10)

- **Assistant:** loaded the mandatory context, identified Phase 10's three remaining items, and
  reviewed what was already in place before proposing anything — the five seed modules, the two
  existing seed suites, `env.ts`'s three loaders, both `.gitignore`s, the `.env.example` files,
  `compose.yaml`, `scripts/init-db.sql`, the CI workflow and the README. It put the plan's three open
  decisions to the developer — whether item 8 needs code, where the instructions live, and where the
  guard suite lives — and the recommended option was approved in each.
- **Assistant:** handled item 8 as an audit rather than a change: `git ls-files` shows only the three
  `.env.example` templates tracked, `git grep` over every tracked file for key, token, private-key and
  password patterns finds only local dev defaults, a skill placeholder, a test-only fake and the
  published demo placeholders, CI carries an explicitly throwaway signing secret, and the seed reads
  every credential from the environment, stores bcrypt hashes only and prints `host:port/db` through
  `databaseLabelOf`. The finding went into `tasks.md`, the README and the decision log — no scanner,
  no extra ignore rule.
- **Assistant:** wrote item 9's `Database seeding` section in the README — what a run creates and what
  a repeated run does, the local commands, the two-step production command with both guards, and the
  credentials-never-committed rule. It corrected its own first draft after rereading `prisma/seed.ts`:
  a missing credential is caught per-writer, so only a refused *target* is checked before the first
  writer is called, and the paragraph now says exactly that.
- **Assistant:** wrote item 10's coverage — a new `describe('loadSeedUserEnv')` in
  `tests/config/env.test.ts`, and the new `tests/database/seed-user.test.ts`,
  `tests/database/seed-events.test.ts` and `tests/database/seed-target.test.ts` (17 cases over the
  target, the confirmation and the printed label, needing no database). It read
  `tests/database/constraints.test.ts` first for the `.toFixed(2)` money idiom rather than inventing
  one, kept every price assertion exact instead of converting money to a number, left
  `tests/database/seed-idempotency.test.ts` untouched as instructed, and collapsed the loader suite's
  two near-identical issue-path helpers into one generic `issuesOf(load, source)` so the new describe
  would not become a third copy.
- **Assistant:** ran the verification under one permission — the four touched suites (53 passing, the
  five new `loadSeedUserEnv` cases included), the full backend suite at 301 passing, typecheck and
  lint clean, and the Prettier check green after it collapsed one import that fits the 100-column
  width and dropped a trailing blank line it had left in `env.test.ts`.
- **Developer:** approved the plan and the three recommended decisions, reviewed the audit finding,
  the README section and the four suites, and committed the `test:` stage before this documentation
  update.

## 2026-12-13 — Phase 11: the verification run, the test report and the README

- **Assistant:** loaded the mandatory context, reviewed every Phase 11 item, the README, the two logs
  and the project records, and put the plan's open decisions to the developer before touching a file —
  how to group the items against the one-item-per-chat rule, what the verification would run, which
  credentials to document, where the README's screenshots come from, and whether coverage, lint or an
  API endpoint table belonged in scope.
- **Assistant:** ran the four verification commands under one explicit permission (`npm run db:up`,
  `npm run migrate:test`, `npm test`, `npm run build`) and captured their output verbatim — 31 backend
  files / 301 tests in 11.06 s and 34 frontend files / 201 tests in 3.61 s, all passing with nothing
  skipped, and both production builds green — then wrote `docs/test-report.md` from those logs alone,
  with a summary table, a per-file table for each suite, the environment, both build results and an
  explicit note that coverage and lint were not run.
- **Assistant:** inspected the nine captured screenshots before referencing them and rewrote the
  README: the status, the feature list, a business-rule-to-test table, four screenshots with a link to
  the full collection, the refreshed tech-stack, repository-layout and documentation-map tables, the
  five-step local setup with its environment table, the demo accounts and the registration note, the
  test-report summary and a concise "My AI Usage" written from `ai-usage-log.md`. It also corrected the
  stale Phase 10 placeholders, the two out-of-date tables and the `Co-authored-by: 4. Cline` trailer
  typo, and refreshed the "Current state" paragraph in `project-context.md`.
- **Assistant:** on the developer's instruction, aligned the documented credentials end to end: both
  env templates now ship `ADMIN_PASSWORD="123456789"`, the README caveat that asked a reader to change
  them by hand gives way to a sentence stating that these are demo credentials the templates
  reproduce, and `prisma/seed-admin.ts` now reuses an existing admin while refreshing its password from
  `ADMIN_PASSWORD`, leaving the account's name, role, id and `createdAt` as they stand. It rewrote the
  suite case that pinned the old rule, added a repeated-run case proving the credential still verifies,
  and recorded the superseded decision in `specs/01-data-model.md`, `tasks.md` and `decision-log.md`.
- **Assistant:** explained the three pre-existing uncommitted test-file changes as cosmetic fixture
  alignment — `ChangeMe123!` → `123456789` inside inputs no assertion depends on — and left them
  untouched, reverting and committing nothing.
- **Assistant:** verified the change under the developer's permission — the two seed suites together at
  9/9 (the rewritten reuse case and the new repeated-run credential case), typecheck and lint clean, and
  the full backend suite at 302 passing, one more than the run before it — then refreshed the test
  report and the README summaries to the new figures.
- **Developer:** approved the grouping and the decisions, supplied the real seeded credentials,
  captured the nine screenshots and confirmed the collection, granted one permission for the
  verification commands, and owns the two items left open (the `prompts/` conversation exports and the
  submission bundle). It then asked for the credential alignment and the admin-password refresh, with
  tests.

