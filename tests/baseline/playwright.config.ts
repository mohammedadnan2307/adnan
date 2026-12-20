import { defineConfig, devices } from '@playwright/test';

import { SITE_URL } from '../../src/config/site';

// One-off: screenshots of today's LIVE site, the reference for side-by-side comparisons
// with the rebuilt pages (spec Section 8). Not part of `npm run check`.
export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results',
  timeout: 120_000,
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: SITE_URL,
  },
});
