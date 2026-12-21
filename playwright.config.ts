import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

// A test-only port: `astro dev` defaults to 4321, so the two never collide.
const PORT = 4322;
const BASE_URL = `http://127.0.0.1:${String(PORT)}`;

// macOS 27 workaround (microsoft/playwright#42768): Playwright's Firefox looks up
// ~/Library/Application Support/Firefox, which macOS 27 protects, so it can't start
// from a terminal or editor. On macOS only, point Firefox's home folder at a scratch
// folder. Linux (CI) is unaffected. Remove once Playwright's Firefox no longer needs it.
function firefoxLaunchOptions(): { env?: Record<string, string> } {
  if (process.platform !== 'darwin') return {};
  const home = join(tmpdir(), 'playwright-firefox-home');
  mkdirSync(home, { recursive: true });
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) env[key] = value;
  }
  return { env: { ...env, CFFIXED_USER_HOME: home } };
}

// Browser tests run against the built site in dist/, served by `astro preview`.
// Run `npm run build:test` first; CI builds in its own step.
// `--ignore-lock` keeps the server in the foreground: under an AI agent, Astro 7's
// preview would otherwise detach into the background and exit at once.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${String(PORT)} --ignore-lock`,
    url: `${BASE_URL}/`,
    reuseExistingServer: false,
  },
  // The five browser profiles from spec Section 8.
  projects: [
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'desktop-firefox',
      use: { ...devices['Desktop Firefox'], launchOptions: firefoxLaunchOptions() },
    },
    { name: 'desktop-safari', use: { ...devices['Desktop Safari'] } },
    { name: 'pixel-7', use: { ...devices['Pixel 7'] } },
    { name: 'iphone-15', use: { ...devices['iPhone 15'] } },
  ],
});
