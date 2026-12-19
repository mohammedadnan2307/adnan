import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('Home shows the intro, the tagline and both project tiles', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Adnan');
  await expect(page.getByRole('heading', { level: 1, name: "Hi, I'm Adnan" })).toBeVisible();
  await expect(page.getByText('A Software developer and Engineer')).toBeVisible();
  await expect(page.getByRole('link', { name: /Try now/ })).toHaveAttribute(
    'href',
    '/polynomial-solver/',
  );
  await expect(page.getByRole('link', { name: /Encrypt data/ })).toHaveAttribute(
    'href',
    '/encrypt-decrypt/',
  );
  await expect(page.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
});

test('the heading is 72px at every width, as today', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-size', '72px');
});

test('the first tile image loads straight away and the second lazily', async ({ page }) => {
  await page.goto('/');
  const images = page.locator('.tile img');
  await expect(images.nth(0)).toHaveAttribute('loading', 'eager');
  await expect(images.nth(1)).toHaveAttribute('loading', 'lazy');
  await expect(images.nth(0)).toHaveAttribute('alt', 'Polynomial Solver preview');
});

test('each tile image is centred in its tile', async ({ page }) => {
  await page.goto('/');
  for (const tile of await page.locator('.tile').all()) {
    const tileBox = await tile.boundingBox();
    const imageBox = await tile.locator('img').boundingBox();
    expect(tileBox && imageBox).toBeTruthy();
    if (tileBox && imageBox) {
      const tileCentre = tileBox.x + tileBox.width / 2;
      const imageCentre = imageBox.x + imageBox.width / 2;
      expect(Math.abs(imageCentre - tileCentre)).toBeLessThan(2);
    }
  }
});

test('the pause button stops and restarts the tagline', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Pause animation' }).click();
  const firstLine = page.locator('.tagline-line').first();
  await expect(firstLine).toHaveCSS('animation-play-state', 'paused');
  await page.getByRole('button', { name: 'Play animation' }).click();
  await expect(firstLine).toHaveCSS('animation-play-state', 'running');
});

test('with reduced motion, only the first tagline shows and nothing moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByText('A Software developer and Engineer')).toBeVisible();
  await expect(page.getByText('Passionate about Technology and Innovation')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Pause animation' })).toBeHidden();
});

test('screen readers hear only the first tagline line', async ({ page }) => {
  await page.goto('/');
  const lines = page.locator('.tagline-line');
  await expect(lines.nth(0)).not.toHaveAttribute('aria-hidden');
  await expect(lines.nth(1)).toHaveAttribute('aria-hidden', 'true');
  await expect(lines.nth(2)).toHaveAttribute('aria-hidden', 'true');
});

test('every file Home loads from this site is found', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('baseURL must be set in playwright.config.ts');
  const origin = new URL(baseURL).origin;
  const broken: string[] = [];
  page.on('response', (response) => {
    if (new URL(response.url()).origin === origin && response.status() >= 400) {
      broken.push(`${String(response.status())} ${response.url()}`);
    }
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(broken).toEqual([]);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`Home has no accessibility violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('/');
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
}
