import { test } from '@playwright/test';

const PAGES = [
  { name: 'home', path: '/' },
  { name: 'about', path: '/about/' },
  { name: 'not-found', path: '/no-such-page/' },
] as const;

// The three sizes from spec Section 8, matching tests/baseline/legacy/.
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

    for (const scheme of ['light', 'dark'] as const) {
      for (const { name, path } of PAGES) {
        test(`${name} (${size.name}, ${scheme})`, async ({ page }) => {
          // Reduced motion: tiles are captured in place instead of mid slide-in.
          await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
          await page.goto(path, { waitUntil: 'networkidle' });
          await page.evaluate(async () => {
            await document.fonts.ready;
          });
          // Lazy images far below the first screen can still be loading when the full-page shot is taken.
          await page.evaluate(async () => {
            const images = [...document.images];
            for (const image of images) image.loading = 'eager';
            await Promise.all(
              images.map(
                (image) =>
                  new Promise<void>((resolve) => {
                    if (image.complete) resolve();
                    image.addEventListener(
                      'load',
                      () => {
                        resolve();
                      },
                      { once: true },
                    );
                    image.addEventListener(
                      'error',
                      () => {
                        resolve();
                      },
                      { once: true },
                    );
                  }),
              ),
            );
          });
          await page.screenshot({
            path: `tests/baseline/rebuilt/${name}-${size.name}-${scheme}.jpg`,
            type: 'jpeg',
            quality: 80,
            fullPage: true,
            animations: 'disabled',
            caret: 'hide',
          });
        });
      }
    }
  });
}
