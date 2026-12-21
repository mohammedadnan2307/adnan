import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { stubChat } from './helpers';

const TILES = [
  ['Code', 'https://github.com/mohammedadnan2307', 'Code projects'],
  ['Chess', 'https://lichess.org/@/Adnan-Y', 'Chess on Lichess'],
  ['Dance', 'https://www.instagram.com/p/CJY8qtCHzKO/', 'Dance performance'],
] as const;

test.beforeEach(async ({ page }) => {
  await stubChat(page);
});

test('About shows the photo, the intro and the interest tiles', async ({ page }) => {
  const response = await page.goto('/about/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('About | Adnan');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About Adnan');
  await expect(page.getByText(/So glad you stumbled upon my little corner/)).toBeVisible();
  await expect(page.getByText(/watching evocative cinema and exploring the world/)).toBeVisible();
  // getByAltText, not getByRole: from Task 4 the photo sits inside a button, whose content
  // has no roles of its own.
  await expect(page.getByAltText('Photo of Adnan')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Interests' })).toBeVisible();
  for (const [title, href, alt] of TILES) {
    const tile = page.getByRole('link', { name: new RegExp(`^${title}`) });
    await expect(tile).toHaveAttribute('href', href);
    await expect(tile.getByRole('heading', { level: 3 })).toHaveText(title);
    await expect(tile.getByRole('img')).toHaveAttribute('alt', alt);
  }
  await expect(page.locator('a[href="/about/"][aria-current="page"]').first()).toBeAttached();
});

test('the photo is the first-screen image and loads straight away', async ({ page }) => {
  await page.goto('/about/');
  const photo = page.locator('.avatar img');
  await expect(photo).toHaveAttribute('loading', 'eager');
  await expect(photo).toHaveAttribute('fetchpriority', 'high');
  await expect(photo).toBeInViewport();
});

test('the tile images load lazily, and Chess is round', async ({ page }) => {
  await page.goto('/about/');
  const images = page.locator('.interests .tile-holder img');
  for (const image of await images.all()) await expect(image).toHaveAttribute('loading', 'lazy');
  await expect(page.getByRole('img', { name: 'Chess on Lichess' })).toHaveCSS(
    'border-radius',
    '50%',
  );
});

test('every file About loads from this site is found', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('baseURL must be set in playwright.config.ts');
  const origin = new URL(baseURL).origin;
  const broken: string[] = [];
  page.on('response', (response) => {
    if (new URL(response.url()).origin === origin && response.status() >= 400) {
      broken.push(`${String(response.status())} ${response.url()}`);
    }
  });
  await page.goto('/about/', { waitUntil: 'networkidle' });
  expect(broken).toEqual([]);
});

test("today's About files are gone", async ({ request }) => {
  expect((await request.get('/about/style.css')).status()).toBe(404);
  expect((await request.get('/about/src/music.js')).status()).toBe(404);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`About has no accessibility violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('/about/');
    // The chat's iframe is Chatbase's page: ours to embed, not to change.
    const results = await new AxeBuilder({ page }).exclude('[data-chat-panel] iframe').analyze();
    expect(results.violations).toEqual([]);
  });
}
