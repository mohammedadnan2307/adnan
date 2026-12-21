import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';

import type { PublishedWatches } from '../../lib/letterboxd/backup';
import { getRecentWatches } from '../../lib/letterboxd/index';

/**
 * /data/letterboxd.json: this build's films, with their posters' paths on this site.
 * The next build reads it from the live site if Letterboxd is down (spec 3.3).
 */
export const GET: APIRoute = async () => {
  const watches = await getRecentWatches();
  const published: PublishedWatches = {
    fetchedAt: watches.fetchedAt,
    films: await Promise.all(
      watches.films.map(async ({ title, year, url, poster }) => ({
        title,
        year,
        url,
        // The same 400 × 600 WebP the page's 2x poster uses.
        poster: (await getImage({ src: poster, width: 400, height: 600, format: 'webp' })).src,
      })),
    ),
  };
  return new Response(JSON.stringify(published, null, 2), {
    headers: { 'Content-Type': 'application/json' },
  });
};
