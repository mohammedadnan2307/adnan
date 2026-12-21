import type { ShownWatches } from './index';

/** What '#letterboxd-fixture' means in a real build: the fixtures aren't bundled. */
export function loadFixtureWatches(): Promise<ShownWatches> {
  return Promise.reject(new Error('Fixture data is only available with LETTERBOXD_SOURCE=fixture'));
}
