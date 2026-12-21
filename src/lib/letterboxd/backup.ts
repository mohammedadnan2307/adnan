import { type Film, LetterboxdError, RECENT_WATCHES, type RecentWatches } from './types';

/** What /data/letterboxd.json holds: the films, with posters as paths on this site. */
export interface PublishedWatches {
  readonly fetchedAt: string;
  readonly films: readonly {
    readonly title: string;
    readonly year: string;
    readonly url: string;
    readonly poster: string;
  }[];
}

const FILM_PAGE = /^https:\/\/letterboxd\.com\/film\/[a-z0-9-]+\/$/;

/** Astro's optimised images: /_astro/<name>.<format> */
const POSTER_PATH = /^\/_astro\/[\w.-]+\.(?:avif|webp|jpg|png)$/;

/**
 * Reads the last good copy, published by an earlier build at /data/letterboxd.json
 * (spec 3.3). Poster paths become addresses on `siteUrl`. Throws LetterboxdError if the
 * copy isn't shaped as published, or points anywhere it shouldn't.
 */
export function parseBackup(json: unknown, siteUrl: string): RecentWatches {
  if (!isRecord(json)) throw new LetterboxdError('The backup copy is not a JSON object');
  const { fetchedAt, films } = json;
  if (typeof fetchedAt !== 'string' || Number.isNaN(Date.parse(fetchedAt))) {
    throw new LetterboxdError('The backup copy has no valid fetchedAt date');
  }
  if (!Array.isArray(films) || films.length === 0 || films.length > RECENT_WATCHES) {
    throw new LetterboxdError(`The backup copy must hold 1 to ${String(RECENT_WATCHES)} films`);
  }
  return { fetchedAt, films: (films as unknown[]).map((film) => backupFilm(film, siteUrl)) };
}

function backupFilm(film: unknown, siteUrl: string): Film {
  if (!isRecord(film)) throw new LetterboxdError('A film in the backup copy is not an object');
  const { title, year, url, poster } = film;
  if (typeof title !== 'string' || title === '' || typeof year !== 'string') {
    throw new LetterboxdError('A film in the backup copy has no title or year');
  }
  if (typeof url !== 'string' || !FILM_PAGE.test(url)) {
    throw new LetterboxdError(`Not a Letterboxd film page: ${String(url)}`);
  }
  if (typeof poster !== 'string' || !POSTER_PATH.test(poster)) {
    throw new LetterboxdError(`Not a poster on this site: ${String(poster)}`);
  }
  return { title, year, url, posterUrl: new URL(poster, siteUrl).href };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
