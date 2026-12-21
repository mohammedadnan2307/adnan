import { expect, test, type Page } from '@playwright/test';

import { CLIP_TYPES } from '../../src/lib/media/clip-source';
import { stubChat, turnOnDataSaver } from './helpers';

const avatar = (page: Page) => page.getByRole('button', { name: 'Play greeting' });
const video = (page: Page) => page.locator('[data-avatar-clip] video');

/** Skips the test in a browser build that plays neither format (no clip, so nothing to test). */
async function skipWithoutCodecs(page: Page): Promise<void> {
  const types = Object.values(CLIP_TYPES);
  const playable = await page.evaluate((list) => {
    const element = document.createElement('video');
    return list.some((type) => element.canPlayType(type) !== '');
  }, types);
  test.skip(!playable, 'This browser build plays neither clip format');
}

/** Waits until the clip is in memory. */
async function clipInMemory(page: Page): Promise<void> {
  await expect(video(page)).toHaveAttribute('src', /^blob:/, { timeout: 10_000 });
}

async function playing(page: Page): Promise<boolean> {
  return video(page).evaluate(
    (element: HTMLVideoElement) => !element.paused && element.currentTime > 0,
  );
}

test.beforeEach(async ({ page }) => {
  await stubChat(page);
});

test('the clip downloads once, in the background step', async ({ page }) => {
  const clipRequests: string[] = [];
  page.on('request', (request) => {
    if (/\/_astro\/greeting\.[\w-]+\.(?:mp4|webm)$/.test(new URL(request.url()).pathname)) {
      clipRequests.push(request.url());
    }
  });
  await page.goto('/about/');
  await skipWithoutCodecs(page);
  await clipInMemory(page);
  await page.waitForTimeout(500);
  expect(clipRequests).toHaveLength(1);
});

test.describe('with a mouse', () => {
  test.skip(({ isMobile }) => isMobile, 'Needs a mouse');

  test('hovering plays the clip, and leaving shows the photo again', async ({ page }) => {
    await page.goto('/about/');
    await skipWithoutCodecs(page);
    await clipInMemory(page);
    await avatar(page).hover();
    await expect(avatar(page)).toHaveClass(/is-playing/);
    await expect.poll(() => playing(page)).toBe(true);
    await page.mouse.move(0, 0);
    await expect(avatar(page)).not.toHaveClass(/is-playing/);
  });

  test('with reduced motion, hovering does nothing but a click still plays', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/about/');
    await skipWithoutCodecs(page);
    await clipInMemory(page);
    await avatar(page).hover();
    await page.waitForTimeout(500);
    await expect(avatar(page)).not.toHaveClass(/is-playing/);
    await avatar(page).click();
    await expect(avatar(page)).toHaveClass(/is-playing/);
  });
});

test('a tap plays the clip on phones', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Phones only');
  await page.goto('/about/');
  await skipWithoutCodecs(page);
  await clipInMemory(page);
  await avatar(page).tap();
  await expect(avatar(page)).toHaveClass(/is-playing/);
  await expect.poll(() => playing(page)).toBe(true);
});

for (const key of ['Enter', 'Space'] as const) {
  test(`${key} plays the clip`, async ({ page }) => {
    await page.goto('/about/');
    await skipWithoutCodecs(page);
    await clipInMemory(page);
    await avatar(page).focus();
    await page.keyboard.press(key);
    await expect(avatar(page)).toHaveClass(/is-playing/);
  });
}

test('the photo comes back when the clip ends', async ({ page }) => {
  await page.goto('/about/');
  await skipWithoutCodecs(page);
  await clipInMemory(page);
  await avatar(page).focus();
  await page.keyboard.press('Enter');
  await expect(avatar(page)).toHaveClass(/is-playing/);
  await video(page).evaluate((element: HTMLVideoElement) => {
    element.currentTime = element.duration - 0.1;
  });
  await expect(avatar(page)).not.toHaveClass(/is-playing/, { timeout: 3000 });
});

