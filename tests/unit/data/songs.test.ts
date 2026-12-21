import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { DEFAULT_SONG_INDEX, SONG_HOST, songUrl, songs } from '../../../src/data/songs';

describe('songs', () => {
  it("keeps today's four songs in today's order", () => {
    expect(songs.map((song) => song.title)).toEqual([
      'Dancing Barefoot',
      'Libera Me',
      'Oru Naalaikkul',
      'Naan',
    ]);
  });

  it('starts on Oru Naalaikkul', () => {
    expect(songs[DEFAULT_SONG_INDEX]?.title).toBe('Oru Naalaikkul');
  });

  it('plays the cleaned files from the music server, each once', () => {
    const urls = songs.map(songUrl);
    for (const url of urls) expect(url.startsWith(`${SONG_HOST}/audio/v2/`)).toBe(true);
    expect(new Set(urls).size).toBe(songs.length);
  });

  it('has a cover in src/assets/songs/ for every song', () => {
    for (const song of songs) {
      expect(
        existsSync(new URL(`../../../src/assets/songs/${song.coverFile}`, import.meta.url)),
      ).toBe(true);
    }
  });
});
