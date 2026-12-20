import { existsSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// When src/pages/x and public/x produce the same file, Astro only warns and ships the
// OLD file from public/. So every rebuilt page must delete its legacy copy in public/.
const root = fileURLToPath(new URL('../..', import.meta.url));
const pagesDir = join(root, 'src', 'pages');

function pageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return pageFiles(path);
    return entry.name.endsWith('.astro') && !entry.name.startsWith('_') ? [path] : [];
  });
}

/** The file Astro writes for a page, relative to dist/ (build.format: 'directory'). */
function outputPath(page: string): string {
  const route = relative(pagesDir, page)
    .split(sep)
    .join('/')
    .replace(/\.astro$/, '');
  if (route === 'index') return 'index.html';
  if (route === '404') return '404.html';
  return `${route.replace(/\/index$/, '')}/index.html`;
}

describe('rebuilt pages', () => {
  it.each(pageFiles(pagesDir).map((page) => relative(root, page)))(
    '%s has no leftover copy in public/',
    (page) => {
      expect(existsSync(join(root, 'public', outputPath(join(root, page))))).toBe(false);
    },
  );
});
