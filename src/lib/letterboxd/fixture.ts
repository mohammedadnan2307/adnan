import type { ImageMetadata } from 'astro';

import { parseFeed } from './feed';
import type { ShownWatches } from './index';

/** The date test builds report: the fixture feed was saved that day. */
export const FIXTURE_FETCHED_AT = '2026-12-20T00:00:00.000Z';

const fixtureFeed = import.meta.glob<string>('../../../tests/fixtures/letterboxd/feed.xml', {
  query: '?raw',
  import: 'default',
});
const fixturePosters = import.meta.glob<{ default: ImageMetadata }>(
  '../../../tests/fixtures/letterboxd/posters/*.jpg',
);

/**
 * The saved feed and posters, for test builds. index.ts reaches this file only through the
 * '#letterboxd-fixture' alias, which astro.config.ts points here when
 * LETTERBOXD_SOURCE=fixture, so a real build never bundles the fixtures.
 */
export async function loadFixtureWatches(): Promise<ShownWatches> {
  const loadFeed = fixtureFeed['../../../tests/fixtures/letterboxd/feed.xml'];
  if (!loadFeed) throw new Error('Missing tests/fixtures/letterboxd/feed.xml');
  const films = parseFeed(await loadFeed());
  const shown = await Promise.all(
    films.map(async (film, index) => {
      const file = `../../../tests/fixtures/letterboxd/posters/poster-${String(index + 1)}.jpg`;
      const loadPoster = fixturePosters[file];
      if (!loadPoster) throw new Error(`Missing fixture poster: ${file}`);
      return { ...film, poster: (await loadPoster()).default };
    }),
  );
  return { fetchedAt: FIXTURE_FETCHED_AT, films: shown };
}
