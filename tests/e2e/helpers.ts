import { readFile } from 'node:fs/promises';

import type { Page } from '@playwright/test';

import { SONG_HOST } from '../../src/data/songs';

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

/** Every request for a song on the music server. */
export const SONGS = `${SONG_HOST}/audio/**`;

/**
 * Answers every song request with 4 seconds of SILENCE, honouring Range requests, which
 * Safari needs to play media. It must stay silent: the tests really play it through the
 * speakers of whoever runs them, so never swap in a tone or a real song.
 */
export async function stubSongs(page: Page): Promise<void> {
  const tone = await readFile('tests/fixtures/audio/silence.mp3');
  await page.route(SONGS, (route) => {
    const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range ?? '');
    const headers = { 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': '*' };
    if (!range) {
      return route.fulfill({ status: 200, contentType: 'audio/mpeg', headers, body: tone });
    }
    const start = Number(range[1]);
    const end = range[2] ? Math.min(Number(range[2]), tone.length - 1) : tone.length - 1;
    return route.fulfill({
      status: 206,
      contentType: 'audio/mpeg',
      headers: {
        ...headers,
        'Content-Range': `bytes ${String(start)}-${String(end)}/${String(tone.length)}`,
      },
      body: tone.subarray(start, end + 1),
    });
  });
}
