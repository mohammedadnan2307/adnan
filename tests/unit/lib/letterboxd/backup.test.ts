import { describe, expect, it } from 'vitest';

import { parseBackup } from '../../../../src/lib/letterboxd/backup';
import { LetterboxdError } from '../../../../src/lib/letterboxd/types';

const SITE = 'https://adnan2307.site';
const roma = {
  title: 'Roma',
  year: '2018',
  url: 'https://letterboxd.com/film/roma-2018/',
  poster: '/_astro/359859-roma-2018-0-600-0-900-crop_Z1x2Ab.webp',
};
const good = { fetchedAt: '2026-12-20T10:00:00.000Z', films: [roma] };

describe('parseBackup', () => {
  it('reads the published copy, with posters on this site', () => {
    expect(parseBackup(good, SITE)).toEqual({
      fetchedAt: '2026-12-20T10:00:00.000Z',
      films: [
        {
          title: 'Roma',
          year: '2018',
          url: 'https://letterboxd.com/film/roma-2018/',
          posterUrl: 'https://adnan2307.site/_astro/359859-roma-2018-0-600-0-900-crop_Z1x2Ab.webp',
        },
      ],
    });
  });

  it.each([
    ['not an object', 'Not Found'],
    ['no films', { ...good, films: [] }],
    ['too many films', { ...good, films: [roma, roma, roma, roma, roma, roma] }],
    ['a date that is not a date', { ...good, fetchedAt: 'yesterday' }],
    [
      'a poster on another site',
      { ...good, films: [{ ...roma, poster: 'https://images.example/x.webp' }] },
    ],
    ['a poster outside /_astro/', { ...good, films: [{ ...roma, poster: '/images/x.webp' }] }],
    [
      'a link to another site',
      { ...good, films: [{ ...roma, url: 'https://films.example/film/x/' }] },
    ],
    ['a film without a title', { ...good, films: [{ ...roma, title: 42 }] }],
  ])('rejects a copy with %s', (_label, json) => {
    expect(() => parseBackup(json, SITE)).toThrow(LetterboxdError);
  });
});
