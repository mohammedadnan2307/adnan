import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { parseFeed } from '../../../../src/lib/letterboxd/feed';
import { LetterboxdError } from '../../../../src/lib/letterboxd/types';

/** The real feed, saved on 2026-12-20. Its first 10 entries are films, then come lists. */
const saved = readFileSync(
  new URL('../../../fixtures/letterboxd/feed.xml', import.meta.url),
  'utf8',
);

/** A feed holding the given <item> bodies. */
function feed(...items: string[]): string {
  const body = items.map((item) => `<item>${item}</item>`).join('');
  return `<?xml version="1.0"?><rss version="2.0" xmlns:letterboxd="https://letterboxd.com"><channel><title>Letterboxd</title>${body}</channel></rss>`;
}

interface FilmOptions {
  title?: string;
  year?: string;
  link?: string;
  poster?: string;
}

/** One film entry, shaped like Letterboxd's. */
function film(slug: string, options: FilmOptions = {}): string {
  const {
    title = 'A Film',
    year = '2001',
    link = `https://letterboxd.com/adnan2307/film/${slug}/`,
    poster = `https://a.ltrbxd.com/resized/film-poster/${slug}-0-600-0-900-crop.jpg?v=1`,
  } = options;
  return (
    `<link>${link}</link>` +
    `<letterboxd:filmTitle>${title}</letterboxd:filmTitle>` +
    `<letterboxd:filmYear>${year}</letterboxd:filmYear>` +
    `<description><![CDATA[ <p><img src="${poster}"/></p> <p>Watched.</p> ]]></description>`
  );
}

const list =
  '<link>https://letterboxd.com/adnan2307/list/drama/</link>' +
  '<description><![CDATA[ <p>A list of films</p> ]]></description>';

describe('parseFeed', () => {
  it('reads the five latest films from the saved feed', () => {
    const films = parseFeed(saved);
    expect(films.map((f) => [f.title, f.year, f.url])).toEqual([
      ['Sivaji: The Boss', '2007', 'https://letterboxd.com/film/sivaji-the-boss/'],
      ['How to Have Sex', '2023', 'https://letterboxd.com/film/how-to-have-sex/'],
      ['Scene', '2026', 'https://letterboxd.com/film/scene-2026/'],
      ['Thudarum', '2025', 'https://letterboxd.com/film/thudarum/'],
      ['The Others', '2001', 'https://letterboxd.com/film/the-others/'],
    ]);
    for (const f of films) {
      expect(new URL(f.posterUrl).protocol).toBe('https:');
      expect(new URL(f.posterUrl).hostname).toBe('a.ltrbxd.com');
    }
  });

  it("links a rewatch to the film's page, as today", () => {
    const [first] = parseFeed(
      feed(film('thudarum', { link: 'https://letterboxd.com/adnan2307/film/thudarum/1/' })),
    );
    expect(first?.url).toBe('https://letterboxd.com/film/thudarum/');
  });

  it('skips lists and other entries that are not films', () => {
    const films = parseFeed(feed(list, film('roma-2018', { title: 'Roma' })));
    expect(films.map((f) => f.title)).toEqual(['Roma']);
  });

  it('shows a film watched twice once', () => {
    const films = parseFeed(
      feed(
        film('roma-2018'),
        film('roma-2018', { link: 'https://letterboxd.com/adnan2307/film/roma-2018/1/' }),
        film('perfect-days-2023'),
      ),
    );
    expect(films.map((f) => f.url)).toEqual([
      'https://letterboxd.com/film/roma-2018/',
      'https://letterboxd.com/film/perfect-days-2023/',
    ]);
  });

  it('stops at the limit', () => {
    expect(parseFeed(feed(film('a'), film('b'), film('c')), 2)).toHaveLength(2);
  });

  it('keeps titles that look like numbers as text', () => {
    const [first] = parseFeed(feed(film('1917', { title: '1917', year: '2019' })));
    expect(first?.title).toBe('1917');
    expect(first?.year).toBe('2019');
  });

  it.each([
    ['an http poster', { poster: 'http://a.ltrbxd.com/x.jpg' }],
    ['a poster from another site', { poster: 'https://images.example/x.jpg' }],
    ['a link to another site', { link: 'https://films.example/adnan2307/film/a/' }],
    ['an http link', { link: 'http://letterboxd.com/adnan2307/film/a/' }],
    ['an empty title', { title: '' }],
  ] as const)('rejects a feed with %s', (_label, options) => {
    expect(() => parseFeed(feed(film('a', options)))).toThrow(LetterboxdError);
  });

  it('rejects a film without a poster', () => {
    const noPoster =
      '<link>https://letterboxd.com/adnan2307/film/a/</link>' +
      '<letterboxd:filmTitle>A</letterboxd:filmTitle><description><![CDATA[ <p>No poster</p> ]]></description>';
    expect(() => parseFeed(feed(noPoster))).toThrow(LetterboxdError);
  });

  it('rejects a feed with no films', () => {
    expect(() => parseFeed(feed(list))).toThrow(LetterboxdError);
  });

  it.each([['<html><body>Down for maintenance</body></html>'], ['not xml at all']])(
    'rejects text that is not a feed: %s',
    (text) => {
      expect(() => parseFeed(text)).toThrow(LetterboxdError);
    },
  );
});