test('a click shows the first frame within 150 ms once the clip is in memory', async ({
  page,
}, testInfo) => {
  await page.goto('/about/');
  await skipWithoutCodecs(page);
  await clipInMemory(page);
  // Give the engine a moment to decode ahead, as it would while the visitor reaches for the photo.
  await page.waitForTimeout(500);
  // The best of three, so one slow moment on a busy machine doesn't fail the test.
  const delays: number[] = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    delays.push(
      await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            const button = document.querySelector<HTMLButtonElement>('[data-avatar-clip]');
            const element = button?.querySelector('video');
            if (!button || !element) throw new Error('No avatar clip on the page');
            const start = performance.now();
            const done = (): void => {
              resolve(performance.now() - start);
            };
            // The first presented frame, where supported; else the playing event.
            if (typeof element.requestVideoFrameCallback === 'function')
              element.requestVideoFrameCallback(done);
            else element.addEventListener('playing', done, { once: true });
            button.click();
          }),
      ),
    );
    // Back to the photo, with the clip rewound, ready for the next try.
    await video(page).evaluate(
      (element: HTMLVideoElement) =>
        new Promise<void>((resolve) => {
          element.pause();
          element.closest('[data-avatar-clip]')?.classList.remove('is-playing');
          element.addEventListener(
            'seeked',
            () => {
              resolve();
            },
            { once: true },
          );
          element.currentTime = 0;
        }),
    );
    await page.waitForTimeout(200);
  }
  testInfo.annotations.push({
    type: 'delay-ms',
    description: delays.map((d) => d.toFixed(1)).join(', '),
  });
  expect(
    Math.min(...delays),
    `first-frame delays in ms: ${delays.map((d) => d.toFixed(1)).join(', ')}`,
  ).toBeLessThan(150);
});

test.describe('with a resting mouse', () => {
  test.skip(({ isMobile }) => isMobile, 'Needs a mouse');

  test('a cursor near the bottom edge does not restart the clip', async ({ page }) => {
    await page.goto('/about/');
    await skipWithoutCodecs(page);
    await clipInMemory(page);
    await avatar(page).scrollIntoViewIfNeeded();
    const box = await avatar(page).boundingBox();
    if (!box) throw new Error('No avatar box');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height - 5);
    await expect(avatar(page)).toHaveClass(/is-playing/);
    await page.waitForTimeout(1000);
    await expect(avatar(page)).toHaveClass(/is-playing/);
    expect(
      await video(page).evaluate((element: HTMLVideoElement) => element.currentTime),
    ).toBeGreaterThan(0.4);
  });
});

test.describe('playing again', () => {
  const time = (page: Page) =>
    video(page).evaluate((element: HTMLVideoElement) => element.currentTime);

  test('after stopping, the clip plays again from the start', async ({ page, isMobile }) => {
    await page.goto('/about/');
    await skipWithoutCodecs(page);
    await clipInMemory(page);
    if (isMobile) {
      await avatar(page).focus();
      await page.keyboard.press('Enter');
      await expect(avatar(page)).toHaveClass(/is-playing/);
      await expect.poll(() => time(page)).toBeGreaterThan(0.3);
      await video(page).evaluate((element: HTMLVideoElement) => {
        element.pause();
      });
      await avatar(page).evaluate((element) => {
        element.classList.remove('is-playing');
      });
      await page.keyboard.press('Enter');
    } else {
      await avatar(page).hover();
      await expect.poll(() => time(page)).toBeGreaterThan(0.3);
      await page.mouse.move(0, 0);
      await expect(avatar(page)).not.toHaveClass(/is-playing/);
      await avatar(page).hover();
    }
    await expect(avatar(page)).toHaveClass(/is-playing/);
    await expect.poll(() => time(page)).toBeGreaterThan(0.5);
  });

  test('after playing to the end, the clip plays again', async ({ page }) => {
    await page.goto('/about/');
    await skipWithoutCodecs(page);
    await clipInMemory(page);
    await avatar(page).focus();
    await page.keyboard.press('Enter');
    await expect(avatar(page)).toHaveClass(/is-playing/);
    await video(page).evaluate((element: HTMLVideoElement) => {
      element.currentTime = element.duration - 0.1;
    });
    await expect(avatar(page)).not.toHaveClass(/is-playing/, { timeout: 3000 });
    await page.keyboard.press('Enter');
    await expect(avatar(page)).toHaveClass(/is-playing/);
    await expect.poll(() => time(page)).toBeGreaterThan(0.5);
  });
});

