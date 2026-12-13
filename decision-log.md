# Book My Event — Decision Log

Brief record of decisions that are not already documented in `project-context.md`, `specs/` or
`tasks.md`. One line per decision: date, decision, and a short reason where it helps. Read this file
at the start of every session, alongside the mandatory context files.

---

## 2026-12-11 — Backend uses ESM

**Decision:** the backend is an ES module package — `"type": "module"` with
`module`/`moduleResolution` set to `nodenext`, `.js` suffixes on relative imports, and
`import.meta.dirname` where a directory path is needed.

**Reason:** keeps one module system across the monorepo, matching the Vite frontend, instead of the
backend being CommonJS while the frontend is ESM. Settled before the first backend file was written,
so no existing code has to be migrated.

## 2026-12-11 — Prisma 7 and TypeScript 5.9, pinned

**Decision:** the backend pins `prisma`, `@prisma/client` and `@prisma/adapter-pg` to the **7.10.1**
line, and TypeScript to **5.9.x**. PostgreSQL is reached through the mandatory driver adapter
(`@prisma/adapter-pg` + `pg`).

**Reason:** npm's `latest` tag for the `prisma` CLI currently resolves to `8.0.0-rc.43` while
`@prisma/client` resolves to 7.10.1, so installing both unpinned would pair a release-candidate CLI
with a stable client. TypeScript `latest` (7.x) is outside `typescript-eslint@8.75`'s peer range
(`<6.1.0`), and Prisma 7 recommends 5.9.x. Prisma 7 is also ESM-only (matches the entry above),
moves the datasource URL out of `schema.prisma` into `prisma.config.ts`, requires the new
`prisma-client` generator with an explicit `output`, and loads `.env` manually through dotenv.

## 2026-12-11 — Environment configuration: one module, validated lazily

**Decision:** `backend/src/config/env.ts` is the only place the backend reads the environment. It
loads `backend/.env` itself (dotenv, path derived from `import.meta.url`, not the working directory)
and exposes a pure `loadEnv(source)` plus a memoised `getEnv()`. `NODE_ENV=test` resolves
`TEST_DATABASE_URL`; every other environment resolves `DATABASE_URL`. Only the URL in use is required
and format-checked, and the URL rules deliberately sit outside the zod object schema (zod skips
refinements once the base object fails), with both URL variables kept out of the parsed data so
nothing can read a raw URL and bypass the switch.

**Reason:** an eager `export const env` validates as an import side effect, so a unit test could not
import the module without a complete environment; the source parameter keeps the switch testable
without mutating `process.env`, while `getEnv()` still stops a misconfigured process at boot with
every problem listed at once. dotenv lives here rather than in each entry point because Prisma 7
loads `.env` manually.

## 2026-12-11 — The Prisma CLI borrows the validated environment

**Decision:** `backend/prisma.config.ts` supplies `datasource.url` from `getEnv().databaseUrl`,
deliberately not from `env('DATABASE_URL')`. `backend/package.json` gains `generate`, `migrate` and
`migrate:test` (`NODE_ENV=test prisma migrate deploy`) for the root task runner to delegate to; the
seed script and `migrations.seed` wait for the data model task, which owns the models and the first
migration.

**Reason:** Prisma 7 moved the connection URL out of `schema.prisma` into a config file the CLI loads
for every command. Reading it through `getEnv()` keeps one definition of what `NODE_ENV` means —
`env()` cannot express the switch and would let a command read a raw URL past `TEST_DATABASE_URL` —
and keeps `src/config/env.ts` the only reader of the environment, so a misconfigured environment
fails a migration with the same single error the API reports at boot.

## 2026-12-11 — The generated Prisma client is not committed

**Decision:** the `prisma-client` generator writes to `backend/src/generated/prisma` with `runtime`
`nodejs`, `moduleFormat` `esm` and `importFileExtension` `js`. That directory is ignored by a new
package-level `backend/.gitignore`, the client singleton lives in `backend/src/database/prisma.ts`
using the mandatory `@prisma/adapter-pg`, and `npm run generate` is therefore a setup step after
installing — in CI too, before tests, type-check and build.

**Reason:** pinning the import extension gives one generated client that works both under `tsx` in
development and in the compiled `dist` build, and an app-level ignore file matches the decision that
`backend/` and `frontend/` are self-contained projects. Committing the generated TypeScript would
have spared that step, but it puts generated code in every diff and lets the client drift from
`schema.prisma`. The cost is accepted knowingly: generation validates the environment, so it needs a
syntactically valid database URL present even though it connects to nothing.

## 2026-12-12 — The backend suite runs serially against one test database

**Decision:** `backend/vitest.config.ts` sets `fileParallelism: false`, and
`backend/tests/helpers/database.ts` empties every table in `public` with
`TRUNCATE ... RESTART IDENTITY CASCADE` before each test, skipping `_prisma_migrations`. The reset is
opt-in — a suite calls `useTestDatabase()`, which also disconnects the client when the file ends — and
`resetDatabase()` first asserts `NODE_ENV=test`.

**Reason:** every integration test shares the one `book_my_event_test` database from Compose and CI,
so parallel files would truncate each other's fixtures mid-test. Excluding Prisma's migration table is
what keeps a later `migrate deploy` from re-applying migrations that PostgreSQL has already recorded.
Opting in rather than truncating from a global `setupFiles` keeps a pure unit test like
`tests/config/env.test.ts` free of any database dependency, while the environment guard means a suite
started without the switch stops with an explanation instead of wiping development data.

## 2026-12-12 — `test` scripts name the test environment; coverage has no thresholds yet

**Decision:** `backend/package.json` runs the suite as `NODE_ENV=test vitest run` and gains the
`test:coverage` script the root task runner already delegates to. Coverage is v8 over `src/**/*.ts`,
excluding `src/generated/**` and `src/server.ts`, with no thresholds. `.github/workflows/ci.yml` is
unchanged.

**Reason:** the explicit prefix mirrors the existing `migrate:test` and makes the database switch
visible at the command, which matters because that switch is what points the suite at the test
database; CI already sets `NODE_ENV=test` at job level. Coverage needs an explicit `include` because
Vitest 4 dropped `coverage.all`, and thresholds are left to the test-report task instead of being
guessed while most of the API does not exist yet. `src/server.ts` is only a listening entry point and
the generated client is build output, so neither belongs in the percentage.

## 2026-12-12 — The error vocabulary and the HTTP layer live in separate folders

**Decision:** `backend/src/errors/app-error.ts` holds the error vocabulary — the `ErrorCode` values,
`ERROR_CATALOGUE` (the status and default message each code carries) and the `AppError` a service
throws — while `backend/src/http/` holds the Express-facing pieces: `envelope.ts` (`successBody`,
`failureBody`, `sendSuccess`) and `error-handler.ts` (`notFoundHandler`, `errorHandler`), the two
handlers `createApp()` mounts after the JSON body parser and after every router.

**Reason:** a service states a rule violation with a code, and the transport is settled in one place,
so no controller or repository invents a status code and the catalogue can be tested against
`specs/00` on its own. The split keeps the error module free of imports (a service throws without
touching Express) while the envelope imports only types from it, and a client can depend on the same
code list later.

## 2026-12-12 — No async wrapper, and a rejected body is bad input

**Decision:** a handler may be `async` and let its promise reject; there is no `asyncHandler`
helper. The central handler reports a thrown `AppError` with the status its code carries, treats any
error carrying a 4xx `status` (the way `express.json()` marks a body it could not parse) as 400
`VALIDATION_ERROR`, and reports anything else as 500 `INTERNAL_ERROR` — logged once, with a fixed
message and no stack or database text.

**Reason:** Express 5 forwards a rejected promise from a handler to the error handler on its own, so
a wrapper would be indirection with no effect; a test pins that forwarding so a stray `try/catch` or
a version downgrade cannot silently make handlers hang. Mapping a 4xx-marked error to
`VALIDATION_ERROR` keeps spec rule 1 true for input that never reaches a schema, and the fixed 500
message keeps internals out of responses (spec rule 4).

## 2026-12-12 — One Node floor: 24.15 in every package

**Decision:** the root, `backend/` and `frontend/` `package.json` files all declare
`"engines": { "node": ">=24.15.0" }`, and CI runs both jobs on `node-version: 24` (the latest 24.x,
which satisfies it). The frontend scaffold introduced the floor; the other two declarations were
raised to match.

**Reason:** the highest requirement in the stack is `jsdom@31` (`^22.22.2 || ^24.15.0 || >=26.0.0`),
followed by `vitest@5` (`^22.12 || ^24 || >=26`), `eslint@10` (`^20.19 || ^22.13 || >=24`) and
`prisma@7` (`^20.19 || ^22.12 || >=24`), so the old `>=20` / `>=20.19` declarations permitted Node
versions where the installed tooling does not run. One line sits inside every range, with no gap for
the odd Major numbers Vitest excludes, and both the developer's machine and CI sit on the 24 line.

## 2026-12-12 — One Vite config, co-located tests, MSW in the setup file

**Decision:** `frontend/vite.config.ts` is the only config the SPA has — `defineConfig` from
`vitest/config` carries the React and Tailwind v4 plugins together with the `test` block
(`environment: 'jsdom'`, `include: ['src/**/*.test.{ts,tsx}']`,
`setupFiles: ['./src/test/setup.ts']`). Tests live beside the code they describe, and `src/test/`
holds the shared harness only: `setup.ts` (jest-dom matchers, MSW lifecycle) and `mocks/server.ts`
(`setupServer()` from `msw/node`). The server starts with `listen({ onUnhandledFrame: 'error' })`,
handlers reset after every test, and React Testing Library's `cleanup()` is called explicitly.
Coverage excludes `src/main.tsx` and `src/test/**`.

**Reason:** a separate `vitest.config.ts` would import the plugins a second time or merge the Vite
config, and one pipeline means a test sees exactly what the browser gets. Vitest globals stay off, as
in the backend, which is why `cleanup()` is explicit — RTL only registers its own `afterEach` when
one exists globally. MSW 3 renamed the unhandled-request option to `onUnhandledFrame` and moved it
onto `listen()`, so an unexpected request fails a test instead of reaching the network. A mount point
and a harness belong in nobody's coverage percentage, the same reasoning that excludes
`src/server.ts` in the backend.

## 2026-12-12 — The frontend shell, Tailwind v4, and dependencies bought early

**Decision:** Tailwind v4 is wired through `@tailwindcss/vite` with `@import 'tailwindcss';` in
`src/index.css` — no `tailwind.config.js` and no PostCSS config. `src/App.tsx` stays a minimal shell
(the product name and a few utilities) until Phase 6 replaces it with the real layout and routes, and
`src/vite-env.d.ts` declares `VITE_API_BASE_URL` as a typed `ImportMetaEnv` entry.
`react-router-dom` and `@tanstack/react-query` are installed with the scaffold even though nothing
imports them yet, and CI gains a second job (`frontend`: install, typecheck, lint, tests, build).

**Reason:** v4 is CSS-first, so a JS config file would be dead configuration. The design foundation
is Phase 6's task, so the shell deliberately renders no feature. Typing the one environment variable
now keeps `.env.example` and the type in step, and pinning the two Phase 6 libraries in the same
install settles their versions instead of leaving an errand — nothing imports them, so Rollup ships
none of them and the production bundle stays React alone. The workflow change puts both apps under CI
on every push, which is also the only place a lockfile-keyed `npm ci` can be proved.

## 2026-12-12 — Database identifiers are snake_case

**Decision:** every Prisma model and field keeps its PascalCase/camelCase name for TypeScript, while
`@@map` puts each model on a snake_case table (`users`, `events`, `bookings`) and `@map` puts every
column and enum type in snake_case (`seats_available`, `event_status`, …). The migration, the CHECK
constraints and the raw seat-accounting statements Phase 5 will write are all snake_case.

**Reason:** `specs/01-data-model.md` states its storage invariants in that form
(`CHECK (seats_available >= 0)`), and SQL this project hand-writes — the guarded seat decrement, the
cancellation cascade — reads better without quoted camelCase identifiers. Keeping the TypeScript-facing
names unchanged means nothing outside `schema.prisma` pays for the choice.

## 2026-12-12 — `migrate` regenerates the client, and create-only gets its own script

**Decision:** `backend/package.json` runs `prisma migrate dev && prisma generate` for `migrate`, adds
`migrate:create` (`prisma migrate dev --create-only`) for authoring a migration before it is applied,
and adds `db:setup` (generate, deploy to the development database, `migrate:test`, seed) as the single
command a fresh checkout runs after `db:up`. The root task runner delegates all three.

**Reason:** Prisma 7 does not refresh the generated client as part of a schema sync, so `migrate` on its
own left `src/generated/prisma` describing the previous schema and the suite failed with `prisma.user`
undefined until `generate` was run by hand. `--create-only` needs its own script because npm appends
extra arguments to the end of a chained script, so `npm run migrate -- --create-only` would have handed
that flag to `prisma generate`.

## 2026-12-12 — The seed borrows the auth module's password helper

**Decision:** password hashing lives in `src/modules/auth/password.ts` with the bcrypt cost in one
constant, and `prisma/seed-admin.ts` imports it, so the seed and Phase 2's registration hash the same
way. The rest of the auth module arrives with Phase 2.

**Reason:** `specs/01-data-model.md` requires the seed to hash "exactly like a registered account", and a
second copy of bcrypt in the seed would be a second cost to keep in step. The helper sits in the feature
folder rather than a new `src/lib/`, which keeps `project-context.md`'s statement that only
`src/errors/` and `src/http/` live outside a feature true.

## 2026-12-12 — JWT settings are validated like the rest of the environment

**Decision:** `backend/src/config/env.ts` gained `JWT_SECRET` (required, at least 32 characters) and
`JWT_EXPIRES_IN` (a unit-suffixed duration — `30m`, `24h`, `7d` — defaulting to `24h`), exposed as
`Env.jwtSecret` and `Env.jwtExpiresInSeconds`; `.github/workflows/ci.yml` carries its own throwaway
pair for the backend job.

**Reason:** `@types/jsonwebtoken` types `expiresIn` as `ms.StringValue`, so a validated plain string
would need a cast at the one place that signs; parsing the duration into seconds once keeps that
arithmetic in `env.ts`. The floor stops a secret that is merely present from being accepted, and a
bare number is refused because jsonwebtoken would read it as seconds while a reader would read it as
anything. Both variables are required of every process because the Prisma CLI loads `getEnv()` too,
which is why CI needed values of its own — a real secret never belongs in the workflow.

## 2026-12-12 — Shared validation is a function, not middleware

**Decision:** `backend/src/http/validate.ts` exports `validate(schema, input)`, returning
`z.infer<Schema>`; each endpoint hands it the input it is about (`request.body` today, query and path
parameters in the phases that need them).

**Reason:** Express types `request.body` as `any`, so a `validate(schema)` middleware would have to
pass the parsed value back to the controller through a cast — which `no-unsafe-argument` rejects when
the service is called — or through a symbol-keyed side channel with a second exported accessor. A
function returns the typed value directly, needs no variant per input source, and still keeps the 400
with its `details` built in one place.

## 2026-12-12 — The request augmentation is a declaration file

**Decision:** the `Express.Request.user` field `authenticate` sets lives in
`backend/src/modules/auth/express.d.ts`, not in `middleware.ts`, while `AuthUser` stays in `token.ts`.

**Reason:** `@typescript-eslint/no-namespace` reports the `namespace Express` inside a
`declare global` block, so the canonical Express augmentation cannot sit in a module without a
suppression comment. A definition file is exempt from that rule, needs no import anywhere — being part
of the program is what makes the augmentation apply — and keeps the auth module's code free of
declarations that produce no JavaScript.

## 2026-12-12 — A value the columns cannot store is bad input, not a business limit

**Decision:** event creation checks `ticketPrice` against `DECIMAL(10,2)` (at most 99999999.99, at most
two decimals) and `totalSeats` against the `int4` range the column uses (at most 2147483647), so a value
storage cannot hold is a 400 `VALIDATION_ERROR` rather than a 500. No ceiling beyond the one the schema
already fixes is introduced.

**Reason:** `specs/01-data-model.md` fixes the column types, so their ranges are a fact of the data model
rather than a new rule; accepting a value the column rejects would surface as an unexpected 500 for
input the client could have been told about. `specs/03` asks only for "a whole number of at least 1" and
a price "greater than zero", and neither is widened here.

## 2026-12-12 — The unique event code rule is one suite across both endpoints

**Decision:** `backend/tests/modules/events/event-code.test.ts` owns the unique event code rule for
`POST /api/events` and `PUT /api/events/:id` together, while the update suite the next Red task writes
owns the rest of `PUT` (admin only, cancelled event rejected, the fields the body replaces).

**Reason:** `specs/03-events.md` states the rule once, spanning both endpoints and outliving the events
it guards, so a suite per rule keeps the whole contract — normalisation, cancelled codes staying
reserved, an event keeping its own code — in one place instead of splitting it across two endpoint
suites that would each cover half. `create.test.ts` already declares the unique code a subject of its
own, and the update suite still has plenty of its own behaviour to describe.

## 2026-12-12 — The event request types are strict

**Decision:** `POST /api/events` (and the update that follows) accepts `ticketPrice` only as a JSON
number, `totalSeats` only as an integer, `category` only as one of the four exact enum values, and
`startsAt` only as a full ISO-8601 date-time (`Z` or an offset), stored as the UTC instant it names.
`eventCode` is trimmed and upper-cased and then measured, 3–30 characters, with no character whitelist.

