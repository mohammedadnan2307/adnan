# Hello, I'm Adnan

Welcome to my personal corner of the internet. This website serves as my digital portfolio — a place where I can showcase the projects I've built, the technologies I enjoy, and a little bit about who I am outside of work.

### What's Inside?

Currently, the site hosts a few standalone web applications and personal pages:

- **[About Me (`/about`)](https://mohammedadnan2307.github.io/adnan/about/index.html)**: A glimpse into my background as a software developer, as well as my hobbies (chess, dance, and a built-in music player featuring some of my favorite tracks!).
- **[Polynomial Equation Solver (`/polynomial-solver`)](https://mohammedadnan2307.github.io/adnan/polynomial-solver/index.html)**: A fully functional mathematical tool I built to calculate roots, find turning points, generate equations, and plot interactive graphs of polynomial functions.

### Why I built this

I enjoy working on projects and developing tools in the hope that they will translate back to the real world and have a direct, positive impact on people's lives. This portfolio is a living breathing document of that journey.

## Develop

You need Node 26: `.nvmrc` names the exact version, so with nvm run `nvm use`.

| Command                   | Does                                                                                                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`                  | Installs exactly what `package-lock.json` lists                                                                                                                       |
| `npm run dev`             | Starts the development server at http://localhost:4321 for the pages in `src/pages/`                                                                                  |
| `npm run build`           | Builds the site into `dist/`                                                                                                                                          |
| `npm run build:test`      | Builds the site with saved test data instead of the live Letterboxd feed. CI and `npm run check` use this                                                             |
| `npm run preview`         | Serves the built site from `dist/` (run `npm run build` first)                                                                                                        |
| `npm test`                | Runs the unit tests                                                                                                                                                   |
| `npm run test:e2e`        | Runs the browser tests against the built site (run `npm run build:test` first)                                                                                        |
| `npm run validate:html`   | Checks the HTML of the rebuilt pages in `dist/` (run `npm run build:test` first)                                                                                      |
| `npm run baseline:legacy` | One-off screenshots of the live site into `tests/baseline/legacy/`                                                                                                    |
| `npm run capture:rebuilt` | One-off screenshots of the rebuilt pages into `tests/baseline/rebuilt/`, shown next to today's site in `tests/baseline/compare.html` (run `npm run build:test` first) |
| `npm run check`           | Runs everything CI runs: lint (ESLint, Stylelint, Prettier), types, unit tests, build, HTML validation and browser tests                                              |
| `npm run format`          | Formats every file with Prettier                                                                                                                                      |

The browser tests need their browsers once: `npx playwright install chromium firefox webkit`.

Every pull request gets these checks and a preview link. Merging into `main` deploys the live site.

## Credits

- Icons: [Font Awesome Free](https://fontawesome.com) (CC BY 4.0)
- Fonts: Cinzel, Merriweather and Montserrat (SIL Open Font License), self-hosted from [Fontsource](https://fontsource.org)
