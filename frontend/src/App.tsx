/**
 * The application shell.
 *
 * Phase 6 replaces this with the real layout, auth context and routes. Until then it renders the
 * product name that `src/App.test.tsx` asserts, which proves React, Tailwind, jsdom and the mock
 * server are wired together without inventing behaviour ahead of its specification.
 */
export default function App() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <h1 className="p-8 text-3xl font-semibold">Book My Event</h1>
    </main>
  );
}
