import { fileURLToPath } from 'node:url';

import { defineConfig, fontProviders } from 'astro/config';

import { SITE_URL } from './src/config/site';

// Fonts come from the Fontsource packages in node_modules, never from a CDN.
const localFonts = fontProviders.npm({ remote: false });

// Static site, no server code (spec Section 2).
export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  build: { format: 'directory' },
  // src/lib/loading/links.ts calls prefetch() after the first screen (spec 5.2). Astro's
  // own prefetchAll stays off, because it doesn't wait for the first screen.
  prefetch: { prefetchAll: false },
  // Recent Watches posters are downloaded at build time from Letterboxd's image host, or,
  // for the backup copy, from the live site (spec 3.3). Nothing else remote is allowed.
  image: { domains: ['a.ltrbxd.com', new URL(SITE_URL).hostname] },
  fonts: [
    {
      provider: localFonts,
      name: 'Cinzel Variable',
      cssVariable: '--font-cinzel',
      weights: ['400 900'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['serif'],
      options: { package: '@fontsource-variable/cinzel' },
    },
    {
      provider: localFonts,
      name: 'Merriweather Variable',
      cssVariable: '--font-merriweather',
      weights: ['300 900'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['serif'],
      options: { package: '@fontsource-variable/merriweather' },
    },
    {
      provider: localFonts,
      name: 'Montserrat Variable',
      cssVariable: '--font-montserrat',
      weights: ['100 900'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
      options: { package: '@fontsource-variable/montserrat' },
    },
  ],
  // Lightning CSS minifies the CSS and adds the prefixes these targets need, such as
  // -webkit-text-size-adjust for iOS. light-dark() and nesting work natively in all of them;
  // @starting-style needs Firefox 129, so older Firefox skips the entry animations.
  // index.ts imports the saved Letterboxd test data as '#letterboxd-fixture'. Only test builds get
  // the real file; any other build gets a stub, so the fixture posters never reach dist/.
  vite: {
    resolve: {
      alias: {
        '#letterboxd-fixture': fileURLToPath(
          new URL(
            process.env.LETTERBOXD_SOURCE === 'fixture'
              ? './src/lib/letterboxd/fixture.ts'
              : './src/lib/letterboxd/fixture-stub.ts',
            import.meta.url,
          ),
        ),
      },
    },
    build: { cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5', 'ios17.5'] },
  },
});
