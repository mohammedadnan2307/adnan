import { expect, test } from '@playwright/test';

// Phase 1 serves today's pages unchanged from public/. Later phases replace them
// one by one with rebuilt pages, and those pages' tests replace these checks.
const PAGES = [
  { path: '/', title: 'Adnan' },
  { path: '/about/', title: 'About | Adnan' },
  { path: '/polynomial-solver/', title: 'Polynomial Equation Solver | Adnan' },
  { path: '/encrypt-decrypt/', title: 'Encryption-Decryption | Adnan' },
] as const;

for (const { path, title } of PAGES) {
  test(`${path} is served from the build with all of its own files`, async ({ page, baseURL }) => {
    if (!baseURL) throw new Error('baseURL must be set in playwright.config.ts');
    const origin = new URL(baseURL).origin;

    // Today's pages load libraries from public CDNs. Those requests are blocked
    // here, so the test is fast and depends only on what this site serves.
    await page.route(
      (url) => url.origin !== origin,
      (route) => route.abort(),
    );

    const brokenOwnFiles: string[] = [];
    page.on('response', (response) => {
      const url = new URL(response.url());
      // Browsers may ask for /favicon.ico on their own; today's pages take their icons from the CDN.
      if (url.origin === origin && url.pathname !== '/favicon.ico' && response.status() >= 400) {
        brokenOwnFiles.push(`${String(response.status())} ${url.pathname}`);
      }
    });
    page.on('requestfailed', (request) => {
      const url = new URL(request.url());
      if (url.origin === origin) brokenOwnFiles.push(`failed ${url.pathname}`);
    });

    const response = await page.goto(path);

    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(title);
    expect(brokenOwnFiles).toEqual([]);
  });
}
