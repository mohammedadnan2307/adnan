import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { projects } from '../../../src/data/projects';

const root = fileURLToPath(new URL('../../..', import.meta.url));

describe('projects', () => {
  it('have unique slugs', () => {
    const slugs = projects.map((project) => project.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it.each(projects)('$slug links to its own page path', (project) => {
    expect(project.href).toBe(`/${project.slug}/`);
  });

  it.each(projects)('$slug has a page, rebuilt or legacy', (project) => {
    const rebuilt =
      existsSync(join(root, 'src', 'pages', `${project.slug}.astro`)) ||
      existsSync(join(root, 'src', 'pages', project.slug, 'index.astro'));
    const legacy = existsSync(join(root, 'public', project.slug, 'index.html'));
    expect(rebuilt || legacy).toBe(true);
  });

  it.each(projects)('$slug has its tile image in src/assets/projects/', (project) => {
    expect(existsSync(join(root, 'src', 'assets', 'projects', project.imageFile))).toBe(true);
  });
});
