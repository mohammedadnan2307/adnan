import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { CHAT_STUB, CHATBASE, stubChat, turnOnDataSaver } from './helpers';

const chatButton = (page: Page) => page.getByRole('button', { name: 'Chat with Ady', exact: true });
const chatPanel = (page: Page) => page.getByRole('dialog', { name: 'Ady', exact: true });
const chatFrame = (page: Page) => page.locator('[data-chat-panel] iframe');

test('the chat button is part of the page, in the bottom right corner', async ({ page }) => {
  await stubChat(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const button = chatButton(page);
  await expect(button).toBeVisible();
  const box = await button.boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport).toBeTruthy();
  if (box && viewport) {
    expect(viewport.width - (box.x + box.width)).toBeLessThanOrEqual(24);
    expect(viewport.height - (box.y + box.height)).toBeLessThanOrEqual(24);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

test('the chat loads in the background, after the page has loaded', async ({ page }) => {
  await stubChat(page);
  const early: string[] = [];
  let loaded = false;
  page.on('load', () => {
    loaded = true;
  });
  page.on('request', (request) => {
    if (!loaded && request.url().includes('chatbase.co')) early.push(request.url());
  });
  await page.goto('/');
  await expect(chatFrame(page)).toHaveAttribute('src', /chatbase\.co\/chatbot-iframe\//, {
    timeout: 5000,
  });
  expect(early).toEqual([]);
});

test('a tap opens the panel at once, with a spinner until the chat has loaded', async ({
  page,
}) => {
  let answer: () => void = () => undefined;
  const answered = new Promise<void>((resolve) => {
    answer = resolve;
  });
  await page.route(CHATBASE, async (route) => {
    await answered;
    await route.fulfill({ contentType: 'text/html', body: CHAT_STUB });
  });
  await page.goto('/');
  await chatButton(page).click();
  const panel = chatPanel(page);
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('status')).toHaveText('Loading the chat…');
  answer();
  await expect(panel.locator('iframe')).toBeVisible();
  await expect(panel.getByRole('status')).toBeHidden();
  await expect(panel.getByRole('link', { name: 'Or email me' })).toBeVisible();
});

test('if the chat never loads, the panel says so after 10 seconds, next to the email link', async ({
  page,
}) => {
  await page.clock.install();
  await page.route(CHATBASE, () => undefined); // never answers
  await page.goto('/');
  await chatButton(page).click();
  const panel = chatPanel(page);
  await expect(panel.getByRole('status')).toHaveText('Loading the chat…');
  await page.clock.runFor(10_000);
  await expect(panel.getByRole('status')).toHaveText("Chat couldn't load.");
  await expect(panel.getByRole('link', { name: 'Or email me' })).toHaveAttribute(
    'href',
    'mailto:mohammedadnan2307@gmail.com',
  );
});

test('opening moves focus into the panel; Escape closes it and returns focus to the button', async ({
  page,
}) => {
  await stubChat(page);
  await page.goto('/');
  await chatButton(page).click();
  const panel = chatPanel(page);
  await expect(panel.getByRole('button', { name: 'Close chat' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(chatButton(page)).toBeFocused();
});

test('the close button closes the panel', async ({ page }) => {
  await stubChat(page);
  await page.goto('/');
  await chatButton(page).click();
  await chatPanel(page).getByRole('button', { name: 'Close chat' }).click();
  await expect(chatPanel(page)).toBeHidden();
});

test('on a computer, a click outside closes the panel', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the panel fills the screen on phones');
  await stubChat(page);
  await page.goto('/');
  await chatButton(page).click();
  await expect(chatPanel(page)).toBeVisible();
  const url = page.url();
  await page.mouse.click(20, 400);
  await expect(chatPanel(page)).toBeHidden();
  expect(page.url()).toBe(url);
});

test('on a phone, the panel fills the screen', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await stubChat(page);
  await page.goto('/');
  await chatButton(page).click();
  const box = await chatPanel(page).boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport).toBeTruthy();
  if (box && viewport) {
    expect(box.width).toBeGreaterThanOrEqual(viewport.width - 1);
    expect(box.height).toBeGreaterThanOrEqual(viewport.height - 1);
  }
});

test('on a phone, the page behind the open panel is inert, and comes back when it closes', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'phones only');
  await stubChat(page);
  await page.goto('/');
  await chatButton(page).click();
  await expect(chatPanel(page)).toBeVisible();
  // Everything in <body> except the chat's <aside> is inert while the panel is open.
  const inertWhileOpen = await page.evaluate(() =>
    Array.from(document.body.children)
      .filter((element) => !element.querySelector('[data-chat-panel]'))
      .map((element) => element.hasAttribute('inert')),
  );
  expect(inertWhileOpen.length).toBeGreaterThan(0);
  expect(inertWhileOpen.every(Boolean)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(chatPanel(page)).toBeHidden();
  expect(await page.locator('body > [inert]').count()).toBe(0);
});

test('with Data Saver on, the chat loads only when the visitor reaches for the button', async ({
  page,
  isMobile,
}) => {
  await turnOnDataSaver(page);
  await stubChat(page);
  await page.goto('/');
  await page.waitForTimeout(3000); // longer than the background step's 2-second limit
  await expect(chatFrame(page)).toHaveCount(0);
  if (isMobile) await chatButton(page).tap();
  else await chatButton(page).hover();
  await expect(chatFrame(page)).toHaveCount(1);
});

test('the panel opens within 50 ms of a click (spec 5.3)', async ({ page }) => {
  await stubChat(page);
  await page.goto('/');
  const elapsed = await page.evaluate(() => {
    const button = document.querySelector<HTMLButtonElement>('[data-chat-button]');
    const panel = document.querySelector('[data-chat-panel]');
    if (!button || !panel) throw new Error('the chat markup is missing');
    const start = performance.now();
    button.click();
    if (!panel.matches(':popover-open')) throw new Error('the panel did not open');
    return performance.now() - start;
  });
  expect(elapsed).toBeLessThan(50);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`the open panel has no accessibility violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await stubChat(page);
    await page.goto('/');
    await chatButton(page).click();
    await expect(chatPanel(page)).toBeVisible();
    // The iframe is Chatbase's page (here, the stub): ours to embed, not to change.
    const results = await new AxeBuilder({ page })
      .include('#chat-panel')
      .exclude('#chat-panel iframe')
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
