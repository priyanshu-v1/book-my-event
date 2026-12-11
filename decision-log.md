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
