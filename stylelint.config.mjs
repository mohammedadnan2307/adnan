/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  overrides: [{ files: ['**/*.astro'], customSyntax: 'postcss-html' }],
  rules: {
    // Astro's escape hatch from scoped styles, for elements that child components render.
    'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global'] }],
  },
  ignoreFiles: ['public/**', 'dist/**', 'docs/**', '.superpowers/**'],
};
