// ESLint 10 flat config: type-aware rules for TypeScript, plain rules for JavaScript.
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // public/ holds today's pages, served unchanged until each is rebuilt.
  globalIgnores(['dist/', '.astro/', 'public/', 'docs/', 'test-results/', 'playwright-report/']),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  astro.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  // astro-eslint-parser doesn't support projectService, and no-deprecated misreads
  // template variables named like deprecated browser globals (for example `name`).
  // It also gives template markup an error type, so a callback that returns markup
  // (for example in `.map()`) is annotated `: unknown` to satisfy no-unsafe-return.
  {
    files: ['**/*.astro'],
    languageOptions: { parserOptions: { projectService: false, project: true } },
    rules: { '@typescript-eslint/no-deprecated': 'off' },
  },
]);
