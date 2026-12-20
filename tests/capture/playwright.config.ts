import { fileURLToPath } from 'node:url';

import { defineConfig, devices } from '@playwright/test';

const PORT = 4323;
const BASE_URL = `http://127.0.0.1:${String(PORT)}`;

// One-off: screenshots of the rebuilt pages for side-by-side review with today's site
// (tests/baseline/compare.html). Run `npm run build` first. Not part of `npm run check`.
export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results',
  timeout: 60_000,
  workers: 1,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: BASE_URL },
  webServer: {
    cwd: fileURLToPath(new URL('../..', import.meta.url)),
    command: `npm run preview -- --host 127.0.0.1 --port ${String(PORT)} --ignore-lock`,
    url: `${BASE_URL}/`,
    reuseExistingServer: false,
  },
});
