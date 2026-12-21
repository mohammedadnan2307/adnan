import { expect, test, type Page } from '@playwright/test';

import { SONG_HOST } from '../../src/data/songs';
import { SONGS, stubChat, stubSongs, turnOnDataSaver } from './helpers';

const player = (page: Page) => page.locator('[data-music-player]');
const audio = (page: Page) => page.locator('[data-music-player] audio');
const playButton = (page: Page) => page.getByRole('button', { name: 'Play or pause' });
const title = (page: Page) => page.locator('[data-song-title]');

async function isPlaying(page: Page): Promise<boolean> {
  return audio(page).evaluate((element: HTMLAudioElement) => !element.paused);
}

test.beforeEach(async ({ page }) => {
  await stubChat(page);
  await stubSongs(page);
});

test('the player starts on Oru Naalaikkul, with the three buttons', async ({ page }) => {
  await page.goto('/about/');
  await expect(page.getByRole('region', { name: 'Favorite Songs' })).toBeVisible();
  await expect(title(page)).toHaveText('Oru Naalaikkul');
  await expect(audio(page)).toHaveAttribute('preload', 'none');
  // No song URL in the markup, so no engine can fetch a song early: the script sets it.
  const html = await (await page.request.get('/about/')).text();
  expect(html).toMatch(/<audio [^>]*data-audio/);
  expect(html).not.toMatch(/<audio [^>]*src=/);
  for (const name of ['Previous song', 'Play or pause', 'Next song']) {
    const box = await page.getByRole('button', { name }).boundingBox();
    expect(box && box.width >= 44 && box.height >= 44).toBe(true);
  }
});

test('songs wait until the player is near, after a preconnect', async ({ page }) => {
  const songRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().startsWith(`${SONG_HOST}/audio/`)) songRequests.push(request.url());
  });
  await page.goto('/about/');
  await expect(page.locator(`link[rel="preconnect"][href="${SONG_HOST}"]`)).toBeAttached({
    timeout: 5000,
  });
  await page.waitForTimeout(1000);
  expect(songRequests).toEqual([]);
  await player(page).scrollIntoViewIfNeeded();
  await expect.poll(() => songRequests.length, { timeout: 5000 }).toBeGreaterThan(0);
  expect(songRequests[0]).toBe(`${SONG_HOST}/audio/v2/oru-naalaikkul.mp3`);
});

test('a tap on play plays the song, and a second tap pauses it', async ({ page }) => {
  await page.goto('/about/');
  await expect(playButton(page)).toHaveAttribute('aria-pressed', 'false');
  await playButton(page).click();
  await expect.poll(() => isPlaying(page)).toBe(true);
  await expect(player(page)).toHaveClass(/is-playing/);
  await expect(playButton(page)).toHaveAttribute('aria-pressed', 'true');
  await playButton(page).click();
  await expect.poll(() => isPlaying(page)).toBe(false);
  await expect(player(page)).not.toHaveClass(/is-playing/);
  await expect(playButton(page)).toHaveAttribute('aria-pressed', 'false');
});

test('next and previous change the song and play it', async ({ page }) => {
  await page.goto('/about/');
  await page.getByRole('button', { name: 'Next song' }).click();
  await expect(title(page)).toHaveText('Naan');
  await expect.poll(() => isPlaying(page)).toBe(true);
  await page.getByRole('button', { name: 'Previous song' }).click();
  await page.getByRole('button', { name: 'Previous song' }).click();
  await expect(title(page)).toHaveText('Libera Me');
  await expect(audio(page)).toHaveAttribute('src', `${SONG_HOST}/audio/v2/libera-me.mp3`);
});

test('the next song plays when one ends', async ({ page }) => {
  await page.goto('/about/');
  await playButton(page).click();
  await expect.poll(() => isPlaying(page)).toBe(true);
  // `paused` turns false at once; the length is known only after the metadata loads.
  await expect
    .poll(() => audio(page).evaluate((element: HTMLAudioElement) => element.duration))
    .toBeGreaterThan(0);
  await audio(page).evaluate((element: HTMLAudioElement) => {
    element.currentTime = element.duration - 0.2;
  });
  await expect(title(page)).toHaveText('Naan', { timeout: 3000 });
});

test('the slider moves through the song', async ({ page }) => {
  await page.goto('/about/');
  await playButton(page).click();
  await expect.poll(() => isPlaying(page)).toBe(true);
  await page.getByRole('slider', { name: 'Song position' }).fill('75');
  await expect
    .poll(() => audio(page).evaluate((element: HTMLAudioElement) => element.currentTime))
    .toBeGreaterThan(2.5);
});

test('a press on the slider that moves nothing does not freeze it', async ({ page }) => {
  await page.goto('/about/');
  await playButton(page).click();
  await expect.poll(() => isPlaying(page)).toBe(true);
  const slider = page.getByRole('slider', { name: 'Song position' });
  await slider.dispatchEvent('pointerdown');
  await slider.dispatchEvent('pointercancel');
  const value = () => slider.evaluate((element: HTMLInputElement) => Number(element.value));
  const before = await value();
  await expect.poll(value).toBeGreaterThan(before);
});

test('the current song is readable while paused', async ({ page }) => {
  await page.goto('/about/');
  await expect(player(page).locator('[data-now-playing]')).toHaveText(
    'Current song: Oru Naalaikkul',
  );
  await page.getByRole('button', { name: 'Next song' }).click();
  await expect(player(page).locator('[data-now-playing]')).toHaveText('Current song: Naan');
});

test("a song that can't load says so, and next still works", async ({ page }) => {
  await page.unroute(SONGS);
  await page.route(SONGS, (route) => route.abort());
  await page.goto('/about/');
  await playButton(page).click();
  // Scoped: the chat panel has a role="status" too.
  await expect(player(page).getByRole('status')).toHaveText("Couldn't load this song.");
  await expect(player(page)).not.toHaveClass(/is-playing/);
  await page.getByRole('button', { name: 'Next song' }).click();
  await expect(title(page)).toHaveText('Naan');
});

test('the lock screen shows the song', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Media Session is checked in Chromium');
  await page.goto('/about/');
  await playButton(page).click();
  await expect
    .poll(() => page.evaluate(() => navigator.mediaSession.metadata?.title))
    .toBe('Oru Naalaikkul');
});

test('with Data Saver, nothing connects to the music server until a tap', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Only Chromium reports Data Saver');
  const songRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().startsWith(`${SONG_HOST}/audio/`)) songRequests.push(request.url());
  });
  await turnOnDataSaver(page);
  await page.goto('/about/');
  await page.waitForTimeout(3000);
  await expect(page.locator(`link[rel="preconnect"][href="${SONG_HOST}"]`)).toHaveCount(0);
  expect(songRequests).toEqual([]);
  await playButton(page).click();
  await expect.poll(() => isPlaying(page)).toBe(true);
});
