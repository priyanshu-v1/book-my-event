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
