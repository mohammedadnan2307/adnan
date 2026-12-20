import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

import { type LoadSources, loadRecentWatches } from '../../../../src/lib/letterboxd/load';
import { LetterboxdError } from '../../../../src/lib/letterboxd/types';

const feedXml = readFileSync(
  new URL('../../../fixtures/letterboxd/feed.xml', import.meta.url),
  'utf8',
);
const backup = {
  fetchedAt: '2026-12-19T08:00:00.000Z',
  films: [
    {
      title: 'Roma',
      year: '2018',
      url: 'https://letterboxd.com/film/roma-2018/',
      poster: '/_astro/roma.webp',
    },
  ],
};
const NOW = new Date('2026-12-20T12:00:00.000Z');

/** Sources that work, with any of them replaced; warnings are collected. */
function sources(overrides: Partial<LoadSources> = {}) {
  const warnings: string[] = [];
  const all: LoadSources = {
    readFeed: vi.fn(() => Promise.resolve(feedXml)),
    readBackup: vi.fn(() => Promise.resolve<unknown>(backup)),
    siteUrl: 'https://adnan2307.site',
    now: () => NOW,
    warn: (message) => warnings.push(message),
    ...overrides,
  };
  return { all, warnings };
}

describe('loadRecentWatches', () => {
  it('uses the feed when it works, without reading the backup copy', async () => {
    const { all, warnings } = sources();
    const watches = await loadRecentWatches(all);
    expect(watches.source).toBe('feed');
    expect(watches.fetchedAt).toBe('2026-12-20T12:00:00.000Z');
    expect(watches.films).toHaveLength(5);
    expect(all.readBackup).not.toHaveBeenCalled();
    expect(warnings).toEqual([]);
  });

  it("falls back to the backup copy when the feed can't be reached, and warns", async () => {
    const { all, warnings } = sources({
      readFeed: () =>
        Promise.reject(new Error('https://letterboxd.com/adnan2307/rss/ answered 503')),
    });
    const watches = await loadRecentWatches(all);
    expect(watches.source).toBe('backup');
    expect(watches.fetchedAt).toBe('2026-12-19T08:00:00.000Z');
    expect(watches.films.map((f) => f.posterUrl)).toEqual([
      'https://adnan2307.site/_astro/roma.webp',
    ]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('503');
    expect(warnings[0]).toContain('backup copy');
  });

  it('falls back to the backup copy when the feed fails the checks', async () => {
    const { all } = sources({
      readFeed: () =>
        Promise.resolve(feedXml.replaceAll('https://a.ltrbxd.com/', 'http://a.ltrbxd.com/')),
    });
    expect((await loadRecentWatches(all)).source).toBe('backup');
  });

  it('stops the build when the feed and the backup copy both fail', async () => {
    const { all } = sources({
      readFeed: () => Promise.reject(new Error('feed down')),
      readBackup: () => Promise.reject(new Error('backup 404')),
    });
    const loading = loadRecentWatches(all);
    await expect(loading).rejects.toThrow(LetterboxdError);
    await expect(loading).rejects.toThrow(/feed down[\s\S]*backup 404/);
  });

  it('stops the build when the backup copy is malformed', async () => {
    const { all } = sources({
      readFeed: () => Promise.reject(new Error('feed down')),
      readBackup: () => Promise.resolve<unknown>({ films: 'none' }),
    });
    await expect(loadRecentWatches(all)).rejects.toThrow(LetterboxdError);
  });
});