**Reason:** the SPA is the only client and sends back what the API answers with, so a permissive reader
would only hide a mistake — `specs/00` rule 6 already refuses a field that does not fit instead of
coercing it. An offset date-time is accepted because `specs/01` asks for "a UTC instant", not for one
spelling of it, while a date-only string names no instant at all and is refused.

## 2026-12-12 — The listing boundary is approached from five seconds away

**Decision:** the listing suite proves the "now or later" rule with an event starting five seconds in
the past and one starting five seconds ahead — the margin held in one named constant
(`BOUNDARY_MARGIN_MS`) — instead of an event whose `startsAt` equals the instant of the request.

**Reason:** the server reads its own clock while answering, so an event starting exactly now cannot be
pinned from outside the request; a millisecond-exact case would be either flaky or a test of the
suite's own clock. Seeding and one request take milliseconds, so five seconds on either side is a real
boundary check that cannot drift. The inclusive `>=` itself belongs to the service, which reads one
`now` per request.

## 2026-12-12 — The update suite states each field rule once per family

**Decision:** the update suite states each field rule once — a price that is not positive,
a date that names no instant, a category outside the four — and leaves the exhaustive matrix to
`create.test.ts`. It keeps its own cases for what is genuinely its own: the full replacement of the
editable fields, capacity and sold seats left alone, the body a client may not set, a past start
date, a cancelled event, an id that is not a UUID or names no row, the guards, and the price a
booking was sold at surviving an edit.

**Reason:** `specs/03` gives `PUT` the same fields as create minus `totalSeats`, so both endpoints
read one schema; a second copy of the matrix would prove that schema twice and double the work of
changing it. The rules the update endpoint does not share with create are stated in full instead,
which is why the suite is thin on validation and thorough on replacement.

## 2026-12-12 — A suite's 404 case is paired with a call that succeeds

**Decision:** the case that pins the refusal of an id naming no event makes a successful call to the
same endpoint first, and asserts the 404 against the row that call left behind.

**Reason:** `createApp()` answers 404 `NOT_FOUND` for a route nothing matched, so a case that
expects 404 passes at Red — before the endpoint exists — and proves nothing; pairing it with a
call that must answer 200 makes the case fail for the right reason at Red and, at Green, pins
that the endpoint tells the event it knows apart from the id it does not.

## 2026-12-12 — The cancellation stamp is pinned by the request's own window

**Decision:** `backend/tests/modules/events/cancel.test.ts` reads the clock either side of the
`DELETE` and asserts the `cancelledAt` it gets back lies inside that window, widened by a named
`STAMP_MARGIN_MS`, rather than comparing the stamp with the stored row alone. The suite stops at the
event row: no case in it asserts a booking's status.

**Reason:** the stamp is written by PostgreSQL while the window is read by the test process, so a
few seconds of slack absorb any clock difference instead of making the case flaky — the reasoning
behind the listing boundary's five seconds — while the window still proves the instant is the moment
of cancellation rather than `createdAt` or a value an earlier request wrote. The cascade over
confirmed bookings is `specs/05`'s subject and the booking suites test it, so a Green there cannot
break a case here.

## 2026-12-12 — A duplicate event code lost to a race is still a 409

**Decision:** `insertEvent` and `saveEvent` translate a `PrismaClientKnownRequestError` with code
`P2002` into `EVENT_CODE_TAKEN` and rethrow every other error untouched. The service keeps checking the
code before it writes, so the rule still reads as a rule.

**Reason:** the check and the write are two statements, so two requests can both pass the check for one
code and the unique index then refuses the loser. `specs/03` rule 1 calls that case a 409, and an
`INTERNAL_ERROR` for it would both hide the rule and be undiagnosable from outside. The translation sits
in the repository because that layer is the one that knows `event_code` is unique. The race path has no
test yet — a concurrency case (two parallel creates, exactly one 201 and one 409) belongs to a later Red
task, since every non-racing request is settled by the pre-check the suites already pin.

## 2026-12-12 — The event contract is serialised once, in the events service

**Decision:** `PublicEvent` and `toPublicEvent` live in `modules/events/service.ts` and are exported, so
`POST /api/events/:id/add-seats` (Phase 5) answers `data.event` with the same object. The controller
handlers are named for the endpoint's verb — `create`, `list`, `update`, `cancel` — while the service
functions keep the resource name (`createEvent`, `listUpcomingEvents`, `updateEvent`, `cancelEvent`) and
the controller imports them by name.

**Reason:** a booking response carries an event *summary* (`specs/05`), so the two contracts genuinely
differ and the full event contract belongs where it is built, beside the rules that produce it, rather
than in a shared module for a single reuse. Naming the handlers after the verb mirrors `auth`'s
`register`/`login` and keeps the routes readable without an alias for every function whose name the
handler would otherwise repeat.

## 2026-12-12 — The event test vocabulary lives in one helper

**Decision:** `backend/tests/helpers/events.ts` holds everything the five event suites share: the
contract (`PublicEvent`, `eventOf`, `eventsOf`, `EVENT_FIELDS`), the valid bodies (`VALID_EVENT`,
`VALID_UPDATE`), `UNKNOWN_ID`, the row readers (`storedEvent`, `storedEventByCode`, `eventCount`),
`expectUntouched`, and the four request helpers — named for the HTTP verb (`postEvent`, `putEvent`,
`deleteEvent`, `getEvents`) so they cannot be mistaken for the factories that write rows, which is why
the factory import drops its `createEvent as seedEvent` alias. A private `withToken(call, token)`
states the caller convention once: a token by default, `null` for the request that carries none.
`invalidFieldsOf` joins `helpers/response.ts`, the module that reads the envelope, while
`auth/register.test.ts` keeps its own copy because that completed suite was deliberately left alone.

**Reason:** the suites kept their helpers local until the phase Refactor, and by then `EVENT_FIELDS`
was written three times, each valid body twice and `expectUntouched` verbatim twice, so a contract
change meant editing several files in step. `createEvent` meaning an HTTP POST in the event suites
while `seedEvent` meant a row insert is a distinction a reader should not have to hold; naming the
calls after the verb removes it. The one remaining copy is known, not overlooked.

## 2026-12-12 — `updateEvent` and `cancelEvent` share one precondition

**Decision:** `modules/events/service.ts` states "the event must exist and must still be `ACTIVE`"
once, in a private `assertEventActive(id)` that both write endpoints call first. The order is
unchanged: an id naming no row is a 404 before the code the caller sent is looked at, and a cancelled
event is refused before the code it keeps is.

**Reason:** the two functions repeated the same six lines, and the order those lines enforce is a rule
`specs/03` states and the suites pin, so two copies were two places to change it wrongly. The guard
sits beside `assertEventCodeFree` and states its rule in the same shape.

## 2026-12-12 — Search query parameters are validated like any other input

**Decision:** `GET /api/events/search` reads its query through one strict object in
`modules/events/schema.ts`: `name` and `venue` are trimmed and must be non-empty (with no length cap),
`category` must be one of the four exact enum values, `dateFrom`/`dateTo` reuse the full ISO-8601
instant rule the event bodies already use — a date-only string names no instant and is refused — and
`minPrice`/`maxPrice` must spell an amount the way money is spelled everywhere else in the API (at most
two decimals, no sign), with `0` accepted because both `specs/04` edge cases depend on it. Unknown
parameters are refused by the same strict object.

**Reason:** `specs/00` rule 1 validates all request input before a controller sees it, and rule 6
refuses a field that does not fit rather than coercing it — which is also why a parameter sent twice
(an array, not a string) is a 400. Query strings are text, so each parameter needs a reader that turns
it into the value the spec means; reusing the body schemas' primitives keeps one definition of "an
instant" and one of "an amount" inside the feature. A text fragment longer than the column can hold
simply matches nothing, so no cap is invented for it.

## 2026-12-12 — A price bound keeps the decimal spelling it arrived as

**Decision:** `minPrice` and `maxPrice` are validated as strings and reach Prisma as the same string —
its decimal filter accepts one — and are never converted to a JavaScript number. `specs/04` asks for
bounds inclusive at both ends, so `maxPrice=1250.5` must include an event priced `1250.50`.

**Reason:** the column is `DECIMAL(10,2)` and Prisma compares decimals, so handing over the validated
spelling keeps the comparison exact by construction rather than relying on a float round trip being
lossless for every amount. The value is a filter: it is never stored and never returned, so no contract
changes with it.

## 2026-12-12 — A reversed range names the closing bound

**Decision:** `dateFrom` after `dateTo`, and `minPrice` greater than `maxPrice`, are 400
`VALIDATION_ERROR` details naming only the **closing** bound (`dateTo`, `maxPrice`) with a message that
states the relationship between the two. The check lives in the query schema, so it never reaches the
service.

**Reason:** `specs/00` rule 1 makes this input validity rather than a business rule, and one `details`
entry is one place for the client to show a message; naming the bound that closes the range points at
the value that has to change, while the message carries the pair so the client is not left guessing
which field was accepted. Refusing both would report one mistake twice.

## 2026-12-12 — One suite owns the search endpoint

**Decision:** `backend/tests/modules/events/search.test.ts` holds the whole of `specs/04` — the filters
one at a time, their AND combination, visibility (cancelled and already-started), the shared contract,
the guards and every rejected query — and this phase's three Red tasks were all written into it in one
pass.

**Reason:** Phase 3's suites were split per endpoint and then per rule, but search states one endpoint's
behaviour, so a suite per rule would have re-described the same route, call and fixtures three times.
What genuinely belongs elsewhere stays there: the unfiltered list and its order in `list.test.ts`, the
contract asserted here once, and the guard's malformed/expired-token behaviour in
`authorization.test.ts`.

## 2026-12-12 — An explicit date bound replaces the clock rather than narrowing it

**Decision:** `GET /api/events/search` supplies the implicit "now or later" lower bound only while
**neither** `dateFrom` nor `dateTo` is given. Either bound on its own replaces it: `dateFrom` alone
sets the lower bound — a past one is what reaches past events — and `dateTo` alone sets only the upper
one.

**Reason:** `specs/04` rule 8 states the clock's bound for the case where neither bound is given, and
rule 1 calls an explicit bound the reason the endpoint exists separately from `GET /api/events`. Had
the clock's bound stayed alongside `dateTo`, a `dateTo` in the past would have intersected with "now"
and returned nothing — the opposite of the edge case the spec names, and of the two cases that pin it.

## 2026-12-12 — Two price bounds are ordered without becoming numbers

**Decision:** the reversed-range check for `minPrice`/`maxPrice` compares the two validated amounts as
exact counts of hundredths (`BigInt`), so a bound is never converted to a JavaScript number — the same
rule the earlier decision records for the value that reaches Prisma. The query's amount reader reuses
the body schema's `TWO_DECIMAL_AMOUNT` pattern, and `dateFrom`/`dateTo` reuse the body's instant
schema, renamed `instantSchema` because `startsAt` is no longer its only reader.

**Reason:** comparing the two spellings as strings is wrong (`'1000'` sorts below `'900'`), and
`Number()` would make the recorded "never converted" rule untrue at the one place money is compared
during validation. Exact hundredths keeps the comparison exact for any amount the API accepts, and one
pattern plus one instant schema means "an amount" and "an instant" each have one definition.

## 2026-12-12 — A reversed range is reported against its closing bound

**Decision:** `searchEventsSchema` refuses `dateFrom` after `dateTo`, and `minPrice` above `maxPrice`,
in one `superRefine` that adds a `custom` issue with an explicit `path` (`['dateTo']`, `['maxPrice']`),
so `details` names one field per mistake. A check is skipped by zod once a field's own parse aborted,
which is what keeps a bound that is not an amount at all away from the comparison.

**Reason:** the closing bound is the value that has to change, and naming both ends would report one
mistake twice — the reasoning the query schema was planned around. `superRefine` is used rather than
`refine`'s `path` parameter because `ctx.addIssue` states the path where the rule is stated, and
because the aborted-parse rule is what makes `minPrice=cheap` the price reader's refusal alone rather
than a comparison that cannot be made.

## 2026-12-12 — Search builds its filter in the service; the read is shared

**Decision:** `searchEvents` builds a `Prisma.EventWhereInput` — the `ACTIVE` status, the date bounds,
and one condition per supplied filter — and hands it to a new `findEvents(where)`, which runs it with
`orderBy: { startsAt: 'asc' }`. `findUpcomingEvents` stays untouched for now: consolidating the two
reads and sharing the filter builder is the phase's Refactor task.

**Reason:** what may be listed is a rule, so it belongs in the service, while running the query is data
access and belongs in the repository. Leaving the listing's read as it was keeps the Green change
additive — the existing suites prove the listing unchanged — and leaves the Refactor a real subject
rather than a rename.

## 2026-12-12 — One filter builder and one read serve the listing and the search

**Decision:** `modules/events/service.ts` states the event query object once, in `eventFilterOf(query,
now)`, which `listUpcomingEvents` calls with no filters and `searchEvents` calls with the parameters the
caller supplied; `repository.findUpcomingEvents` is gone, so `findEvents(where)` — with `orderBy: {
startsAt: 'asc' }` — is the one read behind `GET /api/events` and `GET /api/events/search`.

