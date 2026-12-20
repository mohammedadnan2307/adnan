import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// A URL that doesn't exist, so the rebuilt 404 page (and its shell) is served.
const MISSING = '/no-such-page/';
const DARK_BG = 'rgb(22, 21, 19)'; // --color-bg in the dark theme (#161513)

test('unknown URLs get a real 404 page with a way home', async ({ page }) => {
  const response = await page.goto(MISSING);
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle('Page not found | Adnan');
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to the home page' })).toHaveAttribute(
    'href',
    '/',
  );
});

test('the theme follows the device setting by default', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(MISSING);
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_BG);
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
});

test('the theme toggle switches the theme and remembers it without a flash', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(MISSING);
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_BG);
});

test('the skip link moves focus to the main content', async ({ page, isMobile, browserName }) => {
  test.skip(isMobile, 'keyboard check, desktop only');
  test.skip(browserName === 'webkit', 'Safari moves focus to links with Option+Tab, not Tab');
  await page.goto(MISSING);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

for (const scheme of ['light', 'dark'] as const) {
  test(`the 404 page has no accessibility violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(MISSING);
    // The chat's iframe is Chatbase's page: ours to embed, not to change.
    const results = await new AxeBuilder({ page }).exclude('[data-chat-panel] iframe').analyze();
    expect(results.violations).toEqual([]);
  });
}

test('scrolling to an element leaves room for the sticky header', async ({ page }) => {
  await page.goto('/');
  const headerHeight = (await page.locator('.site-header').boundingBox())?.height ?? 0;
  const scrollPadding = await page.evaluate(() =>
    Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart),
  );
  expect(headerHeight).toBeGreaterThan(0);
  expect(scrollPadding).toBeGreaterThanOrEqual(headerHeight);
});

test('a small control focused while partly under the sticky header scrolls fully into view', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', 'Safari does not move focus to links with Tab by default');
  await page.goto(MISSING);
  // Room to scroll: the 404 page is shorter than the window.
  await page.evaluate(() => {
    document.body.style.paddingBottom = '2000px';
  });
  const header = page.locator('.site-header');
  const link = page.getByRole('link', { name: 'Back to the home page' });
  const headerHeight = (await header.boundingBox())?.height ?? 0;
  const linkHeight = (await link.boundingBox())?.height ?? 0;
  const linkTop = await link.evaluate(
    (element) => element.getBoundingClientRect().top + window.scrollY,
  );
  // Scroll so the top half of the link sits under the sticky header.
  await page.evaluate(
    (top) => {
      window.scrollTo({ top, behavior: 'instant' });
    },
    linkTop - headerHeight + linkHeight / 2,
  );
  // The theme toggle is the last control in the header, so Tab moves to the link.
  await page.getByRole('button', { name: /Switch to (light|dark) theme/ }).focus();
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await expect
    .poll(async () => (await link.boundingBox())?.y ?? -1)
    .toBeGreaterThanOrEqual(headerHeight);
});

test('switching the theme twice quickly logs no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/no-such-page/');
  await page.getByRole('button', { name: /Switch to (light|dark) theme/ }).dblclick();
  await page.waitForFunction(() => !document.documentElement.classList.contains('theme-switching'));
  expect(errors).toEqual([]);
});
