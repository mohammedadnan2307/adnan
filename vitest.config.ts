/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

// Unit tests live in tests/unit/, mirroring the folders in src/ (spec Section 3.1).
export default getViteConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
