import { expect, test } from '@playwright/test';

import { stubChat } from './helpers';

// The saved feed's five latest films (tests/fixtures/letterboxd/feed.xml).
const FILMS = [
  ['Sivaji: The Boss (2007)', 'https://letterboxd.com/film/sivaji-the-boss/'],
  ['How to Have Sex (2023)', 'https://letterboxd.com/film/how-to-have-sex/'],
  ['Scene (2026)', 'https://letterboxd.com/film/scene-2026/'],
  ['Thudarum (2025)', 'https://letterboxd.com/film/thudarum/'],
  ['The Others (2001)', 'https://letterboxd.com/film/the-others/'],
] as const;

const row = '[data-watch-row]';

test.beforeEach(async ({ page }) => {
  await stubChat(page);
});

test('Recent Watches shows the five latest films from the saved feed', async ({ page }) => {
  await page.goto('/about/');
  const tile = page.getByRole('region', { name: 'Recent Watches' });
  await expect(tile.getByRole('heading', { level: 3 })).toHaveText('Recent Watches');
  const links = tile.getByRole('link');
  await expect(links).toHaveCount(FILMS.length);
  for (const [index, [alt, href]] of FILMS.entries()) {
    await expect(links.nth(index)).toHaveAttribute('href', href);
    await expect(links.nth(index).getByRole('img')).toHaveAttribute('alt', alt);
  }
});

test('the posters come from this site, and nothing contacts Letterboxd', async ({
  page,
  baseURL,
}) => {
  if (!baseURL) throw new Error('baseURL must be set in playwright.config.ts');
  const letterboxd: string[] = [];
  page.on('request', (request) => {
    if (/letterboxd\.com|ltrbxd\.com/.test(new URL(request.url()).hostname))
      letterboxd.push(request.url());
  });
  await page.goto('/about/');
  const posters = page.locator(`${row} img`);
  await posters.first().scrollIntoViewIfNeeded();
  for (const poster of await posters.all()) {
    await expect(poster).toHaveAttribute('src', /^\/_astro\//);
    await expect(poster).toHaveAttribute('width', '200');
    await expect(poster).toHaveAttribute('height', '300');
  }
  expect(letterboxd).toEqual([]);
});

test("the film list is published for the next build's backup copy", async ({ request }) => {
  const response = await request.get('/data/letterboxd.json');
  expect(response.status()).toBe(200);
  const published = (await response.json()) as {
    fetchedAt: string;
    films: { title: string; year: string; url: string; poster: string }[];
  };
  expect(published.fetchedAt).toBe('2026-12-20T00:00:00.000Z');
  expect(published.films.map((film) => film.url)).toEqual(FILMS.map(([, href]) => href));
  for (const film of published.films) {
    expect(film.poster).toMatch(/^\/_astro\/[\w.-]+\.webp$/);
    expect((await request.get(film.poster)).status()).toBe(200);
  }
});

test.describe('on computers', () => {
  test.skip(({ isMobile }) => isMobile, 'Needs a mouse');
  test.use({ viewport: { width: 700, height: 900 } });

  test('the arrow buttons scroll the row', async ({ page }) => {
    await page.goto('/about/');
    const back = page.getByRole('button', { name: 'Scroll back' });
    const forward = page.getByRole('button', { name: 'Scroll forward' });
    await forward.scrollIntoViewIfNeeded();
    await expect(back).toBeDisabled();
    await expect(forward).toBeEnabled();
    await forward.click();
    await expect
      .poll(() => page.locator('[data-posters]').evaluate((list) => list.scrollLeft))
      .toBeGreaterThan(0);
    await expect(back).toBeEnabled();
  });
});

test('phones swipe the row, without arrow buttons', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Phones only');
  await page.goto('/about/');
  await expect(page.getByRole('button', { name: 'Scroll forward' })).toBeHidden();
  await expect(page.locator('[data-posters]')).toHaveCSS('scroll-snap-type', 'x mandatory');
});

test.describe('keyboard focus on computers', () => {
  test.skip(({ isMobile }) => isMobile, 'Needs a keyboard');
  test.use({ viewport: { width: 700, height: 900 } });

  test('focus stays on an arrow button when one turns off at the end of the row', async ({
    page,
  }) => {
    await page.goto('/about/');
    const back = page.getByRole('button', { name: 'Scroll back' });
    const forward = page.getByRole('button', { name: 'Scroll forward' });
    await forward.focus();
    await expect(forward).toBeFocused();
    for (let presses = 0; presses < 10 && (await forward.isEnabled()); presses += 1) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(150);
    }
    await expect(forward).toBeDisabled();
    await expect(back).toBeFocused();
  });
});
