import { describe, expect, it } from 'vitest';

import { SITE_URL } from '../../../src/config/site';

describe('SITE_URL', () => {
  it('is a bare https origin: no path, query or trailing slash', () => {
    const url = new URL(SITE_URL);

    expect(url.protocol).toBe('https:');
    expect(url.origin).toBe(SITE_URL);
  });
});
