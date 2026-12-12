/// <reference types="vite/client" />

/**
 * Environment variables the SPA reads.
 *
 * Vite inlines everything prefixed with `VITE_` from `frontend/.env` at build time (the root
 * `.env.example` is the master reference for the whole project). Declaring them here keeps
 * `import.meta.env` typed instead of an untyped record; the request module in `src/api/` is the one
 * reader of `VITE_API_BASE_URL`.
 */
interface ImportMetaEnv {
  /** Base URL of the API, including the `/api` prefix, e.g. `http://localhost:4000/api`. */
  readonly VITE_API_BASE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
