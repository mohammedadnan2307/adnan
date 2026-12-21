import { describe, expect, it } from 'vitest';

import { CLIP_TYPES, pickClipSource } from '../../../../src/lib/media/clip-source';

const MP4 = { url: '/_astro/greeting.abc.mp4', type: CLIP_TYPES.mp4 };
const WEBM = { url: '/_astro/greeting.abc.webm', type: CLIP_TYPES.webm };

/** A browser that answers canPlayType from a table, and '' for anything else. */
function browser(answers: Record<string, string>): (type: string) => string {
  return (type) => answers[type] ?? '';
}

describe('pickClipSource', () => {
  it('picks the first format the browser is sure it can play', () => {
    const canPlay = browser({ [CLIP_TYPES.mp4]: 'probably', [CLIP_TYPES.webm]: 'probably' });
    expect(pickClipSource([MP4, WEBM], canPlay)).toBe(MP4);
  });

  it('prefers "probably" over "maybe"', () => {
    const canPlay = browser({ [CLIP_TYPES.mp4]: 'maybe', [CLIP_TYPES.webm]: 'probably' });
    expect(pickClipSource([MP4, WEBM], canPlay)).toBe(WEBM);
  });

  it('settles for "maybe"', () => {
    expect(pickClipSource([MP4, WEBM], browser({ [CLIP_TYPES.webm]: 'maybe' }))).toBe(WEBM);
  });

  it('returns nothing when the browser can play neither, so the photo stays', () => {
    expect(pickClipSource([MP4, WEBM], browser({}))).toBeUndefined();
  });
});
