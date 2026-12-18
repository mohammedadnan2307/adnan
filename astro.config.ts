import { defineConfig } from 'astro/config';

import { SITE_URL } from './src/config/site';

// Static site, no server code (spec Section 2).
export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  build: { format: 'directory' },
});
