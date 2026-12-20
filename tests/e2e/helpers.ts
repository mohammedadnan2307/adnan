import type { Page } from '@playwright/test';

/** Every request to Chatbase, the chat inside the panel. */
export const CHATBASE = 'https://www.chatbase.co/**';

/** A tiny page that stands in for Chatbase's chat in tests. */
export const CHAT_STUB =
  '<!doctype html><html lang="en"><head><title>Chat stub</title></head><body><p>Chat stub</p></body></html>';

/** Answers every Chatbase request with the stub, so tests never reach the real chat. */
export async function stubChat(page: Page): Promise<void> {
  await page.route(CHATBASE, (route) =>
    route.fulfill({ contentType: 'text/html', body: CHAT_STUB }),
  );
}

/** Makes the page see Data Saver turned on, the way Chromium reports it. */
export async function turnOnDataSaver(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'connection', {
      configurable: true,
      get: () => ({ saveData: true, effectiveType: '4g' }),
    });
  });
}
