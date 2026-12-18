/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

// Unit tests sit next to the code they test (spec Section 3.1).
export default getViteConfig({
  test: {
    include: ['src/**/*.test.ts'],
  },
});
