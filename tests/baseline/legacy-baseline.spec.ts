import { test } from '@playwright/test';

const PAGES = [
  { name: 'home', path: '/' },
  { name: 'about', path: '/about/' },
  { name: 'polynomial-solver', path: '/polynomial-solver/' },
  { name: 'encrypt-decrypt', path: '/encrypt-decrypt/' },
] as const;

// The three sizes from spec Section 8.
const SIZES = [
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'tablet', viewport: { width: 820, height: 1180 }, isMobile: false, hasTouch: true },
  { name: 'desktop', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
] as const;

for (const size of SIZES) {
  test.describe(size.name, () => {
    test.use({
      viewport: size.viewport,
      isMobile: size.isMobile,
      hasTouch: size.hasTouch,
      deviceScaleFactor: 1,
    });

    for (const { name, path } of PAGES) {
      test(`${name} (${size.name})`, async ({ page }) => {
        await page.goto(path, { waitUntil: 'networkidle' });
        if (name === 'about') {
          // Recent Watches arrives from Letterboxd after the page loads.
          await page
            .locator('.carousel-item')
            .first()
            .waitFor({ timeout: 15_000 })
            .catch(() => undefined);
        }
        await page.evaluate(async () => {
          await document.fonts.ready;
        });
        await page.screenshot({
          path: `tests/baseline/legacy/${name}-${size.name}.jpg`,
          type: 'jpeg',
          quality: 80,
          fullPage: true,
          animations: 'disabled',
          caret: 'hide',
        });
      });
    }
  });
}
