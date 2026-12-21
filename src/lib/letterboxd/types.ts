/** How many films Recent Watches shows (spec 3.3). */
export const RECENT_WATCHES = 5;

/** Letterboxd's image host: the only place feed posters may come from. */
export const POSTER_HOST = 'a.ltrbxd.com';

export interface Film {
  readonly title: string;
  /** The release year, as text; empty if the feed has none. */
  readonly year: string;
  /** The film's page: https://letterboxd.com/film/<slug>/ */
  readonly url: string;
  /** The poster: on POSTER_HOST from the feed, or on this site from the backup copy. */
  readonly posterUrl: string;
}

export interface RecentWatches {
  /** When the films were read from Letterboxd (ISO 8601). */
  readonly fetchedAt: string;
  readonly films: readonly Film[];
}

/** The feed or the backup copy can't be used. */
export class LetterboxdError extends Error {
  override readonly name = 'LetterboxdError';
}
