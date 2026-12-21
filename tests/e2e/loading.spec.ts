import { expect, test, type Page } from '@playwright/test';

import { stubChat, turnOnDataSaver } from './helpers';

// The first tile's page. Its link is on the first screen in every profile.
const TILE_PAGE = '/polynomial-solver/';

/** Records the path of every request the page makes. */
function recordRequests(page: Page): Set<string> {
  const paths = new Set<string>();
  page.on('request', (request) => paths.add(new URL(request.url()).pathname));
  return paths;
}

/** True once TILE_PAGE was prefetched: a prefetch link (Chromium, Firefox) or a request (WebKit). */
async function tilePagePrefetched(page: Page, requested: Set<string>): Promise<boolean> {
  if (requested.has(TILE_PAGE)) return true;
  return (await page.locator(`link[rel="prefetch"][href$="${TILE_PAGE}"]`).count()) > 0;
}

test.beforeEach(async ({ page }) => {
  await stubChat(page);
});

for (const path of ['/', '/about/', '/no-such-page/']) {
  test(`${path}: nothing loads from other sites before the page has loaded`, async ({
    page,
    baseURL,
  }) => {
    if (!baseURL) throw new Error('baseURL must be set in playwright.config.ts');
    const origin = new URL(baseURL).origin;
    const early: string[] = [];
    let loaded = false;
    page.on('load', () => {
      loaded = true;
    });
    page.on('request', (request) => {
      if (!loaded) early.push(request.url());
    });
    await page.goto(path);
    expect(early.filter((url) => new URL(url).origin !== origin)).toEqual([]);
  });
}

test('no page is prefetched before the page has loaded', async ({ page }) => {
  const early: string[] = [];
  let loaded = false;
  page.on('load', () => {
    loaded = true;
  });
  page.on('request', (request) => {
    if (!loaded) early.push(new URL(request.url()).pathname);
  });
  await page.goto('/');
  expect(early).not.toContain(TILE_PAGE);
});

test('links on screen are prefetched in the background once the page has loaded', async ({
  page,
}) => {
  const requested = recordRequests(page);
  await page.goto('/');
  await expect.poll(() => tilePagePrefetched(page, requested), { timeout: 5000 }).toBe(true);
});

test('with Data Saver on, nothing is prefetched in the background', async ({ page }) => {
  await turnOnDataSaver(page);
  const requested = recordRequests(page);
  await page.goto('/');
  await page.waitForTimeout(3000); // longer than the background step's 2-second limit
  expect(await tilePagePrefetched(page, requested)).toBe(false);
});

test('the page asks supporting browsers to pre-render the next page on intent', async ({
  page,
}) => {
  await page.goto('/');
  const rules = await page.locator('script[type="speculationrules"]').textContent();
  expect(JSON.parse(rules ?? '{}') as unknown).toEqual({
    prerender: [
      {
        source: 'document',
        where: {
          and: [
            { href_matches: '/*' },
            { not: { selector_matches: '[download], [data-no-prerender]' } },
          ],
        },
        eagerness: 'moderate',
      },
    ],
  });
});

test('a page shown again from the back/forward cache catches up with the chosen theme', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('theme', 'dark');
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
});

test('a pre-rendered page catches up with the chosen theme when it is shown', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('theme', 'dark');
    document.dispatchEvent(new Event('prerenderingchange'));
  });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
});

for (const path of ['/', '/about/', '/no-such-page/']) {
  test(`${path} logs no errors and sets no cookies`, async ({ page, context, baseURL }) => {
    if (!baseURL) throw new Error('baseURL must be set in playwright.config.ts');
    const pageUrl = new URL(path, baseURL).href;
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      // Only the 404 page's own document error is ignored: it is served with a 404 status,
      // which browsers log as an error about the page itself. Every other error counts.
      const isOwn404 =
        message.type() === 'error' &&
        path === '/no-such-page/' &&
        message.location().url === pageUrl;
      if (message.type() === 'error' && !isOwn404) errors.push(message.text());
    });
    await page.goto(path);
    await page.waitForTimeout(3000); // let the background step run
    expect(errors).toEqual([]);
    expect(await context.cookies()).toEqual([]);
  });
}
