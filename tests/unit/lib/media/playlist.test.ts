import { describe, expect, it } from 'vitest';

import { nextIndex, previousIndex, progressPercent } from '../../../../src/lib/media/playlist';

describe('the playlist', () => {
  it('goes to the next song, and from the last back to the first', () => {
    expect(nextIndex(2, 4)).toBe(3);
    expect(nextIndex(3, 4)).toBe(0);
  });

  it('goes to the previous song, and from the first to the last', () => {
    expect(previousIndex(2, 4)).toBe(1);
    expect(previousIndex(0, 4)).toBe(3);
  });
});

describe('progressPercent', () => {
  it('is the share of the song played', () => {
    expect(progressPercent(30, 120)).toBe(25);
  });

  it('is 0 before the length is known', () => {
    expect(progressPercent(5, Number.NaN)).toBe(0);
    expect(progressPercent(5, 0)).toBe(0);
    expect(progressPercent(5, Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('stays between 0 and 100', () => {
    expect(progressPercent(130, 120)).toBe(100);
    expect(progressPercent(-1, 120)).toBe(0);
  });
});
