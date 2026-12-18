import { defineConfig } from 'astro/config';

// Static site, no server code (spec Section 2).
export default defineConfig({
  site: 'https://adnan2307.site',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
