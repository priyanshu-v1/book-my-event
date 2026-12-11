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
