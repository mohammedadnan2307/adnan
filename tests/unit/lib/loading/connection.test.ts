import { describe, expect, it } from 'vitest';

import { prefersLessData } from '../../../../src/lib/loading/connection';

describe('prefersLessData', () => {
  it('is false when the browser reports nothing, as Safari and Firefox do', () => {
    expect(prefersLessData(undefined)).toBe(false);
    expect(prefersLessData(null)).toBe(false);
  });

  it('is true with Data Saver on', () => {
    expect(prefersLessData({ saveData: true, effectiveType: '4g' })).toBe(true);
  });

  it.each(['2g', 'slow-2g'])('is true on a %s connection', (effectiveType) => {
    expect(prefersLessData({ saveData: false, effectiveType })).toBe(true);
  });

  it.each(['3g', '4g'])('is false on a %s connection without Data Saver', (effectiveType) => {
    expect(prefersLessData({ saveData: false, effectiveType })).toBe(false);
  });
});
