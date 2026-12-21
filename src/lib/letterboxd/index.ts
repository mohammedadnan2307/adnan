import type { ImageMetadata } from 'astro';

import { SITE_URL } from '../../config/site';
import { loadFixtureWatches } from '#letterboxd-fixture';
import { loadRecentWatches } from './load';
import type { Film } from './types';

/** The owner's Letterboxd diary. */
export const FEED_URL = 'https://letterboxd.com/adnan2307/rss/';

/** Where every build publishes the films; the next build's backup copy (spec 3.3). */
export const PUBLISHED_PATH = '/data/letterboxd.json';

const FETCH_TIMEOUT_MS = 15_000;

export interface ShownFilm extends Film {
  /** What Astro's Image takes: a remote address, or a fixture poster in test builds. */
  readonly poster: ImageMetadata | string;
}

export interface ShownWatches {
  readonly fetchedAt: string;
  readonly films: readonly ShownFilm[];
}

let cached: Promise<ShownWatches> | undefined;

/**
 * Recent Watches for this build, read once and shared by the About page and
 * /data/letterboxd.json. With LETTERBOXD_SOURCE=fixture (CI and `npm run build:test`), it
 * reads the saved feed and posters and never contacts Letterboxd (spec 3.3).
 */
export function getRecentWatches(): Promise<ShownWatches> {
  cached ??= process.env.LETTERBOXD_SOURCE === 'fixture' ? loadFixtureWatches() : fromLetterboxd();
  return cached;
}

async function fromLetterboxd(): Promise<ShownWatches> {
  const watches = await loadRecentWatches({
    readFeed: () => readText(FEED_URL),
    readBackup: async () =>
      JSON.parse(await readText(new URL(PUBLISHED_PATH, SITE_URL).href)) as unknown,
    siteUrl: SITE_URL,
    now: () => new Date(),
    warn: (message) => {
      console.warn(message);
    },
  });
  return {
    fetchedAt: watches.fetchedAt,
    films: watches.films.map((film) => ({ ...film, poster: film.posterUrl })),
  };
}

async function readText(url: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${url} answered ${String(response.status)}`);
  return response.text();
}
