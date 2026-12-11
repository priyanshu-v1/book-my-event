import { createApp } from './app.js';
import { getEnv } from './config/env.js';

// Reading the validated environment first means a misconfigured process stops here, with every
// problem listed, instead of failing at the first use of a variable.
const { port } = getEnv();

createApp().listen(port, () => {
  console.log(`Book My Event API listening on http://localhost:${port}`);
});
