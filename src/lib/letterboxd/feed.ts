import { XMLParser } from 'fast-xml-parser';

import { type Film, LetterboxdError, POSTER_HOST, RECENT_WATCHES } from './types';

/** A diary entry's link. A rewatch adds a number: /adnan2307/film/thudarum/1/ */
const DIARY_LINK = /^https:\/\/letterboxd\.com\/[A-Za-z0-9_]+\/film\/([a-z0-9-]+)\/(?:\d+\/)?$/;

/** The poster inside an entry's description, which is HTML. */
const IMG_SRC = /<img\s[^>]*src="([^"]+)"/;

interface FeedItem {
  readonly link?: unknown;
  readonly description?: unknown;
  readonly 'letterboxd:filmTitle'?: unknown;
  readonly 'letterboxd:filmYear'?: unknown;
}

/**
 * The latest films in a Letterboxd RSS feed (spec 3.3). Lists are skipped, a rewatch links
 * to the film's page as today, and a film watched twice shows once. Throws LetterboxdError
 * if the feed is unreadable, has no films, or has a link or poster from anywhere else.
 */
export function parseFeed(xml: string, limit: number = RECENT_WATCHES): Film[] {
  const parser = new XMLParser({
    ignoreAttributes: true,
    // Keep every value as text: a film called "1917" stays a string.
    parseTagValue: false,
    isArray: (name) => name === 'item',
  });
  let parsed: unknown;
  try {
    parsed = parser.parse(xml);
  } catch (error) {
    throw new LetterboxdError(`The feed is not readable XML: ${String(error)}`);
  }
  const items = (parsed as { rss?: { channel?: { item?: unknown } } } | undefined)?.rss?.channel
    ?.item;
  if (!Array.isArray(items)) throw new LetterboxdError('The feed has no entries');

  const films: Film[] = [];
  const seen = new Set<string>();
  for (const item of items as FeedItem[]) {
    if (films.length === limit) break;
    const title = item['letterboxd:filmTitle'];
    if (title === undefined) continue; // a list, not a film
    if (typeof title !== 'string' || title === '') {
      throw new LetterboxdError('A film in the feed has no title');
    }
    const url = filmPage(item.link);
    if (seen.has(url)) continue;
    seen.add(url);
    const year = item['letterboxd:filmYear'];
    films.push({
      title,
      year: typeof year === 'string' ? year : '',
      url,
      posterUrl: poster(item.description),
    });
  }
  if (films.length === 0) throw new LetterboxdError('The feed has no films');
  return films;
}

/** https://letterboxd.com/adnan2307/film/thudarum/1/ → https://letterboxd.com/film/thudarum/ */
function filmPage(link: unknown): string {
  const slug = typeof link === 'string' ? DIARY_LINK.exec(link)?.[1] : undefined;
  if (slug === undefined) throw new LetterboxdError(`Not a Letterboxd film link: ${String(link)}`);
  return `https://letterboxd.com/film/${slug}/`;
}

function poster(description: unknown): string {
  const src = typeof description === 'string' ? IMG_SRC.exec(description)?.[1] : undefined;
  if (src === undefined) throw new LetterboxdError('A film in the feed has no poster');
  let url: URL;
  try {
    url = new URL(src.replaceAll('&amp;', '&'));
  } catch {
    throw new LetterboxdError(`A poster address is not valid: ${src}`);
  }
  if (url.protocol !== 'https:' || url.hostname !== POSTER_HOST) {
    throw new LetterboxdError(`A poster is not from https://${POSTER_HOST}: ${src}`);
  }
  return url.href;
}
