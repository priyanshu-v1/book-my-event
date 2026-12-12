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
