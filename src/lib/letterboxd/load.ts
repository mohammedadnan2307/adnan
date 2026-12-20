import { parseBackup } from './backup';
import { parseFeed } from './feed';
import { LetterboxdError, type RecentWatches } from './types';

/** Where the films come from. The build passes the network; unit tests pass fakes. */
export interface LoadSources {
  /** The RSS feed's text. */
  readonly readFeed: () => Promise<string>;
  /** The live site's /data/letterboxd.json, parsed. */
  readonly readBackup: () => Promise<unknown>;
  /** The site the backup copy's poster paths belong to. */
  readonly siteUrl: string;
  readonly now: () => Date;
  readonly warn: (message: string) => void;
}

export interface LoadedWatches extends RecentWatches {
  readonly source: 'feed' | 'backup';
}

/**
 * Recent Watches for this build (spec 3.3): the feed, else the last good copy with a
 * warning, else a LetterboxdError that stops the build, so the live site stays as it is.
 */
export async function loadRecentWatches(sources: LoadSources): Promise<LoadedWatches> {
  let feedProblem: string;
  try {
    const films = parseFeed(await sources.readFeed());
    return { source: 'feed', fetchedAt: sources.now().toISOString(), films };
  } catch (error) {
    feedProblem = describe(error);
  }

  let backup: RecentWatches;
  try {
    backup = parseBackup(await sources.readBackup(), sources.siteUrl);
  } catch (error) {
    throw new LetterboxdError(
      `Recent Watches: the Letterboxd feed failed (${feedProblem}), and so did the backup ` +
        `copy (${describe(error)}). The build stops, so the live site stays as it is.`,
    );
  }
  sources.warn(
    `Recent Watches: the Letterboxd feed failed (${feedProblem}). Using the backup copy ` +
      `from ${backup.fetchedAt}.`,
  );
  return { source: 'backup', ...backup };
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
