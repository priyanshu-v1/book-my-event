import { createApp } from './app.js';

// Read straight from the environment for now; `src/config/env.ts` takes over
// this lookup (zod-validated, `TEST_DATABASE_URL` aware) in the next task.
const port = Number(process.env.PORT ?? 4000);

createApp().listen(port, () => {
  console.log(`Book My Event API listening on http://localhost:${port}`);
});