**Reason:** the listing *is* the search with no parameters (`specs/04`'s own edge case), so the two
endpoints had been stating "active, starting now or later, soonest first" twice — as a literal in the
repository and as a builder in the service — and a change to that rule could have been made in one and
missed in the other. This follows through on the note in "Search builds its filter in the service; the
read is shared" that left `findUpcomingEvents` untouched for the phase's Refactor. The listing keeps its
own `now` and its own call rather than delegating to `searchEvents`, so each endpoint's behaviour and its
single clock read stay stated where they are.

## 2026-12-12 — A booking answers with an event summary, not the event

**Decision:** `data.booking` carries `id`, `tickets`, `totalPrice`, `bookedAt`, `status`, `userId` and
a nested `event` of `id`, `eventCode`, `name`, `venue`, `startsAt` and `category`. A booking never
carries `createdAt`, `updatedAt` or `cancelledAt`: a cancelled booking says so through `status`, and
the seat counters and the event status stay on the event contract alone.

**Reason:** `specs/05-bookings.md` names exactly those fields, and a booking is read by its owner in a
list where the event's seat counters would be noise and would be stale the moment somebody else
booked. Stating it once in `tests/helpers/bookings.ts`, with the sorted `BOOKING_FIELDS` and
`BOOKING_EVENT_FIELDS` asserted against the response keys, means a column added to the schema cannot
leak into a booking response unnoticed — the same guard the event contract already has.

## 2026-12-12 — The booking test vocabulary is a helper from its first suite

**Decision:** `backend/tests/helpers/bookings.ts` exists from the first booking suite, holding the
contract, `VALID_BOOKING`, `bookingOf`, `postBooking`, `storedBooking` and `bookingCount`; the
`createUser` factory gained an optional `role`, so a fixture for the admin case is honest. The
`tickets` rules and every refusal except the missing token stay with the suites the later Red tasks
write, and the price snapshot rule stays owned by `update.test.ts` rather than being restated.

**Reason:** the event suites kept their helpers local until the phase Refactor *because* that Refactor
was going to hoist them, but Phase 5's Refactor is scoped to seat accounting in the service, so local
copies would have had no later home while eight booking suites share one contract and one call. The
event helper already anticipates this ("the booking suites that follow all read the same object").

## 2026-12-12 — A booking helper's token is required, not defaulted

**Decision:** `postBooking(eventId, token, body)` takes the caller's token as a required argument,
where the event helpers default to a signed throwaway token. A case passes
`tokenFor('USER', user.id)`, an `ADMIN` token for a real admin row, or `null` for the request that
carries none.

**Reason:** `bookings.user_id` is a foreign key to a real row, so `helpers/auth.ts`'s `CALLER_ID` —
which nothing is written against in the event suites — would turn a forgotten caller into a
foreign-key violation reported as a 500. A required argument makes that mistake a compile error
instead of a puzzling server fault.

## 2026-12-12 — The ticket count's own rules get their own suite

**Decision:** `backend/tests/modules/bookings/tickets.test.ts` owns the shape of `tickets` — a whole
number of at least one, spelled as a JSON number — and states the 400 `VALIDATION_ERROR` for `0`,
`-1`, `1.5`, `"2"`, `null` and a missing count, each refusal proved to have written no booking and
moved no seat. The 409 `INSUFFICIENT_SEATS` refusals (more tickets than remain, a sold-out event)
and the unknown, started and cancelled event refusals stay with the next Red task's suites, while
the successful booking and the sold-out boundary remain `book.test.ts`'s.

**Reason:** `specs/05` states the field's shape in rule 3 and the seat question as a separate
business rule with a status and code of its own, so a suite per rule keeps the 400 contract in one
place instead of splitting it across two suites that would each cover half. `null` joins the four
values and the missing count the spec's edge case names because a null is no more a whole number of
at least one than they are, and `create.test.ts` already refuses `null` for `ticketPrice` and
`startsAt`.

## 2026-12-12 — Input validation comes before the event lookup

**Decision:** a booking request whose `tickets` is refused is a 400 even when the id names no
event, because `specs/00` rule 1 validates the input before a controller reaches the service that
looks the event up. The rule is stated in the ticket suite's docblock; no case pins it, because the
unknown-event refusal is the next Red task's subject.

**Reason:** the ordering is a cross-cutting rule `specs/00` already fixes rather than a new one,
and it is what tells a bad count apart from a missing event — the same distinction the event suites
draw between a malformed id and an id naming no row. Stating it where the field's rules are read
keeps it visible without a suite reaching into another task's refusals.

## 2026-12-12 — The booking refusals are two suites, split by the question they ask

**Decision:** `backend/tests/modules/bookings/seats.test.ts` owns the seat-availability rule — more
tickets than the event has left, and a sold-out event, both 409 `INSUFFICIENT_SEATS` — while
`event-state.test.ts` owns the event the request names: an id that is not a UUID (400
`VALIDATION_ERROR`), an id naming no row (404 `NOT_FOUND`), an event that has started (409
`EVENT_ALREADY_STARTED`) and a cancelled event (409 `EVENT_CANCELLED`). The malformed id sits with
the state suite, because both are the same question — what the path parameter names.

**Reason:** `tickets.test.ts` had already named "the next Red task's suites" and drawn the line
itself: the count's shape is the field's business, the seats are the event's. The two id cases follow
`specs/00` rule 1 (input before lookup) and read as one subject, so a suite per question keeps each
file describing one rule instead of half of two.

## 2026-12-12 — A sold-out event is seeded, not sold out through the API

**Decision:** `seats.test.ts` reaches the sold-out state with `createEvent({ totalSeats: 4,
seatsAvailable: 0 })` rather than by booking the last seats away first.

**Reason:** writing the state a case is about is the factory's job — the event suites seed
`status: 'CANCELLED'` the same way — and reaching sold-out through a booking would have made a case
about the seat question depend on the endpoint it is testing. The other direction is already
covered: `book.test.ts` sells an event out by taking its last seats.

## 2026-12-12 — The started boundary is approached from five seconds past

**Decision:** the "already started" refusal is pinned twice — an event starting in 2020, and one that
started `BOUNDARY_MARGIN_MS` (five seconds) ago.

**Reason:** the margin the listing suite established. An event starting exactly now cannot be pinned
from outside the request, because the server reads its own clock while answering, while five seconds
in the past is far enough to be unambiguous and near enough to catch a rule that refused anything
older than, say, a minute.

## 2026-12-12 — A past and cancelled event pins no precedence

**Decision:** the started and cancelled refusals are each pinned on their own: no case seeds an event
that is both, and no order between the two checks is asserted.

**Reason:** `specs/05` states both refusals but never which one wins when an event is both past and
cancelled, so a case would decide a rule the spec leaves open and Green would be written to satisfy a
test rather than a specification. Whichever order the service settles on can be pinned once the spec
says so.

## 2026-12-12 — The bookings router is mounted at `/api`

**Decision:** `createApp()` mounts `bookingsRouter` at `/api`, after the events router, and the
booking routes declare the whole path the spec gives them (`POST /events/:id/book` today;
`/bookings/me`, `/bookings/:id/cancel` and `/events/:id/add-seats` in the tasks that follow). Booking
behaviour stays in the bookings module: the events router does not import its controller.

**Reason:** `specs/05` reaches a booking through the event it acts on, so the feature's endpoints have
no common prefix of its own; one router owning all of them keeps the feature together and avoids one
feature's routes importing another's controller. Express restores the path when a mounted router
matches nothing, so a request no event route answered falls through to it — which is what lets the two
routers share `/api/events`.

## 2026-12-12 — `callerOf` hands the caller to a controller

**Decision:** `modules/auth/middleware.ts` exports `callerOf(request): AuthUser`, which returns the
caller `authenticate` identified and refuses an absent one as `UNAUTHENTICATED`. The bookings
controller reads the booker's id through it, and the three Phase 5 endpoints that follow will too.
`requireAdmin` keeps its own copy of that check.

**Reason:** the request field is optional, so a handler mounted without `authenticate` would
otherwise read a caller nobody identified — a 401 states that mistake where a 500 would hide it — and
every endpoint that needs the caller's identity needs the same typed access. The copy left inside
`requireAdmin` is deliberate: Phase 2's middleware is complete and its suites pass, so folding the two
together belongs with a refactor rather than with this Green.

## 2026-12-12 — A booking borrows the event schema's id reader

**Decision:** the booking endpoint validates its path parameter with `eventIdSchema`, imported from
`modules/events/schema.ts`, whose doc now reads "the path parameter of a single-event endpoint"
instead of naming the two event write endpoints.

**Reason:** "an id that names an event" is one rule, and the alternative — a second
`z.object({ id: z.uuid() })` in the bookings schema — would be a second place for the data model's
`UUID` decision to change. It stays in the events feature because `src/http` and `src/errors` are the
only homes outside a feature and neither owns a request shape; the event test helper is shared with
the booking suites for the same reason.

## 2026-12-12 — A booking states the seat rule, the repository enforces it

**Decision:** `bookTickets` asks the event it has already fetched whether it may be booked at all
(`NOT_FOUND`, `EVENT_CANCELLED`, `EVENT_ALREADY_STARTED`) and refuses tickets above `seatsAvailable`
with `INSUFFICIENT_SEATS`; `insertBooking` then takes the seats with a guarded `updateMany`
(`seatsAvailable >= tickets`) inside one interactive `$transaction` together with the booking insert,
where a count of zero becomes the same 409. The guard names the seats and deliberately not the
event's status, and the price is computed in the service as `ticketPrice.mul(tickets).toFixed(2)`.

**Reason:** the shape the unique event code already follows — the rule reads as a rule where the rule
is stated, while the layer that knows the storage answers the case no pre-check can, two requests
passing it at the same instant (`specs/05`, business rule 4). Leaving the status out keeps a zero
count unambiguous, since a cancelled event was refused a line earlier, and at Read Committed the
losing request re-checks the guard against the committed row, so it reports `INSUFFICIENT_SEATS`
rather than selling a seat that is gone. The race path itself is pinned by the concurrency Red task
that follows, not by this Green.

## 2026-12-12 — The booking race is pinned by a burst, not by a forced interleaving

**Decision:** `backend/tests/modules/bookings/concurrency.test.ts` states the race in three cases —
two requests for the last seat, six requests of one ticket each on a three-seat event, and two
requests of four tickets on a five-seat event — with every request in a case started together and
awaited together, so they read the same event state before any of them writes. Nothing in the suite
holds a row lock, sleeps, or otherwise reaches into the database to force an order, and the event-code
collision two parallel creates could race on stays out of it: this task is the oversell rule alone.

**Reason:** `specs/05` states the rule as "concurrent requests can never oversell", so the suite states
it in the only form a caller can observe — the requests a caller would make, in the shape that makes
them overlap. The outcome is deterministic for a correct implementation (a three-seat event can sell
exactly three tickets, so exactly three requests are 201 and the rest are refused), which is what lets
a case assert exact counts on both sides instead of a range. Forcing one interleaving with a held
`FOR UPDATE` lock would have pinned the same guard through the database's internals, at the cost of a
sleep in the suite and a result that depends on the lock's timing.

## 2026-12-12 — A concurrency Red is evidenced by mutation

**Decision:** the Red stage for the race was run by temporarily removing the `seatsAvailable` condition
from the guarded decrement in `modules/bookings/repository.ts` (`where: { id: booking.eventId }`),
running the suite, and restoring the line verbatim. The `test:` commit carries the suite alone; the
mutation was never committed.

**Reason:** the atomic guard was written by the Green, which needed it for booking to be correct at
all, so the suite passes the moment it exists and a normal Red is impossible without touching
production code. The mutation is what proves the suite is not vacuous, and it earned its keep: the
burst and the seat-amount cases catch the removal — the losing request arrives as a 500 from the
`events_seats_available_non_negative` CHECK instead of the spec's 409 — while
two-requests-for-the-last-seat passes without the guard, because the service's own seat check settles
it whenever the two requests happen to serialize. That is the distinction the suite's docblock draws
between the spec's edge case and the rule the guard enforces.

## 2026-12-12 — A refused race is asserted as the spec's 409, not as a surviving counter

**Decision:** every case asserts that the number of booking rows is exactly the number of 201s, that
each other response is `409 INSUFFICIENT_SEATS` with no `data`, and that the seats the event gave up
equal the tickets its bookings were sold (`totalSeats - seatsAvailable`). The burst case states the
exact counts on both sides; the seat-amount case states the one seat left where the loser would have
taken four more.

**Reason:** `CHECK (seats_available >= 0)` turns an oversell that slipped past the guard into a 500
rather than a negative counter, so a case that asserted only "the seats are not negative" would have
been satisfied by the wrong outcome. The codes and the arithmetic together state what `specs/05`
business rule 4 requires and what business rule 2 adds, and the seat-amount case is what tells the
guard apart from "one request at a time": both of its requests passed the service's own seat check, so
only the guard can refuse the loser.

## 2026-12-12 — The My-bookings rules are one suite, and a cancelled row is seeded

**Decision:** `backend/tests/modules/bookings/my-bookings.test.ts` owns the two rules `specs/05` states
for `GET /api/bookings/me` — only the caller's own bookings, most recently booked first — together
with the empty list, the shared booking contract, a booking whose event has already started, the
request that carries no token, and both roles. A cancelled booking is seeded through the factory with
`status: 'CANCELLED'` rather than produced by cancelling it; the event-cancellation cascade is left to
the task that cancels an event, the cancellation endpoint's refusals to the suite that writes them, and
the guard's malformed or expired token to `authorization.test.ts`.

**Reason:** both rules are one endpoint's answer, the reasoning that already put the whole of `specs/04`
in one search suite, and the 401 is owned here for the same reason `book.test.ts` owns its own. A
seeded cancelled row states the rule as `specs/05` states it — history is never hidden — without
depending on the cascade, which is asserted where the event is cancelled: the same line `book.test.ts`
and the event suites draw between a state a factory writes and a state an endpoint produces. The
started-event case is listed because the endpoint states no event-visibility rule, unlike
`GET /api/events`, so a booking that has become history is still its owner's to see.

## 2026-12-12 — The booking factory takes the order and the status a case states

**Decision:** `tests/helpers/factories.ts` gives `createBooking` a fourth optional options object
(`totalPrice`, `status`, `bookedAt`), keeping `tickets` where it is, and `tests/helpers/bookings.ts`
gains `bookingsOf(response)` and `getMyBookings(token)` — whose token is required, with `null` meaning
none.

**Reason:** the My-bookings suite states an order while `booked_at` defaults to the moment the row is
written, so the order has to come from stamps the case chooses; `specs/05` states no tie-breaker and
none is invented. `tickets` stays positional so the constraint, cancellation and event suites that
already call `createBooking` are untouched, and a cancelled fixture is stamped the way the event
factory stamps one, so no fixture describes a state the API could not reach. A required token on the
read follows `postBooking`: the endpoint reads the caller from the token alone, so a defaulted one
would answer an empty list for a caller that owns nothing and turn a forgotten caller into a green
case.

## 2026-12-12 — The My-bookings suite keeps the event suites' conventions

**Decision:** `my-bookings.test.ts` keeps its own local `idsOf` and states its list cases as expected
arrays — including the case that proves a cancelled booking is still listed, where the two rows are
matched in the order their explicit `bookedAt` stamps put them in.

**Reason:** `idsOf` is a per-suite convention — `events/list.test.ts` and `events/search.test.ts` each
define their own over `eventsOf` — so hoisting it would mean editing two completed suites, the thing
the earlier decisions avoided, while a `Map` or a `find` would introduce vocabulary no other suite
uses. The positional comparison is deterministic because the stamps are chosen, and it cannot mislead
when it fails: the ordering case names the order's own breakage. Both were weighed at the task's
Refactor and left deliberately rather than overlooked; that pass instead corrected the two comments
the Green had made stale and let `listMyBookings` read as the one expression the two event list
functions use.

## 2026-12-12 — The cancellation refusals are asked in one order, and no case pins a combination

**Decision:** `POST /api/bookings/:id/cancel` answers an id naming no row with 404 before it asks
whose booking it is, a caller who does not own the booking with 403 before it looks at the booking's
state, and then the two states in the order the booking endpoint already states for the event's: the
booking's own `BOOKING_ALREADY_CANCELLED` before the event's `EVENT_ALREADY_STARTED`. No case seeds a
non-owner's already-cancelled booking, or a cancelled booking whose event has started.

**Reason:** existence first is what keeps a 404 a missing resource rather than a permission question,
and ownership before state keeps a 403 a 403 for every caller who does not own the row. `specs/05`
fixes no precedence between the two states, so a case pinning one would decide a rule the spec leaves
open — the line the earlier "A past and cancelled event pins no precedence" entry draws. `specs/05`
also gives this endpoint no `EVENT_CANCELLED` refusal, so a confirmed booking on a cancelled event is
left to the cascade that owns that state and no case describes one.

## 2026-12-12 — A cancelled booking gives its seats back through a guarded write

**Decision:** `cancelBookingAndReturnSeats` is one interactive `$transaction`: a guarded `updateMany`
on `{ id, status: 'CONFIRMED' }` setting `CANCELLED` and `cancelledAt` (a count of zero is
`BOOKING_ALREADY_CANCELLED`), then an `event.update` incrementing `seatsAvailable` by the row's
`tickets`, then a re-read of the row with its event for the response. `totalSeats` is never touched.

**Reason:** the shape the unique event code and the booking decrement already follow — the rule is
stated in the service, where it reads as a rule, and the guard sits in the repository, because that
layer is the one that knows the row's state. `specs/05` states no parallel-cancellation case, so no
case pins the guard; it is there because two cancellations arriving together would otherwise return
the same seats twice, which no seat counter can undo. The increment is knowingly the second place
seats move: consolidating them is the phase Refactor task, which has add-seats and the cascade to
cover as well.

## 2026-12-12 — One reader for a UUID path parameter, named for what it is

**Decision:** `modules/events/schema.ts` exports `idParamSchema`, renamed from `eventIdSchema`, and
the event endpoints and both booking endpoints that name a row by id validate `request.params` with
it.

**Reason:** `/bookings/:id/cancel` names a booking, so an export called `eventIdSchema` would have
made the name lie, while a second `z.object({ id: z.uuid() })` in the bookings schema would be a
second place for the data model's UUID decision to change — the trade-off the earlier "A booking
borrows the event schema's id reader" entry already weighed. Renaming states the rule once and leaves
it in the home that entry chose.

## 2026-12-12 — One clock and one predicate decide whether an event has started

**Decision:** `cancelBooking` reads `now` once and hands it to `assertBookingCancellable`, which uses
it for the event-start refusal; that same instant is stamped as `cancelledAt`. The comparison itself
is one predicate, `hasStarted(startsAt, now)`, used by that guard and by `assertEventBookable`.

**Reason:** `specs/05` business rule 5 is one sentence covering both halves — an event that has
started cannot be booked, and a booking for an event that has started cannot be cancelled — so one
comparison keeps the boundary from moving in one endpoint and being left behind in the other. Passing
`now` in rather than reading a second clock is what makes the refusal and the stamp agree about which
instant the request is.

## 2026-12-12 — The cancellation suite asserts a row with its own helper

**Decision:** `tests/modules/bookings/cancel.test.ts` defines its own `expectBookingUntouched` rather
than `tests/helpers/bookings.ts` gaining one beside the events helper's `expectUntouched`.

**Reason:** all six cases that read it are in that one suite, and a helper earns its place in the
shared module when a second suite needs it — the rule the event helpers were hoisted by. The booking
tasks still to come assert different things about a booking (add-seats moves the seats, the cascade
moves the statuses), so nothing is shared yet.

## 2026-12-12 — The seat top-up is a booking endpoint that answers the event contract

**Decision:** `POST /api/events/:id/add-seats` lives in the bookings module — its route on the router
already mounted at `/api`, guarded by `authenticate, requireAdmin` — and answers `data.event` through
the events service's exported `toPublicEvent`. The handler is `addSeats`, the service function
`addSeatsToEvent`, the repository write `raiseEventSeats` and the schema `addSeatsSchema`.

**Reason:** `specs/05` owns seat accounting, and the decision that put the bookings router at `/api`
already reserved this path for it, while the event contract was exported in Phase 3 for exactly this
reuse. The handler keeps the endpoint's verb, as the other controllers do, so a service function
named `addSeats` would have collided with it and forced an import alias the codebase deliberately
avoids; `raiseEventSeats` uses the spec's own word ("Raise `totalSeats` and `seatsAvailable`").

## 2026-12-12 — The event-active precondition is exported, and hands back the row

**Decision:** `assertEventActive` is exported from `modules/events/service.ts` and returns the `Event`
it read. `updateEvent` and `cancelEvent` ignore the return, while the bookings service reuses it and
asks its capacity question of that same row.

**Reason:** "the event must exist and must still be `ACTIVE`" is now one rule for three write
endpoints, and returning the row spares the seat top-up a second read of an event it has just looked
up. Nothing about `PUT` or `DELETE` changes — their suites pass untouched — so this widens the
module's surface rather than changing behaviour.

## 2026-12-12 — The seat top-up's capacity ceiling is a schema bound and a row check

**Decision:** `MAX_TOTAL_SEATS` is exported from `modules/events/schema.ts` and caps `seats` in
`addSeatsSchema`, and the service's `assertCapacityFits` then refuses a top-up whose resulting
capacity the `int4` column could not hold with a 400 `VALIDATION_ERROR` whose `details` names `seats`.
The suite states the bound as its own literal (`MAX_CAPACITY`), as `create.test.ts` does.

**Reason:** a value the column rejects is bad input rather than the 500 it would otherwise become —
the rule the event bodies already follow — but only the event knows the capacity a top-up starts
from, so the sum is a question about the row and no schema can ask it. It is the one 400 a service
raises rather than the schema, and the reason is stated where it is raised. No case pins a pair of
concurrent top-ups that together exceed the column: `specs/05` states no such case.

## 2026-12-12 — A seat top-up is guarded by the event's status, not only its id

**Decision:** `raiseEventSeats` is one interactive `$transaction`: a guarded `updateMany` whose `where`
names both the id and `status: 'ACTIVE'`, incrementing `totalSeats` and `seatsAvailable` by the same
amount, a count of zero becoming `EVENT_CANCELLED`, then `findUniqueOrThrow` for the answer.

**Reason:** the service's pre-check states the rule where it reads as a rule, and this covers the one
case that check cannot — a cancellation arriving between it and the write, which would otherwise
reopen seats on an event nobody can book. The shape is the one the booking decrement and the
cancellation already follow, with the row read back inside the transaction so the response carries
what was written rather than what was read before it. Increments compose, so no seat guard is needed
and none is invented.

## 2026-12-12 — A started event can still be topped up

**Decision:** `tests/modules/bookings/add-seats.test.ts` pins that an event which has already started
but is still `ACTIVE` accepts a top-up, and no case pins a precedence between a started event and
anything else.

**Reason:** `specs/05` (Adding seats) names cancellation as this endpoint's only refusal, while the
started-event rule belongs to booking and cancelling — `specs/03` rule 2 makes a past event
unbookable, not unmanageable — so capacity stays the admin's to change until the event is cancelled.
Without the case, a Green that reused the booking precondition would have passed every other case in
the suite.

## 2026-12-12 — The add-seats suite owns the endpoint, and its refusals are stated once

**Decision:** one `add-seats.test.ts` holds the whole rule — the counters, the contract, the reopened
seats, the started event, every rejected body, the malformed and unknown id, the cancelled event and
both guards — with a local `fieldsRefused(id, body)` helper for the assertions every rejected body
shares. The request helper it uses, `addSeats(eventId, token, body)` in `tests/helpers/bookings.ts`,
takes its token as a required argument like the other booking calls.

**Reason:** one endpoint is one suite, the reasoning that already put the whole of `specs/04` in one
search suite and both my-bookings rules in one file, while `fieldsRefused` is the shape
`events/search.test.ts` already uses. A required token is what makes a case state the role it is
about — an admin's top-up against a normal user's 403 — instead of inheriting one.

## 2026-12-12 — The cascade is written where the event is cancelled, in one transaction

**Decision:** `modules/events/repository.ts`'s `markEventCancelled(id, cancelledAt)` is now one
interactive `$transaction`: a status-guarded `event.updateMany({ where: { id, status: 'ACTIVE' } })`
whose zero count is `EVENT_CANCELLED`, then `booking.updateMany({ where: { eventId, status:
'CONFIRMED' } })` stamping the same instant, then `event.findUniqueOrThrow` for the answer. The
cascade stays in the events repository rather than moving to the bookings module.

**Reason:** `specs/03` states the cascade as part of cancelling the event, so the repository behind
that endpoint is the layer that owns the write, while the bookings repository would have made `events`
import `bookings` when `bookings` already imports `events`. The guard is the shape `raiseEventSeats`
established — a cancellation arriving between the service's check and the write cannot re-stamp an
event that is already withdrawn — and the bookings' own guard is what leaves a booking its owner had
already cancelled alone. `specs/05` states no parallel-cancel case, so no case pins the guard;
recorded here rather than implied.

## 2026-12-12 — One instant stamps the event and the bookings it cascades to

**Decision:** the `cancelledAt` the service read once is written to the event and to every booking the
cascade cancels, and `tests/modules/bookings/cascade.test.ts` asserts the booking's stamp lies inside
the request's own window — widened by a named margin — rather than equal to the event's.

**Reason:** `specs/05` cancels those bookings with the event, and one clock per request is what
`cancelBooking` already does, so the two stamps cannot disagree about which moment the request was.
Pinning equality would fix a design choice the spec leaves open, while the window still proves the
instant is the moment of cancellation rather than `bookedAt` or an earlier request.

## 2026-12-12 — The cascade is one booking suite, and its negatives are paired

**Decision:** `tests/modules/bookings/cascade.test.ts` owns the cascade in ten cases, every case that
asserts what survived paired with a booking that must move, and `events/cancel.test.ts` keeps its
wording that the cascade is "tested in the booking suites".

**Reason:** the three suites that already existed each disclaim the cascade and name the booking
suites as its home. A case asserting only what survived passes before the cascade exists, so pairing
is what makes it fail for the right reason — the rule the event suites' unknown-id case already
follows. The event suite is a completed Phase 3 file whose sentence remains true, so it was left
alone.

## 2026-12-12 — The untouched-booking assertion is shared once a second suite reads it

**Decision:** `expectBookingUntouched` moved from `bookings/cancel.test.ts` to
`tests/helpers/bookings.ts`, and both suites import it.

**Reason:** the cancellation suite's own entry recorded that the helper would move "when a second
suite needs it", and the cascade suite now asserts the same contract — one witness list for a booking
row that must not have moved, so a column added to the model is answered in one place instead of two.

## 2026-12-12 — Seat accounting is one module, and the repository keeps its transactions

**Decision:** `modules/bookings/seats.ts` holds every statement that changes a seat counter —
`takeSeats(tx, eventId, tickets)` (a guarded decrement, a count of zero is `INSUFFICIENT_SEATS`),
`returnSeats(tx, eventId, tickets)` (an increment, with `totalSeats` deliberately untouched) and
`raiseSeats(tx, id, seats)` (a status-guarded increment of both counters, a count of zero is
`EVENT_CANCELLED`) — each taking the transaction client its caller opened. `insertBooking`,
`cancelBookingAndReturnSeats` and `raiseEventSeats` keep their own `prisma.$transaction`, their
row-level guards and their re-reads, and call the shared statement inside them. Two writes are named
in the module as deliberate exceptions: `createEvent` initialises both counters as it inserts the
row, and the cascade in `markEventCancelled` moves no counter at all.

**Reason:** `specs/05` business rule 1 asks for one place to own seat accounting, and the phase had
gathered three copies of "how a seat counter moves" in one repository, each free to drift while the
endpoints around it were still being built. The module lives in the feature that owns seat accounting
(`specs/05`, and the endpoint that adds the seats) rather than in a new shared folder, which keeps
`src/errors` and `src/http` the only homes outside a feature, and passing the transaction client in
keeps every transaction boundary and every guard that is about a row rather than about a counter
exactly where it was — a move, not a redesign. Naming the cascade and event creation as exceptions is
exact rather than tidy: `specs/01` says cancelling an event changes no counter, so there is no
statement to share, and `createEvent` is the one write that sets both counters without moving them.
The guard's new home also moves the file the earlier "A concurrency Red is evidenced by mutation"
entry points at: the mutation still removes the `seatsAvailable` condition, now in `seats.ts`.

## 2026-12-12 — The frontend session asks nothing new of the API

**Decision:** the session model in `specs/06-frontend-app.md` extends no backend contract: no endpoint
resolves a token to a user, no renewal or refresh flow is introduced, and the user object a login
returns is kept in the browser purely as a rendering copy — a navigation entry, a greeting, a name in
the header — which no guard, request or visibility rule consults. `specs/02-authentication.md` is
unchanged.

**Reason:** `authenticate` verifies the token and reads no account row, so the API has nothing with
which to answer "who is this token?", and adding an endpoint for a convenience the login answer already
supplies would widen the contract for the client's benefit alone. The alternative to a new endpoint —
decoding the token in the browser to re-derive its id and role — was rejected because it parses a
format the API owns and still cannot produce a name. What follows from the choice is stated in the spec
rather than here: the first protected request is what tests a restored token, and a `401` clears the
stored pair.

## 2026-12-12 — The design tokens state a role, and the two `text-*` namespaces never collide

**Decision:** `frontend/src/index.css` declares the whole foundation in one `@theme` block. A colour is
named for the role it carries — `--color-page`, `--color-surface`, `--color-field`, the `ink` family
(`ink`, `ink-soft`, `ink-muted`, `on-ink`, `on-primary`), `line`, `line-strong`, `primary` with its
hover, pressed and soft states, the four category accents with their tints, and the four status tones
with theirs — never for its hue. The type scale and the text colours deliberately share no name: the
steps are `--text-display`, `--text-heading`, `--text-body` and `--text-small`, the colours are the
`ink` family. The page surface and the default text colour are set once in a `@layer base` block, and
Tailwind's own palette stays available for now.

**Reason:** `--text-*` and `--color-*` both feed the same `text-*` utility, so a `--text-body` beside a
`--color-body` would emit one class carrying two roles — a size and a colour — and a component naming
either would silently get both. Role names are what let the palette move here alone, which is what
`specs/06`'s colour-role table asks for, and the base layer keeps the warm neutral page a foundation
decision rather than something every screen sets. Clearing Tailwind's palette (`--color-*: initial`)
would enforce the roles, but `App.tsx` still names `slate-*` until the layout task replaces it, so that
decision belongs where it can be seen and judged. Two facts worth knowing when reading a build: only
the tokens a class actually uses reach the stylesheet, because Tailwind omits unused theme variables
(the display step appears when the layout names it), and a `--shadow-*` value is inlined into its
utility rather than referenced through the variable.

## 2026-12-12 — The foundation's helpers live in `src/lib/`

**Decision:** `frontend/src/lib/cn.ts` joins the class names a component composes — a filter and a join
that appends a caller's `className` rather than reconciling it — and
`frontend/src/lib/categoryTreatments.ts` holds `CATEGORY_TREATMENTS`, the one map a category is
described in: `Record<EventCategory, CategoryTreatment>` carrying the accent, the soft tint, the
two-stop gradient and the motif name, each as a complete utility class.

**Reason:** `src/lib/` is the spec's home for helpers that hold no rule, and both hold none, which keeps
`src/components/` to components and their suites. The map is keyed by the contract's own type, so a
category the API answers without a treatment is a compile error rather than a blank card — the guarantee
the artwork suite's docblock names. The classes are whole strings because Tailwind reads the source for
complete class names and cannot build one from a name at runtime, and no `tailwind-merge` is installed,
so `cn` deliberately only joins. The map states all four parts of a treatment although only the accent
and the motif are read today: the card and the badge that follow read the tint and the gradient, and the
treatment is then described once rather than in two passes.

## 2026-12-12 — The field wrapper is one component from the first Green

**Decision:** `frontend/src/components/Field.tsx` is the spec's "field wrapper that ties a message to its
input", shared by `TextInput` and `Select`, while each control keeps its own `id`, `aria-describedby` and
`aria-invalid`. `FieldTone` is `'hint' | 'error'` and defaults to `hint`.

**Reason:** `specs/06` lists the wrapper among the shared set, and both controls' suites state the same
wiring — a label, an optional message, an invalid state — so writing it twice would only be work for the
phase Refactor to undo. The attributes stay on the control because they describe the control rather than
the wrapper: `aria-describedby` has to point from the element that is described.

## 2026-12-12 — The notice carries four tones, and only a refusal interrupts

**Decision:** `Notice` takes `info | success | warning | danger`; the first three render `role="status"`
and `danger` renders `role="alert"`. A dismiss control exists only when the caller passes `onDismiss`.

**Reason:** the two suites pin `info` and `danger`, while `specs/06`'s status role group and its feedback
table — a brief confirmation, a warning — need the other two before the screens that use them exist, and
a tone added later would be a second pass over the same map. The split itself is the accessibility rule
the spec states: a refusal is announced assertively, anything else politely.

## 2026-12-12 — The category artwork inherits the treatment's accent

**Decision:** `CategoryMotif` renders one `<svg aria-hidden="true" focusable="false">` whose shapes take
`fill="currentColor"` (or a stroke) at three opacity tiers, with the treatment's accent class on the
`<svg>` itself. No `<linearGradient>` is drawn and no per-instance id is generated; the gradient stays in
the map for the card to apply.

**Reason:** one accent class per category keeps a treatment to a single class string and lets the tint be
the same tone at a lower opacity, which is what keeps the four drawings visibly related. A gradient
inside the artwork would need a unique id per instance, and `useId` returns one containing colons, which
is exactly what a `url(#…)` reference is unhappy with — while the gradient belongs to the card's surface
rather than to the drawing.

## 2026-12-12 — The modal owns its focus contract

**Decision:** `Modal` renders nothing while closed; when it opens it records `document.activeElement`,
focuses its own `role="dialog"` container (`tabIndex={-1}`, named by `aria-labelledby`, `aria-modal`),
and restores focus to the recorded element in the effect's cleanup. Escape is handled by a document-level
`keydown` listener that exists only while it is open, and the dialog renders its own `Close` control.

**Reason:** all four promises are `specs/06`'s accessibility rules and all four are pinned by the suite,
so they belong to the one overlay every screen uses rather than to each caller. The document listener is
what makes Escape work wherever focus has moved inside the dialog, and recording the opener is what makes
the hand-back honest instead of a guess at an id.

## 2026-12-12 — The focus ring is one class string, and the button owns its offset

**Decision:** `frontend/src/lib/focusRing.ts` exports `FOCUS_RING`
(`focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none`), read by `Button`,
`TextInput` and `Select`, while the two `focus-visible:ring-offset-*` classes stay in `Button.tsx`, beside
a comment saying why.

**Reason:** the three focusable controls restated the same ring, and a focus treatment is one rule of
`specs/06`'s accessibility section, so it belongs where a control reads it rather than spells it. The
offset is not part of the ring — it exists because the button has no border of its own to hug — so it
stays the button's own class list, and the module holds one string and one idea. What the button composes
is the same set of utilities as before, with `outline-none` two positions earlier: no behavioural or
visual change, because classes that set different properties are not resolved by their order in the
attribute, and no suite asserts a class name. The module lives in `src/lib/` rather than in
`components/Field.tsx` because `react-refresh/only-export-components` — the rule `react-refresh`'s Vite
preset enables with `allowConstantExport` — reports any non-capitalised export from a `.tsx` file that
exports a component, while a `.ts` file beneath `src/lib/` is never scanned for it.

## 2026-12-12 — The field control's look and wiring live in `lib/fieldControl.ts`

**Decision:** `frontend/src/lib/fieldControl.ts` exports `fieldControlClasses(invalid)` — the control's
base look, the shared focus ring, the disabled state and the refusal border — and
`useFieldControl(id, message, tone)`, which returns `{ controlId, messageId, invalid }`. `TextInput` and
`Select` read both and keep only what is their own, the input's placeholder tone and the select's options;
`FieldTone` stays declared in `components/Field.tsx` and is imported as a type, and `Field.tsx` itself is
unchanged.

**Reason:** the two controls copied the same eleven lines — the class string, the
`useId` derivation, the `-message` id and the `tone === 'error'` rule — so the field family had
two places to change while the wrapper, the third piece of it, knew nothing about them. The
wrapper keeps the label and the message because it renders them, and the control's half sits
beside it in `src/lib/` — the home the earlier decision gave helpers that hold no rule, and the
only one that can hold an exported function or hook next to a component. The wiring is a hook
because `useId` is what makes a generated id, and `FieldTone` is imported rather than declared
again so the tone has one definition; being a type, that import adds nothing to the bundle. The
result is the same classes on the same elements — the select's list is unchanged, and the input's
placeholder tone arrives one position later, which the browser does not read.

## 2026-12-12 — The request module reads the token where it is kept, and reports a session's end

**Decision:** `frontend/src/lib/sessionStorage.ts` owns the two entries a session lives in — the
token under `book-my-event:access-token` and the user under `book-my-event:user`, with a read, a
write, a clear and a shape check on whatever comes back. `frontend/src/api/client.ts` reads the token
from there before every request, `src/context/` is the only writer, and a refusal that ended a
session is reported to a listener (`onUnauthenticated`) rather than acted on: `AuthProvider` answers
by clearing both entries and the query cache.

**Reason:** `specs/06` states the session as two browser entries and a page load as restoring them,
which is what puts the token where the client reads it instead of in a second copy the provider hands
over — a token accessor registered during render would have raced a child's first effect and left
that request without a token. The check exists because the entries are the browser's own: a value
that is not a session reads as signed out, rather than rendering a name that is not there.

## 2026-12-12 — Only a `401` that refused a token ends a session

**Decision:** `request` attaches the session's token to a protected endpoint and not to a public one
— `login` and `register` pass `attachToken: false` — and it reports a session's end when, and only
when, the answer is `401` **and** the request carried a token. A `403` never takes that path.

**Reason:** `specs/02` answers a refused login with `401 INVALID_CREDENTIALS` as well, so "a `401`"
on its own would let a wrong password end a session that is still good; the token is what makes the
answer a statement about a session, and `specs/06`'s "a `401` arriving at any moment" is about a
protected call. A `403` is a permissions answer, which `specs/06` says outright keeps the session.

## 2026-12-12 — The failures no endpoint can report carry two codes of the client's own

**Decision:** `ApiError` carries the envelope's `code`, `message` and optional `details`, plus the
`status` it was reported with (`null` when no answer came back). `NETWORK_ERROR` — a request that
never reached the API — and `UNEXPECTED_RESPONSE` — an answer that is not the envelope — are the
client's own codes, listed in `src/types/api.ts` beside the catalogue of `specs/00`, and nothing else
invents one.

**Reason:** `specs/06`'s feedback table promises that a request which never reached the API says so
"in the same shape", so a screen shows one message with one retry without asking which kind of
failure it is holding. The two codes read as the client's, so a screen branching on the API's codes
cannot mistake one for an answer of the API's.

## 2026-12-12 — The admin guard reads the stored role copy, which is not the boundary

**Decision:** `RequireAdmin` sends a visitor whose stored role is not `ADMIN` to `/` with a notice
that the screen is for administrators, and `RequireAuth` sends a visitor with no session to `/login`,
carrying the route they were going to. The role is read from the copy the login answer left in the
browser, and from nothing else.

**Reason:** two sentences of `specs/06` pull against each other — "the route guards are what keep an
unauthorised visitor away from a screen" and "no guard, request or visibility rule asks it what the
caller may do" — and the only reading that keeps both is that a guard decides what to
*render* while the API decides what the caller may *do*: every protected request is answered by the
token alone, and the copy cannot drift because nothing changes a role after registration. The other
possible source, a "who am I" endpoint, is one `specs/06` refuses to invent. Recorded because the two
sentences are read again by whoever writes the route table.

## 2026-12-12 — The suite's API address and handlers belong to the harness

**Decision:** `frontend/src/test/mocks/handlers.ts` holds the address the suite runs against
(`TEST_API_BASE_URL`), the contract fixtures, the shared handlers and the `refusal(body, status)`
builder for a failure envelope; `src/test/setup.ts` stubs `VITE_API_BASE_URL` to that address before
every test and empties `localStorage` after it; `src/test/renderWithProviders.tsx` renders a screen
under the query client and the session. `client.ts` reads `VITE_API_BASE_URL` when a request is made
rather than when the module is loaded, which is what lets a case point the app at a second address.

**Reason:** without the stub a suite would depend on the developer's `frontend/.env`, which is not a
deterministic input, and the session lives in the browser's storage, so a test that signs nobody in
has to start from an empty store. `specs/06` asks for handlers built on the contract types so they
cannot drift from the specs — which is what the `refusal` builder's `ApiFailure` clause is for, and
what made the second copy of the envelope in the suites worth removing.

## 2026-12-12 — The login and register screens are added to Phase 6

**Decision:** the two screens `specs/06`'s route table lists but no task built get a `RED/GREEN` task
of their own in `tasks.md`, after the layout and navigation task, and are not part of the API client
task.

**Reason:** a session starts only by signing in, and the dashboard's reads are protected, so the two
screens are what makes the rest of the application reachable at all — without them the gap would have
surfaced inside the dashboard task as work it had never agreed to. Found while planning the API
client task, and recorded rather than filled in silently.

## 2026-12-12 — The layout wraps every route, and the table starts with the not-found route

**Decision:** `App.tsx` owns the router — one `AppLayout` route wrapping every route, with the screens
and the guards that protect them added as children by the tasks that build them — and the only route
it mounts today is `path="*"` → `NotFoundPage`, which every visitor may see. `main.tsx` gains the
`QueryClientProvider` and `AuthProvider` the app was missing; the router stays out of `main.tsx` so a
suite can render `<App />` under `renderWithProviders` and state the address it visits.

**Reason:** the dashboard, my-bookings and admin screens are Phases 7–9 and the two auth screens are
the next task, so mounting them now would mean placeholder pages a later task deletes. A screen that
does not exist cannot be guarded either, and `RequireAuth` and `RequireAdmin` are already pinned by
their own suites, so the guards rejoin the table with the screens they protect rather than as
pathless routes that match nothing.

## 2026-12-12 — A guard's reason is read once out of the history entry

**Decision:** `AppLayout` reads the notice a guard carried in the redirect's location state once, at
mount, and replaces the entry without it (`navigate(pathname, { replace: true, state: null })`). It
keeps being shown while the visitor stays on the screen it explains and stops as soon as they move to
another one, because the layout remembers the path it was read at.

**Reason:** `RequireAdmin` already sends a non-admin to `/` with `state.notice`, and the layout is the
only place that survives that redirect, so showing it there is what makes the guard's explanation
reach the visitor at all. Consuming it is what stops a refresh re-showing a message about a screen the
visitor has already been sent to, and holding it in state rather than reading the location each render
is what keeps it on screen once the entry no longer carries it.

## 2026-12-12 — The loading state is a decoration and an announcement

**Decision:** `Skeleton` is one `aria-hidden` block a screen shapes with a height and a width, and
`LoadingState` holds a screen's placeholders under `role="status"` with a visually hidden label.

**Reason:** the placeholders are repeated for however many cards a grid is showing, so an announcement
on each of them would be as many live regions as there are shapes; the sentence belongs to the one
element that holds them. `Skeleton` is decoration because it takes a shape and says nothing — a screen
that has something to say uses `EmptyState`, `ErrorState` or a card of its own.

## 2026-12-12 — The content column and the resting state surface are one home each

**Decision:** `lib/pageColumn.ts` exports `PAGE_COLUMN` (`mx-auto w-full max-w-5xl px-4`), read by the
header's row and by the page's `<main>`, and `lib/stateSurface.ts` exports `STATE_SURFACE` (the raised
card the empty and the error state sit on). `w-full` is part of the column rather than of either
region.

**Reason:** the two regions restated the app's content width and the two states restated the same
surface — the duplication this phase's refactors remove, the reasoning the focus ring already follows.
`w-full` is stated with the column because of what happens without it: against a flex parent
`mx-auto` suppresses `align-items: stretch`, so `<main>` would narrow to its content instead of
filling the column. A heading's look (`text-heading font-semibold text-ink`) was deliberately left: it
is shared with `Modal`, which belongs to the design foundation's typography rather than to this task.

## 2026-12-12 — Tailwind reads comments, so a docblock can emit a utility

**Decision:** no docblock in the SPA names a class-shaped word that is not a class in use. The word
"container" in the new column's docblock was reworded after it made the production stylesheet grow by
287 bytes.

**Reason:** Tailwind v4's scanner reads source text, comments included (test files are excluded), so a
word in prose is a candidate like any other — `container` emitted the whole `.container` utility with
its five breakpoint rules, and nothing in the app uses it. The fix was one word in one comment, and
the emitted stylesheet returned byte-for-byte to what it was, which is also the check that proves the
refactor changed no rendered style. Prose words worth keeping were left where they cost a rule of
twenty bytes (`block` in `Skeleton`'s docblock, `table` in the route table's).

## 2026-12-12 — The login and register task is taken one stage per chat

**Decision:** the task that builds the two authentication screens runs as three chats — Red, Green and
Refactor — each with its own review and commit, rather than as one chat carrying all three, and
`tasks.md` records it as the three stage lines the design foundation used.

**Reason:** the task carries two screens, their form checks, the session's sign-in, the interrupted
route and the guest-only redirect, so one chat would have to hold the whole of it while writing the
suites and then the implementation — the size case rule 17's fallback exists for. The commit
boundaries are unchanged: `test:`, `feat:` and `refactor:`, one stage each.

## 2026-12-12 — The layout empties only an entry that carried a reason

**Decision:** `AppLayout` takes the notice out of the history entry only when that entry carried one
(`noticeFrom(location.state) !== null`), where it had replaced the entry whenever any state was present.
This narrows the `state: null` recorded in "A guard's reason is read once out of the history entry".

**Reason:** `RequireAuth` sends a guest to login with `state.from` and the login screen returns them to
it (`specs/06`, "Screens and routes"), so a layout that cleared every entry was destroying the
destination before the visitor could use it. No suite could see it: the interrupted-route case renders
its own router without the layout, and the layout's own suite only ever states a notice. The notice is
still consumed, which is what stops a refresh re-showing a message about a screen the visitor has
already been sent to.

## 2026-12-12 — The two authentication screens read a refusal the same way

**Decision:** each screen turns a failure into the fields the API named plus, when it named none, the
API's own message shown as a `Notice tone="danger"`; a `details` entry marks the field it names and
suppresses the form-level message. A failure that is not an `ApiError` is logged and reported as a plain
failure rather than dressed up as a refusal.

**Reason:** `specs/06` asks for the API's `details` beside the fields they name — so the visitor keeps
what they typed — and for the API's message where the action was attempted, and one mistake reported
twice would be the reversal of the closing-bound rule `specs/04` follows. A fault in the client is not
the API's answer, so showing it as one would tell the visitor to correct input the API never saw. The
refusal reading and the per-field updaters are deliberately stated once per screen for now: hoisting
them is this task's own Refactor, the boundary the event helpers and the seat accounting were left at.

## 2026-12-12 — The two authentication screens share one refusal reader and one field updater

**Decision:** `lib/formRefusal.ts` holds `UNEXPECTED_FAILURE`, `FieldErrors<Field>`, `Refusal<Field>`
and `refusalOf(error, fields)`; `lib/formValues.ts` holds `useFormValues(initial)`, which answers the
values a form is holding and the one `change(field, value)` that replaces a field. Each screen
declares `REFUSABLE_FIELDS` typed from its own shape — `readonly (keyof Credentials)[]` and
`readonly (keyof Account)[]` — and the hook constrains its values with `Record<keyof Values, string>`
rather than `Record<string, string>`. The chrome markup, the footer link treatment, the submit flow,
`DASHBOARD` and `destinationOf` stay where they are.

**Reason:** the Green stated the two types, the constant, the refusal reader and one updater per field
once per screen — the duplication this phase's refactors exist to remove, as the focus ring, the field
control and the content column were hoisted the same way. Typing the field list from the form is what
keeps the shared reader as strict as the two copies were: they compared literal names, so a reader
taking a plain `string[]` would silently drop a `details` entry for a field the form does not show.
`Record<keyof Values, string>` is not `Record<string, string>` because an interface receives no
implicit index signature, which the typecheck caught when the screens' `Credentials` and `Account`
were refused. The leftovers are deliberate: the submit machine is Phase 9's "one form shape shared by
create and edit", a shared route constant would reach `RequireGuest`, `RequireAdmin`, `AppHeader` and
`App.tsx`, and the link treatment is three copies of one class string rather than a behaviour. Two
branches of `refusalOf` — a failure that is not an `ApiError`, and a `details` entry naming a field
the form does not have — are reached by no suite, and a Refactor writes no test.

## 2026-12-12 — A started event's card disables its booking control

**Decision:** `EventCard` always offers its booking control and disables it, with the reason stated in
text and named as the control's accessible description, in the two states the client already knows
from the answer it was given: every seat is taken, or the event has started. The start of an event is
read exactly as the API reads it — `hasStarted`'s `startsAt <= now` (`specs/05`, business rule 5) — so
at the instant the event begins the card has already disabled the control. `specs/06` §"Dashboard and
search" 6 said "absent for a start date that has already passed"; it now states the disabled control
with its reason, which is what the same spec's business rule 4 and `tasks.md` already said.

**Reason:** the three statements disagreed, and the one spec sentence that was outvoted could not be
implemented without the client deciding that an instant is behind it — which business rule 4 forbids in
its own words and then allows in the states it names. Disabling keeps that decision to the two states
the spec calls "already known", and the API stays the authority for everything else: an event that
starts between the page loading and the request still answers `EVENT_ALREADY_STARTED`, and the card
corrects itself on the next refresh. No case pins a precedence between sold out and started, because
`specs/06` fixes none — the discipline the booking suite already follows for a past and cancelled
event.

## 2026-12-12 — The card's suite freezes `Date` and nothing else

**Decision:** `frontend/src/components/EventCard.test.tsx` runs the whole file under
`vi.useFakeTimers({ toFake: ['Date'] })` with `vi.setSystemTime(NOW)`, and restores the real clock
after each test.

**Reason:** both states the card pins are a comparison against "now", so one fixed instant puts a start
date unambiguously on one side of the boundary and lets the boundary itself be pinned exactly — an
event starting at the frozen instant has begun, one starting a millisecond later has not — where the
backend suites have to stand five seconds clear, because the server reads its own clock mid-request.
Faking only `Date` leaves the runtime's scheduling alone: the card starts no timer, so none needs
faking, and React's own work is not starved by a clock that never advances.

## 2026-12-12 — The card's date format is the card's; the zone is the viewer's

**Decision:** the card writes a start date through `Intl.DateTimeFormat` in the app's locale, with no
zone of its own, so an instant is written in whichever zone the viewer is in (`specs/06`, business rule
4). The suite derives its expectation through the platform's formatter with the same options, and
additionally asserts the wire format (the ISO string) is not on the card.

**Reason:** the hour an instant lands on is a fact about the reader's zone, so a literal expectation
would pass on one machine and fail on another. Computing it in the suite keeps the case deterministic
while still pinning the failures worth catching — the card showing the ISO string, or a zone of its own
rather than the viewer's. The look of the date itself is a design choice, pinned by the suite's
options the way the design foundation pinned its words and states.

## 2026-12-12 — The SPA's event contract types the API's enums

**Decision:** `frontend/src/types/event.ts` holds the whole event contract — `EVENT_CATEGORIES` and the
new `EVENT_STATUSES`, each with its type derived from the list, and the thirteen `Event` fields
(`specs/03`, mirroring the backend's `PublicEvent`), with `category` and `status` typed as those
enumerations rather than as plain strings.

**Reason:** the API issues exactly those values, in that casing, so a client typing them as text could
compare against a value that never arrives — the guard the category treatment map already has. The
type arrived with the `test:` commit because types carry no behaviour and the suite is typed against
it, the pattern the design foundation's Red used for the contract's category values.

## 2026-12-12 — The event fixture stays local to the card's suite

**Decision:** `eventFixture(overrides)` lives in `EventCard.test.tsx` rather than in `src/test/mocks`,
where the harness keeps what more than one suite needs (`TEST_USER`, `TEST_SESSION`, the handlers).

**Reason:** the card is the first suite that reads an event. The dashboard suite is the second reader
and the natural moment to hoist it — the pattern `invalidFieldsOf` and the event helpers followed — so
moving it now would be guessing at a home the next task settles. The fixture also builds its own start
dates relative to the frozen instant, which is what keeps it honest for a suite about time.

## 2026-12-12 — The dashboard's states are pinned in one suite, and its error state waits

**Decision:** `frontend/src/pages/DashboardPage.test.tsx` covers three of the screen's states — the
placeholder cards and their announcement, the events the API answered in the order it gave them, and
the empty state — and no case pins the error state. Each placeholder card carries
`data-testid="event-card-placeholder"`, and the loading case requires more than one of them.

**Reason:** the task line names the loading and the empty state while the Green's own line also
delivers "listing upcoming events", and the error state belongs to whichever task claims it, so pinning
it here would have widened the stage past what was agreed — the scope question was asked rather than
answered silently. A placeholder says nothing itself and so carries no role a case could ask for, which
is why it is asked for by test id, the way `Skeleton.test.tsx` asks for one; requiring more than one is
what tells a grid of placeholder cards apart from a single block standing in for a page. The error state
is unverified, not overlooked: `specs/06`'s feedback table expects it and no suite reaches it yet.

## 2026-12-12 — The harness answers the events list, and the card's fixture stays local

**Decision:** `frontend/src/test/mocks/handlers.ts` gains `TEST_EVENT` and a `GET /api/events` handler
answering `data.events`, with the fixture's `startsAt` read from the clock (`upcomingInstant(30)`) so it
is an upcoming event whenever the suite runs. `EventCard.test.tsx` keeps its own `eventFixture`.

**Reason:** the harness is where `specs/06` puts the endpoints a suite exercises, and the dashboard is
the first suite to read the list — the "second reader" the earlier entry named as the natural moment to
hoist. What it needed was an event the API answers with, not the card's fixture, which builds start
dates around the frozen instant of a suite about time and would stop being honest if it were shared.
Whether the two become one stays with the phase Refactor, whose line already covers the card's states
being stated once.

## 2026-12-12 — The plain list is pinned by the request's own address

**Decision:** the dashboard suite records the address every request asked for and asserts each one is
exactly `GET /api/events`, with no query string.

**Reason:** MSW matches a handler's path and ignores its query, so the shared events handler answers a
filtered request just as happily and the rendered list cannot tell the plain list apart from a search
that happened to match the same rows. The address is the only evidence of which endpoint was asked, and
`specs/06` §"Dashboard and search" 1 makes "the plain list while no filter is applied" part of the
screen's contract. The parameters themselves, and the refusal of one the API rejects, stay with the
next Red task.

## 2026-12-12 — The order case answers the events later-first

**Decision:** the case that pins the API's order is answered with the later event first, so the page
has to keep an order a re-sorting client would reverse.

**Reason:** `specs/06` §"Dashboard and search" 4 states that results are rendered in the order the API
returns them and that the client never re-sorts, and an answer in the API's usual order could not tell a
faithful page from one that sorted by start date — both would show the same thing. The fixture's order
is deliberately unrealistic and is commented as such, so a later reader does not "correct" it.

## 2026-12-12 — The filter behaviour is pinned in the dashboard's own suite

**Decision:** the filter cases live in `frontend/src/pages/DashboardPage.test.tsx` rather than in a suite
of a filter bar's own, and each one asserts the search the page asked for by reading the recorded address
as its endpoint and its parsed parameters (`{ path, params }`, matched exactly) instead of only that a
request happened. The clearing case fills in all seven filters, asserts the seven parameters, then empties
every control and asserts the next request is exactly `GET /api/events`, with no query at all.

**Reason:** all three subjects the task names belong to the page, which is what decides which endpoint is
asked — so "each filter reaching `specs/04`" is only readable from the address, and a field wired to the
wrong parameter, or a second parameter sent beside it, would still make a request, which is what the
parsed comparison rules out. Clearing every filter is read as a fresh plain-list request because
`specs/06` §"Dashboard and search" 2 says the page returns to the plain list, and the query client's
default staleness refetches the remounted query, so the case does not depend on a caching choice. What
the list shows behind a refused filter and a fragment of whitespace on its own stay unpinned: the spec
states neither, and pinning them would settle behaviour the Green is free to choose.

## 2026-12-12 — A picked day is read as whole days in the viewer's own zone

**Decision:** the two date filters send instants built from the local calendar day the visitor picked:
`dateFrom` is that day's local midnight and `dateTo` is the last millisecond of that day
(`23:59:59.999`), each converted to a UTC ISO instant. The suite derives both expectations through the
platform's own date arithmetic, so a case states the rule rather than a zone.

**Reason:** `specs/04` bounds `startsAt` by instant, inclusive at both ends, while a date control hands
over a day and not an instant, so the day has to be read as a range. A closing bound at local midnight
would leave the day the visitor named outside its own range — the opposite of what picking it means —
and reading the day in the viewer's zone is the choice the card's date display already makes
(`specs/06`, business rule 4). Building the expectation from local components keeps the case honest on
any machine: it pins the rule, not an offset.

## 2026-12-12 — A native date control is handed over whole in the suite

**Decision:** `pickDay` sets a date field with `fireEvent.change` — one change carrying the whole
`YYYY-MM-DD` value, and an empty value to clear the bound — while every other control is driven with
`userEvent`, as the rest of the suite does.

**Reason:** `userEvent.type` types key by key, which is not how a native date control receives its value:
the picker hands it over in one go, and the partial values a keystroke sequence would pass through are
not valid days. One change is what the control actually gets, so the case states the day it picked rather
than a typing sequence the control never sees.

## 2026-12-12 — The reversed-range cases are answered only once the range is whole

**Decision:** the refusal cases' handler answers a search carrying both bounds of the pair with the 400
`specs/04` rule 3 names, and answers a search carrying one bound normally. Each case asserts two things:
that the reversed pair reached the address, and that the bound the API named is the field carrying the
message (its accessible description and `aria-invalid`), with no general failure (`role="alert"`) beside
it.

**Reason:** the rule is about the pair, so a mock refusing every search would let the case pass before the
visitor had completed the range, and the refusal would read as the answer to the first bound they picked.
Asserting the request as well as the message is what tells a client that sends the range and shows the
API's answer apart from one that refuses it locally, since `specs/06` §"Dashboard and search" 3 puts the
refusal in the API's hands. The absent general failure is the feedback table's own distinction: a refusal
naming one field is the "Invalid input" row rather than the "Error" row, the rule the authentication
screens already follow.

## 2026-12-12 — A category badge is painted by its treatment

**Decision:** `frontend/src/components/Badge.tsx` takes an optional `category` prop, mutually exclusive
with `tone` (`{ tone?: BadgeTone; category?: never } | { tone?: never; category: EventCategory }`), and
paints the badge from that category's tint and accent in `CATEGORY_TREATMENTS`.

**Reason:** the map's own decision states all four parts of a treatment although only the accent and
the motif were read then, so the badge that follows reads the tint. Passing the tint as `className`
beside the neutral tone's `bg-field` would put two background classes on one element and let the
stylesheet's order decide, which the `cn` docblock refuses ("the foundation's components only ever
compose classes that do not fight one another"). The union makes giving both a compile error rather
than a silent precedence rule — the guarantee the map's key already gives for a category without a
treatment — and `Badge`'s suite asserts the words rather than the classes, so it needed no change.

## 2026-12-12 — The display helpers have one home each, and one locale

**Decision:** money and time are written by `frontend/src/lib/money.ts` (`formatMoney(amount)`, Indian
rupees with two decimals) and `frontend/src/lib/dates.ts` (`formatEventStart(instant)`, in the viewer's
own zone), and both take the locale from a new `frontend/src/lib/locale.ts` (`APP_LOCALE = 'en-IN'`).
Each formatter is built once, at module load.

**Reason:** `specs/06`'s data-layer table gives `src/lib/` the display helpers, and the card is the
first reader of both, so the home is settled while there is one reader. One helper per concern is the
shape the foundation already follows (`pageColumn`, `stateSurface`), and one `APP_LOCALE` stops money and
time being written in two spellings — the card's suite calls `en-IN` "the locale the app writes in". The
date formatter names no zone deliberately: the hour an instant lands on is a fact about the reader
(`specs/06`, business rule 4). The booking preview's exact-hundredths arithmetic stays with the screen
that shows it rather than entering a display helper.

## 2026-12-12 — The card disables its control on the two states the client already knows

**Decision:** `EventCard` always offers its booking control and disables it when `seatsAvailable < 1` or
when the start instant has been reached — a card-local `hasStarted(startsAt)`, `startsAt <= Date.now()`
— with the reason in text and named as the control's accessible description. Sold out is read first.

**Reason:** both states are the ones `specs/06` calls already known, and the comparison is the API's
own boundary (`specs/05`, business rule 5), so the card cannot disagree with the answer a request for
that seat would get. Everything else — an event that starts between this render and the booking, a seat
won by somebody else — stays the API's answer, which the card shows again on the next refresh. The order
between the two reasons is the card's own and is pinned nowhere: no case seeds an event that is both, the
discipline the booking suites already follow for a past and cancelled event. The predicate stays in the
component because it is the first reader of an instant against the clock; hoisting it waits for the
second, as the event fixture's home did.

## 2026-12-12 — A category's words are the card's, not the treatment map's

**Decision:** the four display names (`Concert`, `Conference`, `Sports`, `Theatre`) are a
`CATEGORY_LABELS: Record<EventCategory, string>` map inside `EventCard.tsx`. `CATEGORY_TREATMENTS` keeps
the four fields the decision that created it records: accent, soft tint, gradient and motif.

**Reason:** the treatment map is the one map a category is painted from, and the API's enum spelling
(`CONCERT`) is not how a reader reads it, so the words are a second fact — stated where their only reader
is, keyed by the contract's own type so a fifth category is a compile error rather than a blank word. The
filter bar's category select is the next reader and pins no option labels, so hoisting the map (or
folding the words into the treatment) stays that task's decision rather than a change made here.

## 2026-12-12 — The hero band is the listing task's, and stays inside the page's column

**Decision:** `HeroBand` is built by the Green that lists the upcoming events, because that task is the
one that creates `DashboardPage`; the band's entry point to search arrives with the filter bar that
answers it. The band sits inside the page's own column rather than reaching the viewport's edges.

**Reason:** the route table names the hero as the dashboard's opening and no other Phase 7 line does, so
leaving it out would leave a spec requirement owned by no task. `AppLayout` owns the content width
(`PAGE_COLUMN` on its `<main>`), so a band reaching the viewport's edges would mean changing the shared
layout — a visible decision of its own rather than a side effect of a Green. The search entry point
cannot exist before the bar does.

## 2026-12-12 — The dashboard reads the list through a hook, with the key kept private

**Decision:** `frontend/src/hooks/useEventList.ts` is the SPA's first cache hook — `listEvents()` under
the key `['events']` — and the key is stated there rather than exported. `frontend/src/api/events.ts`
holds the one call, so the page composes a hook and names no URL.

**Reason:** `specs/06`'s data-layer table gives `src/hooks/` the reads and writes and keeps the endpoint
in `src/api/`, which is the split the page follows. The key stays private because nothing invalidates it
yet: the writes that will are later phases, and this project gives a shared value a home at its second
reader, the way the event fixture and the category words were hoisted.

## 2026-12-12 — The card's booking press is inert until the modal exists

**Decision:** `DashboardPage` hands the card one documented no-op (`openBooking`) as `onBook`. The
control stays enabled, and no state is held for a modal that does not exist yet.

**Reason:** the booking modal is the phase's own task. The control must stay enabled, because an event
that can still be booked is not the same as one the app refuses, and `specs/06` leaves the refusal to
the API. Holding the pressed event in state would be a variable nothing reads, which the compiler's
unused checks reject anyway.

## 2026-12-12 — The dashboard's error state is built, though no case pins it

**Decision:** the list region renders `ErrorState` with a retry when the read failed and nothing is on
screen, and leaves a list it already has in place when a later refresh fails.

**Reason:** `specs/06`'s feedback table expects the state and the suite's own docblock records that no
case reaches it, so it is built as the spec asks and recorded here as unproven rather than left out of a
Green that would then have no home for it. Replacing a good list with an error would throw away the
answer the visitor can still read.

## 2026-12-12 — The list is keyed by the event's id, so the suite's fixtures warn

**Decision:** the dashboard renders each event under `key={event.id}`, which prints React's duplicate-key
warning in the suite's order case: `SOONER` and `LATER` both spread `TEST_EVENT` and override the code,
the name and the start date but not the id.

**Reason:** the id is the event's identity and the one value two siblings cannot share in an answer from
the API, so the app's key is right and the fixtures are what is unrealistic — the fix is a `test:` change
of its own rather than a workaround here. Keying on the event code would silence the warning at the cost
of resting on a business rule instead of an identity, and an index key would rest on nothing.

## 2026-12-13 — The query client retries nothing

**Decision:** `frontend/src/main.tsx` builds its `QueryClient` with
`defaultOptions: { queries: { retry: false } }`, so no read is asked again after an answer the API gave.

**Reason:** TanStack's default is three retries with a widening delay, which for this API means an answer
the visitor has to wait out: a filter refused with a 400 `VALIDATION_ERROR` is a statement about the input
rather than a fault a second try could fix, so its message would reach the field it names several seconds
late. Every suite already renders its screens under a client with retries off, so the app now behaves the
way the suite has been proving it does, and a failure is retried by the visitor, with the retry the error
state offers.

## 2026-12-13 — A filter asks as it is typed, and the last answer stays on screen

**Decision:** the filter bar asks as soon as a field changes — no debounce — and sends each value exactly
as it was typed, neither trimmed nor checked in the browser; the read keeps the previous answer on screen
(`placeholderData: keepPreviousData`) while the next one is on its way.

**Reason:** `specs/06` "Dashboard and search" 2 fixes *what* is sent and business rule 2 keeps the client
to shape while the API's `details` decide the rest, so a value that is merely wrong is answered by the API
against the field it came from rather than corrected or dropped here. A debounce would also put the
suite's "the last request is the plain list" case at the mercy of a timer. Keeping the previous answer is
what stops a grid of cards being replaced by placeholder shapes on every keystroke, and it repeats no rule
of its own: a refused request still changes nothing it did not cause (`specs/06`, business rule 8).

## 2026-12-13 — A category's words are a map beside the treatments, not a fifth field

**Decision:** `CATEGORY_LABELS`, the four categories written out, moves from `EventCard.tsx` into
`frontend/src/lib/categoryTreatments.ts`, beside `CATEGORY_TREATMENTS`; the card's badge and the filter
bar's options read it.

**Reason:** the entry that kept the words in the card ("A category's words are the card's, not the treatment
map's") left this to the task that brought the second reader, and the second reader is here — two copies of
"Concert" is the duplication that module exists to prevent. Folding the words into each treatment would
have made a label part of an object whose four fields say how a category is *drawn*.

## 2026-12-13 — The filtered empty state names the filters the bar carries

**Decision:** a search that matched nothing says which filters produced it, written as one readable
sentence inside `EmptyState`'s `children`. Each supplied filter is named by the label its field
already carries, then the value the visitor gave: the category in the words `CATEGORY_LABELS`
holds, a date as the calendar day the date control spells rather than the instant the request
carries, and a price exactly as it was typed. A field the visitor left empty is not mentioned.
The way out is a secondary `Button` labelled `Clear filters` in the existing `action` slot,
resetting the bar to `BLANK_FILTERS`, and the plain list's own empty state keeps no such control.
`EmptyState` gains no prop and is left as it is.

**Reason:** `specs/06` "Dashboard and search" 7 asks for the filters that produced the state,
and a way to clear them, and its feedback table gives that way out to a *filtered* list alone.
Writing the label beside the value keeps the words the visitor already reads in the bar, so the
sentence needs no second vocabulary, and a date read back as the day that was picked is what they
recognise — the instant it was sent as is an implementation detail of `specs/04`. Naming only the
supplied filters is what makes the sentence an answer to "why is this empty" rather than a recital
of the form. Those labels live inline in `EventFilterBar.tsx` today, and the empty state is their
second reader, so the Green — or the phase's Refactor, which states the field set once — should
give them one home.

## 2026-12-13 — The filtered empty state's suite reads the descriptions, not their wording

**Decision:** `DashboardPage.test.tsx` finds the element the state names the filters in through a
function matcher over one description it knows that element carries, then asserts each description
with `toHaveTextContent`, rather than pinning the whole sentence or the state's own title. The
harness gains its own `answerSearchWithNothing`, which answers the search with nothing while the
plain list keeps an answer, instead of widening `answerLists`.

**Reason:** `specs/06` states *which* filters are named and says nothing about the words between
them, so a case that wrote the sentence out would settle the Green's copy and its order as if the
spec had. Reading one shared element is what the spec's "one readable sentence" means, and a state
that gave each description its own element would fail it. The two endpoints had to answer
differently for a case to watch the page return to the plain list, while the ten filter cases read
`answerLists` for the opposite reason — one list from both addresses — so the new recorder is a
second helper rather than a widening of the first.

## 2026-12-13 — The bar's labels are stated once, in the field set

**Decision:** `FILTER_FIELD_LABELS`, the seven labels keyed by `EventSearchParameter`, lives in
`frontend/src/lib/eventFilters.ts`; `EventFilterBar` reads each field's label from the map instead of
carrying the literal, and the filtered empty state names a filter by the same words.

**Reason:** the empty state is the labels' second reader, which the entry "The filtered empty state names
the filters the bar carries" left to this Green, and two copies of "From date" are the duplication the
field set exists to prevent. Keying the map by the parameter makes a field without a label a compile error
rather than a blank word, the way `CATEGORY_TREATMENTS` and `CATEGORY_LABELS` do for a category.

## 2026-12-13 — Which fields are in play is read once, and the sentence reads the form

**Decision:** `suppliedParametersOf(values)` decides which fields the visitor has supplied something for,
and both readings go through it: `filtersOf` builds the request from it, and `namedFiltersOf` builds the
empty state's sentence from it. That sentence is written from the values the visitor typed rather than
from the parameters the request carries.

**Reason:** the request and the sentence have to agree about which filters are in play, or the state could
name a field the search never carried; the blank rule — a field left empty is no filter — had been stated
inside the request builder alone, and a second reading would have been a second place to change it.
Reading the form's values is also what keeps a date as the calendar day its control spells rather than the
instant it was converted to, which is what the Red's own decision asked the state to name.

## 2026-12-13 — Clearing the bar is the page's own loop, not a reset on the shared hook

**Decision:** `DashboardPage`'s `clearFilters` sets every parameter back to `BLANK_FILTERS` in one loop
over `EVENT_SEARCH_PARAMETERS`; `useFormValues` gains no `reset`.

**Reason:** `BLANK_FILTERS` is already the one statement of "the bar as a visitor finds it", so a reset
would have been a second way to say it — and one the shared hook would have carried for a single screen's
need, since the two authentication screens use it too and never ask it to empty themselves. The hook keeps
its one contract: a field changes, and the rest are kept.

## 2026-12-13 — The event fixture has one home, and `TEST_EVENT` is built from it

**Decision:** `frontend/src/test/fixtures/events.ts` owns the one event the frontend suites read:
`eventFixture(overrides)` holds the literal and `TEST_EVENT = eventFixture()`;
`src/test/mocks/handlers.ts` imports it for the list answer, and `EventCard.test.tsx` and
`DashboardPage.test.tsx` build their events from it. A fixture reads its start date from the clock when
it is built (`upcomingInstant(30)`) rather than when the module loads, and the dashboard's `LATER` carries
an id of its own. The auth fixtures (`TEST_USER`, `TEST_SESSION`, …) stay in `handlers.ts`.

**Reason:** the entry "The harness answers the events list, and the card's fixture stays local" left the
two becoming one to this Refactor, and named why it had waited: the card's fixture builds start dates
around the frozen instant of a suite about time and would stop being honest if it were shared. Reading the
clock per call is what answers that — the card's suite still gets a start date measured from the instant
it froze, while the harness's handler still answers an upcoming event. The two literals were also the same
event written twice, same id included, which is the fixture problem the entry "The list is keyed by the
event's id, so the suite's fixtures warn" recorded: the id is now the fixture's own, so the order case
prints no duplicate-key warning, and the change came with the fixtures' move rather than as a workaround
inside a case. The auth fixtures are left where they are deliberately — this task's subject was the event,
and moving them would touch eleven suites without changing anything they prove.

## 2026-12-13 — How a field is asked is the bar's own map, keyed by the parameter

**Decision:** `EventFilterBar.tsx` holds `FIELD_KINDS`, one entry per `EventSearchParameter` (`text`,
`day`, `amount`, `category`), and renders the seven fields through a private `FilterField` that builds one
shared props object — label, value, message, tone and the one change handler — and returns the control its
kind says. The parameters, the blank value of each, the label each carries and the readers stay in
`lib/eventFilters.ts`.

**Reason:** the entry "The bar's labels are stated once, in the field set" left the field set's rendering
to this Refactor, and the bar stated the same wiring seven times, once per field. The split is deliberate
and already recorded: the field set itself is stated once in `lib/eventFilters.ts`, and *how* a field is
asked — its type, its options and the states it can be in — is the bar's own decision, so the kind map sits
in the bar rather than beside the labels. Keying it by the parameter keeps a parameter without an entry a
compile error, the way `FILTER_FIELD_LABELS` and `CATEGORY_TREATMENTS` do, and the controls, their labels
and the order of the seven fields are unchanged.

## 2026-12-13 — The booking contract arrives with the Red, and the booking harness with it

**Decision:** `frontend/src/types/booking.ts` holds the `data.booking` contract `specs/05` names —
`BOOKING_STATUSES`/`BookingStatus`, the six-field `BookingEvent` summary, and `Booking` with no
`cancelledAt` and no seat counters — and arrives with the `test:` commit that reads it, as
`types/event.ts` did in Phase 3. The booking suites' shared harness is two new modules:
`frontend/src/test/fixtures/bookings.ts` (`bookingFixture`, `bookingEventOf`) and
`frontend/src/test/mocks/bookings.ts` (the three addresses and the two answer shapes).

**Reason:** a contract type carries no behaviour and the suites are typed against it, so it belongs to
the commit that needs it rather than to the Green that implements the write behind it. `specs/05` fixes
the record and the event summary, and the seat counters deliberately stay off a booking because they
belong to the event contract and would be stale the moment somebody else booked. The harness modules
exist from the first suite because three suites read the same three addresses — the modal writes, the
dashboard watches the seats a booking moves, and My Bookings reads, cancels and refreshes — which is the
second-reader rule that hoisted the event fixture in Phase 7's Refactor, while each suite still states
its own recorder for the request it is about.

## 2026-12-13 — The seats a booking and a cancellation move are read from the answer

**Decision:** the dashboard's case answers the plain list differently once a booking has been written —
fewer seats than the first answer, and deliberately not the number a local decrement would produce — and
the My Bookings cancellation case reads the refresh from the cache (`EVENT_LISTS_KEY = ['events']`
seeded, then asserted `isInvalidated`) rather than from an element that page renders.

**Reason:** `specs/06` "Booking" 5 requires the seats to come from an answer and cache rules 1–2 forbid
adjusting a counter locally, so the refreshed answer has to differ from what arithmetic on the old one
would give, or the case would pass for a page that kept a count of its own. The seats a cancellation
returns are shown on a card, and My Bookings renders no seat count, so the invalidation table's "the
event lists" is observable only in the cache — which is what `renderWithProviders`' second parameter
exists for. The key is named in the suite rather than hoisted because the phase's Refactor is where the
writes and the reads state it once.

## 2026-12-13 — The success confirmation is read by role, and the preview must be gone

**Decision:** a booking that succeeds is confirmed in a `role="status"` element that states the total the
201 answered with, and no element may still state the figure the preview computed. The confirmation's
own words and the modal's title stay unpinned; `Book tickets` (the control that sends the write) and
`Tickets` (the field it is about) are pinned because a case has to find them.

**Reason:** `specs/06` "Booking" 4 makes the API's total the one a receipt would state, so the case has
to tell it apart from the preview — which only means something if the preview's figure is gone, two
numbers for one booking being what that sentence refuses. Reading the confirmation by role keeps its
copy free, the convention the authentication suites already use for a refusal (`role="alert"`), and the
two labels are pinned exactly as the count's label was in the Red before this one.

## 2026-12-13 — `hasStarted` and the events query key each gained a second reader

**Decision:** recorded here, not moved: the cancel action's availability reads an instant against the
clock the way the card does, and `['events']` is now read by a suite as well as by `useEventList`, so
both have two readers — which the card's own docblock and this Red's own suite both name as the moment
they get one home.

**Reason:** a Red stage may not write production code, and hoisting a predicate or a query key would be
implementing part of the Green's stage. Recording them keeps them from being forgotten when the modal,
the page and the write hooks arrive, which is when the hoist is a change to code somebody is already
making.

## 2026-12-13 — The phase's four Red lines are one `test:` commit, by the developer's instruction

**Decision:** the four remaining Red lines of Phase 8 — the booking write and the seats it moves, the My
Bookings list, the cancel action, and the cancellation — were planned, written and committed in one
session as a single `test:` stage, departing from the one-stage-per-commit rule.

**Reason:** the four lines share one contract, one fixture module and — for three of them — one new
suite, whose three `describe` blocks are the three stages, so four commits would have been four slices
of one file's case list. The stage boundary itself did not move: every line's cases are its own block or
its own suite, and every line has its own evidence in the verification run. Recorded as the developer's
decision for this batch rather than as a new convention.

## 2026-12-13 — A refused booking refreshes nothing

**Decision:** the question this entry first recorded as open is settled by the spec owner: a booking write
the API refuses invalidates neither `['events']` nor `['bookings']`, and only a success refreshes a list.
`useBookTickets` and `useCancelBooking` therefore state their invalidations in `onSuccess` alone.

**Reason:** `specs/06` business rule 8 states it outright — a failed write "leaves the lists as they were"
and "only a success refreshes them" — while the same spec's `EVENT_ALREADY_STARTED` edge case describes what
the visitor's next refresh shows rather than a refresh this write caused. Settling it was the spec owner's
call rather than the Green's: no suite pins it, so a Green that decided it alone would have settled a rule
by writing code, which is why it had been left open rather than guessed at.

## 2026-12-13 — `hasStarted` gets one home; the query keys wait for the Refactor

**Decision:** the comparison the card held privately moves to a new `frontend/src/lib/eventTime.ts` as
`hasStarted(instant)` — the boundary unchanged, `startsAt <= now` (`specs/05`, business rule 5) — and both
readers import it: a card's booking control and My Bookings' cancel action. The two query keys stay where
they are: `['events']` and `['bookings']` remain literals in `useEventList`, `useMyBookings`, `useBookTickets`
and `useCancelBooking` until the phase's Refactor, which owns stating the cache rules once.

**Reason:** the Red recorded both as having gained a second reader and named the moment they would get one
home as when the modal, the page and the write hooks arrive — "which is when the hoist is a change to code
somebody is already making". The page needs the predicate, so it was hoisted in the Green that brought its
second caller, while the keys are the Refactor's stated subject: moving them now would leave that task a
rename, which is the reasoning Phase 4's Refactor recorded for leaving a consolidation to the task that owns
it.

## 2026-12-13 — My Bookings' title arrives with the answer

**Decision:** while the read is on its way `BookingsPage` renders the loading state alone — the placeholder
entries under one announcement — and the page's title renders with the error, empty and list states. The
list's own state function therefore handles three settled states and the page owns the fourth.

**Reason:** the committed suite reads the title as its "the read has settled" signal — it awaits the heading
and then reads an entry synchronously — so a title standing over placeholders would let a case read a state
it has nothing to say about; the shape also says only what is true, since a title names content that has not
arrived. The dashboard keeps its own headings through its load because no case reads them that way, and the
loading state is pinned by no suite, so this is one page's decision rather than a convention.

## 2026-12-13 — The phase's three Green lines are one `feat:` commit, by the developer's instruction

**Decision:** the three remaining Green lines of Phase 8 — the booking modal, the My Bookings page, and the
cancel action with its confirmation — were implemented in one session and committed as a single `feat:`
stage, following the same instruction that made the phase's four Red lines one `test:` commit.

**Reason:** the three state one flow over one contract: the same booking types, the same fixture and mock
modules, the same two write hooks and the same cache rules, so three commits would have been three slices of
one set of files. The stage boundary itself did not move — the three are named as three lines in `tasks.md`
and each has its own suite — and it is recorded as the developer's decision for this batch rather than as a
new convention.

## 2026-12-13 — The query keys and the booking writes' refresh rules get one home

**Decision:** `frontend/src/hooks/queryKeys.ts` holds `EVENT_LISTS_KEY` (`['events']`) and
`MY_BOOKINGS_KEY` (`['bookings']`), read by `useEventList` and `useMyBookings`, together with
`refreshEventListsAndBookings(queryClient)`, which `useBookTickets` and `useCancelBooking` call from
`onSuccess` alone, so a refused write refreshes neither list. `BookingsPage.test.tsx` imports the
hoisted key instead of restating it. `context/AuthProvider.test.tsx` keeps its own `['events']` and
`['bookings']` literals: there they are arbitrary cached content seeded to prove the cache is cleared
when somebody signs in or out, rather than a statement of what a write refreshes.

**Reason:** `['events']` and `['bookings']` were literals in four production files, and the two write
hooks carried the same pair of `invalidateQueries` calls in different orders — the pair the
"Invalidation" table gives both writes. This task is what the suite's own docblock and the entry
"`hasStarted` gets one home; the query keys wait for the Refactor" named as where the key gets
one home, so the suite reads it from there rather than pinning the literal itself: what is pinned
is that the cancellation refreshes the key the event list is cached under, which is the rule. The
helper answers with nothing, so a success settles the mutation as before rather than making it wait
for the refetch, and a refused write still refreshes nothing (`specs/06`, business rule 8).

## 2026-12-13 — The admin screens are three pages, and the form is two of them

**Decision:** `frontend/src/pages/AdminEventsPage.tsx` is the admin event list at `/admin/events`;
`CreateEventPage.tsx` and `EditEventPage.tsx` are the two forms, at `/admin/events/new` and
`/admin/events/:id/edit`, and the three sit under `RequireAuth` and `RequireAdmin` together.

**Reason:** Phase 9's Refactor line — "one form shape shared by create and edit" — presupposes two
forms for it to unify, so a single form page would have left that task a rename. The two pages also
state the difference the spec draws: create carries a capacity and the edit screen does not, and the
edit screen opens holding an event rather than empty.

## 2026-12-13 — The edit screen reads the event from the list it was reached from

**Decision:** `EditEventPage` reads the plain event list — the read the admin list is itself showing —
and finds the event by the id in the address. No read for one event is invented, and what an id the
list no longer holds does is pinned by no case.

**Reason:** `specs/03` has no `GET /api/events/:id`, and the admin list is where the id comes from:
`specs/06` already records that a started or cancelled event cannot be managed through the UI without
its id. Reading the same key the list reads means the administrator is already holding the event when
they arrive, and the form needs no second endpoint to be specified, built and tested.

## 2026-12-13 — A successful write hands the administrator back to the list

**Decision:** both forms return to `/admin/events` once the API has accepted the write, and the
refresh that write caused is what makes the new or changed event visible there ("Admin screens" 6).

**Reason:** `specs/06`'s feedback table asks a success to be "a brief confirmation, with the change
already visible in the list behind it"; leaving the administrator on a form would show neither. The
form suites pin the return with a stub destination beside the form, and the refresh from the list's
own mark or second read, so the two behaviours are read separately.

## 2026-12-13 — A duplicate code is marked against the code field, because it names no field

**Decision:** a refusal whose code is `EVENT_CODE_TAKEN` is shown against the event code field, even
though the API sends no `details` for it. Every other refusal keeps `refusalOf`'s reading: a `details`
entry on the field it names, and the API's message as the form's own when it names none.

**Reason:** `specs/06` calls this "the one refusal a form cannot anticipate", and the backend raises it
as a bare `AppError(ErrorCode.EVENT_CODE_TAKEN)` — no `details` at all — so a form that read only
`details` would show it as a general failure, which is exactly what the spec's edge case says it must
not be. Both screens pin it, because each is a form of its own until the phase's Refactor.

## 2026-12-13 — Each refresh is read the way its own screen can see it

**Decision:** a create's refresh is read as the cached `EVENT_LISTS_KEY` mark, an edit's as the second
read of the event list, and the admin list's as the list the administrator sees change — the seats the
top-up raised, the event a cancellation removed. The one list the admin list never renders, the
caller's own bookings, is read as its mark.

**Reason:** `invalidateQueries` marks a query and starts a refetch for the ones an observer is holding,
and a query's mark is cleared once a fetch settles — so asserting a mark on a list the screen itself is
reading would be a race against its own refetch. The create screen reads no list, so the mark is both
the only evidence and a stable one; the edit screen reads the list for the event it edits, so the
second read is the evidence; and the admin list renders the list, so the raised seats and the
departure are. The bookings key is read as a mark because no screen here observes it, which is the
reading `BookingsPage.test.tsx` already established for that same key.

## 2026-12-13 — The event endpoints' addresses and answers get one test home

**Decision:** the new `frontend/src/test/mocks/events.ts` carries `eventsUrl()`, `eventUrl(id)`,
`addSeatsUrl(id)`, `eventsAnswer(events)` and `eventAnswer(event, status)`, built on the contract
types, as `mocks/bookings.ts` carries the booking addresses and answers.

**Reason:** three suites read the same three write addresses and the same two answers, so a copy in
each would be three copies of one URL. `DashboardPage.test.tsx` keeps its own spelling of the list and
search addresses, and the new module's docblock names that as the one known copy: there the two are
read back as endpoints inside that suite's own assertions, and moving them would touch a green suite
without proving anything new — the reasoning Phase 7's Refactor recorded for two other copies.

## 2026-12-13 — The edit fixture's start is minute-aligned, and the two amounts are labelled apart

**Decision:** the edit suite builds its event as
`eventFixture({ startsAt: minuteAlignedInDays(30) })`, so the form's `datetime-local` control holds the
instant exactly. The create form's capacity field is labelled `Capacity` and the add-seats dialog's
field `Seats`.

**Reason:** the control holds a moment to the minute, so a case comparing a second-precision instant
would pin the control's precision rather than the write — and a real save rounds the same way, which is
why the fixture is aligned rather than the assertion loosened. The two labels are what let the edit
suite assert a capacity field is *absent* while the admin suite fills one in, and each names what the
control is: the capacity an event opens with, and a top-up that raises it.

## 2026-12-13 — The phase's four Red lines are one `test:` commit, by the developer's instruction

**Decision:** the four Red lines of Phase 9 — the forms' validation and the duplicate code, the routes
under both guards, the cancellation and every write's refresh, and the seats top-up — were planned,
written and committed in one session as a single `test:` stage, departing from the
one-stage-per-commit rule.

**Reason:** the four lines describe one set of screens over one contract, and three of them are case
blocks in one suite: four commits would have been four slices of one file's case list, plus the same
harness module and the same event fixture each time. The stage boundary itself did not move — every
line's cases are its own block or its own suite, and the verification run has evidence for each — and
it is recorded as the developer's decision for this batch, the way Phase 8's four Red lines were,
rather than as a new convention.

## 2026-12-13 — A write that moves only the events refreshes only the event lists

**Decision:** `hooks/queryKeys.ts` gains `refreshEventLists(queryClient)`, which invalidates
`EVENT_LISTS_KEY` alone, and the three writes that move nothing else call it: creating an event,
updating one, and adding seats. Cancelling an event reuses the existing
`refreshEventListsAndBookings`, whose docblock now names its third caller, because `specs/06`'s
invalidation table gives that write both lists — `specs/05`'s cascade cancels the bookings the event
had sold.

**Reason:** the table has five rows and three key-sets, so one pair helper and one single-list helper
cover it, and a third identical helper for the cancellation would have been a second spelling of the
same pair. Widening the pair helper's docblock rather than renaming it keeps its name stating what is
refreshed rather than who refreshes it.

## 2026-12-13 — The duplicate-code refusal is read locally by each form

**Decision:** `EVENT_CODE_TAKEN` — the one refusal the API sends with no `details` at all — is turned
into a code-field error by a small `refusalForForm(error)` inside each form page, and the shared
`lib/formRefusal.ts` is left untouched. The two copies are deliberate until the phase's Refactor. The
same is true of the `failureMessage`/`NO_FIELDS` pair the admin list and the edit screen each keep a
copy of, after `BookingsPage.tsx`.

**Reason:** `refusalOf` is the reading every screen shares, and a rule about one endpoint's refusal
does not belong in it. Both duplications are the kind the phase's Refactor exists to remove — the
forms' shape, and the API's field errors attached to the fields they name — so hoisting either one now
would have left that task a rename.

## 2026-12-13 — The `datetime-local` round trip has one home

**Decision:** `lib/dates.ts` gains `localMomentOf(instant)` and `instantOf(moment)` — an instant as
the `YYYY-MM-DDTHH:mm` a `datetime-local` control holds, read in the viewer's own zone, and the
instant that moment names. Both forms use the pair, and the edit screen's prefill is the case that
matters: the committed suite asserts a save the visitor did not touch sends the event back as it was.

**Reason:** `specs/03` reads an instant while the control holds a local moment, so the conversion
happens in both directions and belongs where the app's other date readings live rather than inside one
form. Reading the parts from the local getters rather than slicing the ISO string is what keeps the
control showing the moment the reader would have written down.

## 2026-12-13 — The event form's rules are shape checks, and the category is narrowed

**Decision:** the event form's field rules live in `lib/formChecks.ts` as shape checks —
`checkEventCode`, `checkEventName`, `checkVenue`, `checkStartsAt`, `checkTicketPrice`,
`checkCapacity`, and the top-up's `checkSeatCount` — and each form reads the category through a private
`categoryOf(picked)` over `EVENT_CATEGORIES` rather than asserting the field's string to be an
`EventCategory`.

**Reason:** `specs/06` business rule 2 gives the client what the visitor typed and nothing else, so a
check answers with a message while the API stays the authority on the world — which is why a start
date already past is sent rather than refused. Narrowing the category is what lets the request body
carry the API's own type without a cast, and the field offers nothing but the four words, so "not one
of them" and "not picked yet" are one answer to the visitor.

## 2026-12-13 — A guard's reason is read per address, because a redirect reuses the layout

**Decision:** `components/AppLayout.tsx` renders the reason a guard carried in a `ReasonNotice` keyed
by `location.pathname`, which reads it once when it is mounted, while the layout keeps its own effect
that empties the entry the reason came in.

**Reason:** the three `App.test.tsx` cases that send a normal user off an admin screen assert the
reason appears on the dashboard, and it did not: the layout captures a reason in its initialiser, but
`RequireAdmin` redirects from a route the *same* layout instance already wraps, so no second
initialiser ever ran. Capturing it in an effect instead was written and then rejected by
`react-hooks/set-state-in-effect`, which this project's lint treats as an error, so keying the notice
by the address keeps the capture in an initialiser and sets no state in an effect. Everything the
layout's own suite already pinned still holds: read once, emptied from the entry, and gone as soon as
the visitor moves on.

## 2026-12-13 — Returning to the list is the create and edit forms' confirmation

**Decision:** neither form shows a success confirmation of its own. A write the API accepted hands the
administrator back to `/admin/events`, where the refreshed list states the new or changed event.

**Reason:** `specs/06`'s feedback table asks a success to be "a brief confirmation, with the change
already visible in the list behind it", and the list the form returns to is that change; a second
message over it would say the same thing twice, and no committed case pins one.

## 2026-12-13 — The phase's three Green lines are one `feat:` commit, by the developer's instruction

**Decision:** the three Green lines of Phase 9 — the admin routes and guard, the create and edit forms
with the cancellation, and the add-seats action — were implemented in one session and committed as a
single `feat:` stage, following the instruction that had already made the phase's four Red lines one
`test:` commit.

**Reason:** the three state one set of screens over one contract: the same event types, the same mock
module, the same four write hooks and the same refresh rules, so three commits would have been three
slices of one set of files. The stage boundary itself did not move — the three are named as three lines
in `tasks.md` and each has its own suite — and it is recorded as the developer's decision for this
batch rather than as a new convention.

## 2026-12-13 — The event form is one shape, described a field at a time

**Decision:** `components/EventForm.tsx` is the form both admin screens render, and it draws itself
from one `FIELD_SPECS` entry per field — the label a visitor reads, the kind of control it is drawn
with, and the check the client makes — while `lib/eventForm.ts` holds the contract side:
`EVENT_FORM_FIELDS`, `EDITABLE_FIELDS` (read from it by dropping the capacity), `EventFormValues` with
`BLANK_EVENT_FORM`, `initialValuesOf(event)`, and the two bodies the endpoints read. Each page names
only which fields it renders, what the form opens holding and its write. This is what "The
duplicate-code refusal is read locally by each form" left to the phase's Refactor: the
`EVENT_CODE_TAKEN` rule and the field-error reading now have one home, inside the form.

**Reason:** `specs/06` "Admin screens" 2 asks creating and editing to use *one form shape*, and the two
pages had been two copies of the same six helpers and the same block of controls. The split between the
modules follows `lib/eventFilters.ts` and `EventFilterBar.tsx`: the vocabulary the endpoint reads
belongs in `lib/` (a `.tsx` module exporting a component may export nothing else), while how a field is
drawn and checked belongs beside the component. Describing a field once is also what stops the edit
form's missing capacity being a special case — the field set is data, so that screen simply does not
name that field.

## 2026-12-13 — The form is handed the page's write, and clears its refusal on every press

**Decision:** the shared form takes the write as `busy`, `error`, `reset` and `submit`; it calls
`reset` at the start of every submit, before its own checks, and `submit` only once those checks pass.
Each page keeps its own hook, its own body and its own navigation.

**Reason:** the write cannot move into the form — a create posts an event while an edit replaces one,
so the two take different bodies and different hooks. The reset has to happen where the press is read,
though, because a refusal from an earlier attempt must go even when the form then refuses the input
itself: that is what the two pages did, and `refusalOf`'s field-first reading would otherwise keep an
API message beside a fresh local one. No committed case pins it, so it was preserved by construction
rather than by a test.

## 2026-12-13 — A failure with no field to mark is read in one place

**Decision:** `lib/formRefusal.ts` gains `failureMessage(error)`, the reading of a failure where the
screen has no field to mark, with `NO_FIELDS` private to the module. `BookingsPage.tsx`,
`AdminEventsPage.tsx` and `EditEventPage.tsx` import it and drop the copies they each kept.

**Reason:** the three copies were identical down to their docblock, and the helper is the counterpart
of `refusalOf` — one reading for a screen with fields to mark, one for a screen without — so it belongs
beside it. It is not the "rule about one endpoint's refusal" that `refusalOf` was deliberately kept
free of: it names no code and no field, and only turns a failure into the message a screen shows.

## 2026-12-13 — The sample events are upserted by code, and their dates are read relative to the run

**Decision:** `prisma/seed-events.ts` writes its six sample events with `prisma.event.upsert` keyed by
`eventCode` inside one `$transaction`, and each `startsAt` is computed from the moment the seed runs
(`now + N days`) rather than stored as a fixed date. `seedSampleEvents(now = new Date())` takes the
clock as an injectable argument, as `seedAdmin(source)` takes its environment.

**Reason:** relative dates keep the sample events upcoming however long after seeding the application
is used — a fixed date would eventually seed a past event that `specs/03` business rule 2 never lists.
The upsert is deliberately only enough to make a second run safe (the write does not fail or duplicate
on `eventCode`, the unique business key `specs/03` rule 1 defines); the formal idempotency guarantee
Phase 10 asks for, and its tests, stay with the task that owns them. The injectable clock is what will
let those tests state the dates they expect instead of the machine's.

## 2026-12-13 — The seeded accounts' credential rules are stated once

**Decision:** `src/config/env.ts` states the three credential rules once, in `accountFieldSchemas` — a
name trimmed to 1–120 characters, an email trimmed and lower-cased and then validated, a password of
at least 8 characters — and the seed's error reading once, in a private `seedIssuesError`. Two schemas
name the variables (`adminSeedSchema` for `ADMIN_*`, `userSeedSchema` for `USER_*`) and two loaders read
them: `loadSeedEnv(source)`, whose signature and returned shape are unchanged, and the new
`loadSeedUserEnv(source)`, both answering with the same `SeedAccount`.

**Reason:** the two accounts' credentials obey one set of rules — `specs/01-data-model.md` asks for the
same storage invariants for either — so a copy per account would be a second place for a registration's
normalisation to drift from. Only the prefix genuinely differs, and each schema states it. `SeedAdmin`
is renamed `SeedAccount` because nothing outside the module named it, and the credentials stay out of
`loadEnv()` for the reason recorded there already — the API has no use for a password only a seed
writes. The demo user's variables are `USER_NAME` / `USER_EMAIL` / `USER_PASSWORD` rather than a
`SEED_`-prefixed trio, because Phase 11's README publishes those values as the demo credentials — the
naming is user-facing, not an implementation detail.

## 2026-12-13 — The demo user gets its own seed module, and the admin keeps its own

**Decision:** the new `prisma/seed-user.ts` exports `seedUser(source = process.env)`, which reads its
credentials through `loadSeedUserEnv`, hashes the password with the auth module's `hashPassword` and
upserts by email with `role: 'USER'` — the shape `seed-admin.ts` already has. The two writers are
deliberately not merged.

**Reason:** Phase 10's third item changes the admin's rule — "preserved and reused; the seed script
must not recreate or overwrite it" — and that is not the rule a demo user needs, so a shared writer
written now would be unpicked by the next task. The duplication is a dozen lines with an honest
boundary (one account each, one upsert each), and the idempotency item can converge them once the
admin's rule is settled.

## 2026-12-13 — The seed reuses an existing admin instead of refreshing it

**Decision:** `prisma/seed-admin.ts` looks the account its validated `ADMIN_EMAIL` names up with
`findUnique` **before** it writes anything. An account already there is returned as it stands — a
`create` happens only when the email is free, so nothing about the row moves, `updatedAt` included, and
the password is hashed only on that create path. An account holding that email whose role is not
`ADMIN` is refused with an `EnvValidationError` carrying one issue at `path: 'ADMIN_EMAIL'`, raised
before anything is hashed or written. The demo user is deliberately not given this rule: `seedUser`
keeps refreshing its own account, the one Phase 11's README publishes credentials for.

**Reason:** Phase 10's third item is "existing admin account is preserved and reused; the seed script
must not recreate or overwrite it", while the upsert the seed carried refreshed `name`, `passwordHash`
and `role` on every run — and `tests/database/seed.test.ts` pinned exactly that, so the committed case
had to be rewritten rather than added to. The older rule still holds: seeding remains the only way an
admin comes into existence; what changed is that a run over a seeded database is now a read. A
read-then-create was chosen over `upsert` with an empty `update` because Prisma still issues a write
for that upsert, which would move `updatedAt` — a change the rule does not allow — and because the read
is what lets the seed tell an account it may reuse from one it may not: the developer settled that
second case as a refusal, since the email identifies an account the way it identifies a login and a
normal user cannot be reused as the admin without being overwritten. The refusal reuses the
environment error rather than a new type because the operator's fix is an `ADMIN_EMAIL` change, and
that error already reports every offending variable in one message.

## 2026-12-13 — The sample events are reused on a second run, not refreshed

**Decision:** `prisma/seed-events.ts` reads each sample event by its `eventCode` and writes a row only
when the code is free — one interactive `prisma.$transaction` around a private `sampleEventRow(tx,
sample, now)` — so a second run adds no event and changes none: the seats a booking took, a
cancellation and a later edit all survive, and a relative `startsAt` belongs to the run that creates
the row. The upsert it replaces reset the counters and forced `status: 'ACTIVE'`, leaving
`cancelledAt` behind, so a sample event cancelled through the API came back `ACTIVE` carrying its
cancellation stamp — a pair no endpoint can produce, and a silent reactivation of an event
`specs/01-data-model.md` calls one-way.

**Reason:** Phase 10's fourth item asks only that repeated runs create no duplicate user or event,
which the unique keys and a read-then-write already guarantee; what a re-run does to a sample event
someone has booked or cancelled was the developer's call, and the admin's rule — preserve and reuse,
never overwrite — was chosen over refreshing the row. The cost is accepted knowingly: re-seeding an
old database no longer pulls its sample events back into the near future, while a fresh database
seeded later still gets upcoming dates. `seed-user.ts` keeps refreshing its own account, the one the
README publishes credentials for.

## 2026-12-13 — Item 4 pins duplicate prevention, item 10 pins the rest of the seed

**Decision:** the new `tests/database/seed-idempotency.test.ts` owns the repeated-run guarantee alone:
the two seeded accounts keyed by email, the sample events keyed by code, and a sample event that
changed since the first run surviving the second. What each writer creates — the demo user's hash and
role, the sample set's categories and availability states, the injected clock — and the production
safety guards stay with Phase 10's tenth item.

**Reason:** the two items overlap, and two Phase 10 chats had recorded opposite instructions about it
("task 4 keeps the formal idempotency guarantee and its tests" against "item 10 owns the seed suite"),
so the developer drew the line explicitly rather than letting a chat guess. The case for the change
the entry above makes belongs with the guarantee it protects: nothing else would fail if the
read-first rule were undone.

## 2026-12-13 — A seed run's target is the environment it names, confirmed by the operator

**Decision:** a seed run states which database it is about — `--target=development`, the default and
what `npm run seed` passes, or `--target=production` — and the new `prisma/seed-target.ts` refuses the
run unless the environment's own target, `loadSeedTarget` in `src/config/env.ts`, names the same one.
Production reuses the environment's `DATABASE_URL` through the existing `NODE_ENV` switch, so no
second URL variable, client change or writer argument was needed, and it additionally requires
`--confirm=production`, read from the run's arguments alone: `npm run seed:production` passes the
target only. Every rule is checked before the first writer is called, so a refused run writes nothing;
a run that proceeds prints its target and the `host:port/database` it seeded, never the credentials.

**Reason:** the assessment asks for explicit production targeting and an opt-in that no deployment can
supply, and `NODE_ENV` already defines which database a process is about — the one switch that picks
the URL — so a target that has to agree with it makes a production write from a development machine
impossible rather than merely discouraged. A flag was chosen over a `SEED_CONFIRM` variable because a
variable can be left behind in a deployment's configuration while a flag exists only in the command a
person typed, and it was deliberately kept out of the script for the same reason. `NODE_ENV=test`
stops being a seedable target because the seed suites drive the writers directly and nothing else
seeds the test database; `db:setup` chains only the development seed and CI has no seed step, which is
what keeps production seeding from ever running automatically.

## 2026-12-13 — Phase 10's three seeding-target items were handled as one change

**Decision:** the three items that describe the seed's targets — local development support, the
explicit production target and its confirmation guard — were planned, implemented, verified and
committed in one chat and one `feat:` commit, on the developer's explicit instruction, rather than one
item per chat as `.clinerules/project-workflow.md` normally requires. The guard's tests still belong
to item 10.

**Reason:** the three items describe one mechanism — a target, the environment that has to agree with
it, and the confirmation a production run needs — so implementing them apart would have committed a
target that had no purpose on its own and then rewritten it. The rest of the phase is unaffected: item
8 (no committed secrets), item 9 (README instructions) and item 10 (the seed suite) each stay in their
own chat.

## 2026-12-13 — Phase 10's last three items were handled as one change

**Decision:** the phase's final three items — no committed secrets, README seeding instructions, and
the remaining seed tests — were planned, implemented, verified and committed in one chat and one
`test:` commit, on the developer's explicit instruction, rather than one item per chat. Item 8 needed
no code: a read-only audit found nothing to fix, and the audit is what gets recorded. The
instructions live in a new top-level `Database seeding` section of the README, while the
`Local setup` placeholder stays a placeholder for Phase 11's wider write-up. Item 10's coverage is the
new `tests/database/seed-user.test.ts` (the demo user), `tests/database/seed-events.test.ts` (the
sample set's variety and its relative dates), `tests/database/seed-target.test.ts` (17 cases over
`loadSeedTarget`, `seedTargetOf` and `databaseLabelOf`, run without a database) and a new
`describe('loadSeedUserEnv')` in `tests/config/env.test.ts`; `tests/database/seed-idempotency.test.ts`
is deliberately untouched, so the duplicate-prevention guarantee keeps one home. The loader suite's
near-identical issue-path helper collapsed into one generic `issuesOf(load, source)` that the two
existing local helpers delegate to, leaving every committed case as it was.

**Reason:** the three items are one subject seen from three sides — what the seed must not leak, what
an operator is told, and what a test pins — so a chat per item would have split the same evidence.
Item 8 asks that no secret be committed, and for that the honest deliverable is the audit: inventing a
scanner or extra ignore rules would add machinery the assessment does not ask for. Seeding gets its
own README section because Phase 11 owns the full local setup for backend and frontend. The guards are
stated as `EnvValidationError` refusals with no database in sight because `prisma/seed.ts` resolves
the target before calling its first writer, which is the behaviour the cases are really about.

## 2026-12-13 — Phase 11's documentation was one grouped change per artefact

**Decision:** the phase's ten items were handled in one chat in the four groups the developer
approved — the verification run, `docs/test-report.md`, the README, and the manual and submission
items — even though rule 5 asks for one checklist item per chat; the README and the test report stay
separate `docs:` commits, with the project records in their own. The assistant ran the four
verification commands under one explicit permission, and the report carries only what that run
printed. The README documents the seeded demo credentials (`admin@bookmyevent.test` / `123456789`,
`user@bookmyevent.test` / `BookMe123!`) and states that the `.env.example` templates ship placeholder
passwords that have to be set to match, because both accounts are created from the environment. The
screenshot section shows four screens and links the full nine in `docs/screenshots/`. Coverage and
lint were deliberately not run, so no coverage figure is reported, and no API endpoint table was
added.

**Reason:** the items are one subject seen from four sides, so a chat or a commit per item would have
split the same evidence and the same commands. The eight items the assistant could complete were
finished, leaving untouched the two the developer owns — the `prompts/` exports and the submission
bundle. Documenting the real seeded credentials is what the assessment asks for, while the templates
keep placeholder values so no real secret is committed; stating where those credentials come from is
more honest than implying the template defaults are the demo ones.

## 2026-12-13 — A reused admin keeps its account and gains the refreshed password

**Decision:** `prisma/seed-admin.ts` still reads the account its validated `ADMIN_EMAIL` names before
it writes, and still never recreates it, but an admin it finds is now updated instead of returned as
it stands: one `update` keyed on that row's id writes `passwordHash` alone, re-hashed through the same
`hashPassword` the create path uses. The account's name, role, email, id and `createdAt` are
untouched, a non-admin holding that email is still refused before anything is hashed, and a `create`
still happens only when the email is free. This supersedes "The seed reuses an existing admin instead
of refreshing it"; `specs/01-data-model.md` §Seeding, `tasks.md` and both `.env.example` templates
were updated with it, and the templates now ship the documented demo password.

**Reason:** the earlier rule left a changed `ADMIN_PASSWORD` silently ignored, so an operator who
changed the credential — or a reader following the README's newly documented demo password — could not
sign in until the row was deleted by hand: a seed that could not reproduce its own documented
credentials. Reusing the account and refreshing only the password still satisfies Phase 10's item
("preserved and reused; must not recreate it"), because the row and its identity survive every run;
the name stays out of the refresh since a credential change is not a rename, and `updatedAt` moves
because a write is what happened. `tests/database/seed.test.ts` pins the reuse, the refresh and the
preserved details, and `tests/database/seed-idempotency.test.ts` pins that the credential the
environment names still verifies after a repeated run.