test.describe('restarting while it plays', () => {
  const time = (page: Page) =>
    video(page).evaluate((element: HTMLVideoElement) => element.currentTime);

  /**
   * Runs `act` while the clip plays, then expects real playback from the start: within 2 s
   * of the last press, currentTime passes 0.5 s, yet stays behind the time since `act`
   * began (it would be ahead had the clip not gone back to the start).
   */
  async function expectRestart(page: Page, act: () => Promise<void>): Promise<void> {
    await page.waitForTimeout(600);
    expect(await time(page)).toBeGreaterThan(0.3);
    const actedAt = await page.evaluate(() => performance.now());
    await act();
    await expect.poll(() => time(page), { timeout: 2000 }).toBeGreaterThan(0.5);
    const { current, elapsed } = await video(page).evaluate(
      (element: HTMLVideoElement, since) => ({
        current: element.currentTime,
        elapsed: (performance.now() - since) / 1000,
      }),
      actedAt,
    );
    expect(
      current,
      `currentTime ${String(current)} s, ${String(elapsed)} s after acting`,
    ).toBeLessThan(elapsed + 0.15);
    await expect(avatar(page)).toHaveClass(/is-playing/);
  }

  test.describe('with a mouse', () => {
    test.skip(({ isMobile }) => isMobile, 'Needs a mouse');

    test('a click during hover plays from the start', async ({ page }) => {
      await page.goto('/about/');
      await skipWithoutCodecs(page);
      await clipInMemory(page);
      await avatar(page).hover();
      await expect(avatar(page)).toHaveClass(/is-playing/);
      await expectRestart(page, () => avatar(page).click());
    });

    test('rapid clicks during hover still end in playback from the start', async ({ page }) => {
      await page.goto('/about/');
      await skipWithoutCodecs(page);
      await clipInMemory(page);
      await avatar(page).hover();
      await expect(avatar(page)).toHaveClass(/is-playing/);
      await expectRestart(page, async () => {
        for (let click = 0; click < 3; click++) {
          if (click > 0) await page.waitForTimeout(100);
          await avatar(page).click();
        }
      });
    });

    test('leaving before the seek back finishes leaves the photo', async ({ page }) => {
      await page.goto('/about/');
      await skipWithoutCodecs(page);
      await clipInMemory(page);
      await avatar(page).hover();
      await expect.poll(() => time(page)).toBeGreaterThan(0.3);
      // The click starts the seek back to 0; the mouse leaves before that seek finishes.
      await avatar(page).evaluate((button: HTMLButtonElement) => {
        button.click();
        button.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
      });
      await page.waitForTimeout(1000);
      await expect(avatar(page)).not.toHaveClass(/is-playing/);
      expect(await video(page).evaluate((element: HTMLVideoElement) => element.paused)).toBe(true);
    });
  });

  test('Enter pressed twice while playing plays from the start', async ({ page }) => {
    await page.goto('/about/');
    await skipWithoutCodecs(page);
    await clipInMemory(page);
    await avatar(page).focus();
    await page.keyboard.press('Enter');
    await expect(avatar(page)).toHaveClass(/is-playing/);
    await expectRestart(page, async () => {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(100);
      await page.keyboard.press('Enter');
    });
  });
});

test('with Data Saver, the clip waits for the visitor', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium reports Data Saver');
  await turnOnDataSaver(page);
  await page.goto('/about/');
  await skipWithoutCodecs(page);
  await page.waitForTimeout(3000);
  await expect(video(page)).not.toHaveAttribute('src', /^blob:/);
  await avatar(page).focus();
  await clipInMemory(page);
});

test("if the clip can't load, the photo stays", async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/\/_astro\/greeting\.[\w-]+\.(?:mp4|webm)$/, (route) => route.abort());
  await page.goto('/about/');
  await page.waitForTimeout(3000);
  await avatar(page).click();
  await page.waitForTimeout(500);
  await expect(avatar(page)).not.toHaveClass(/is-playing/);
  await expect(page.getByAltText('Photo of Adnan')).toBeVisible();
  expect(errors).toEqual([]);
});
