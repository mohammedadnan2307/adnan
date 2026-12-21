import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// WCAG contrast (spec Section 4.1): 4.5:1 for text, 3:1 for focus outlines and icons.
const css = readFileSync(new URL('../../../src/styles/tokens.css', import.meta.url), 'utf8');

type Scheme = 'light' | 'dark';
type Rgb = [number, number, number];

/** Reads `--name: light-dark(<light>, <dark>)` or `--name: <colour>` from tokens.css. */
function tokenValue(name: string, scheme: Scheme): string {
  const value = new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim();
  if (value === undefined) throw new Error(`--${name} is not defined in tokens.css`);
  const pair = /^light-dark\((.+),\s*(.+)\)$/.exec(value);
  if (!pair) return value;
  const picked = scheme === 'light' ? pair[1] : pair[2];
  if (picked === undefined) throw new Error(`--${name} has a malformed light-dark()`);
  return picked.trim();
}

function toRgb(colour: string): Rgb {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour)?.[1];
  if (hex !== undefined) {
    const full =
      hex.length === 3
        ? hex
            .split('')
            .map((digit) => digit + digit)
            .join('')
        : hex;
    return [0, 2, 4].map((start) => parseInt(full.slice(start, start + 2), 16)) as Rgb;
  }
  const rgb = /^rgb\((\d+) (\d+) (\d+)\)$/.exec(colour);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  throw new Error(`Unsupported colour for a contrast check: ${colour}`);
}

function luminance(colour: Rgb): number {
  const [r, g, b] = colour.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string): number {
  const a = luminance(toRgb(foreground));
  const b = luminance(toRgb(background));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const PAIRS: readonly (readonly [foreground: string, background: string, minimum: number])[] = [
  ['color-text', 'color-bg', 4.5],
  ['color-text-muted', 'color-bg', 4.5],
  ['color-link-hover', 'color-bg', 4.5],
  ['color-text', 'color-surface', 4.5],
  ['color-text-muted', 'color-surface', 4.5],
  ['color-link-hover', 'color-surface', 4.5],
  ['color-menu-text', 'color-menu-bg', 4.5],
  ['color-menu-hover', 'color-menu-bg', 4.5],
  ['color-focus', 'color-bg', 3],
  ['color-focus-on-dark', 'color-menu-bg', 3],
  ['tile-text', 'tile-polynomial-base', 4.5],
  ['tile-text', 'tile-polynomial-glow', 4.5],
  ['tile-text', 'tile-encrypt-base', 4.5],
  ['tile-text', 'tile-encrypt-glow', 4.5],
  ['tile-text', 'tile-dance-base', 4.5],
  ['tile-text', 'tile-dance-glow', 4.5],
  ['tile-text', 'tile-movie-base', 4.5],
  ['tile-text', 'tile-movie-glow-warm', 4.5],
  ['tile-text', 'tile-movie-glow-cool', 4.5],
  ['tile-text', 'tile-music-top', 4.5],
  ['tile-text', 'tile-music-bottom', 4.5],
  ['tile-hover-text', 'tile-hover-bg', 4.5],
  ['color-text', 'color-player-bg', 4.5],
  ['color-player-icon', 'color-player-bg', 3],
  ['color-player-accent', 'color-player-bg', 3],
];

describe.each(['light', 'dark'] as const)('%s theme', (scheme) => {
  it.each(PAIRS)('--%s on --%s is at least %d:1', (foreground, background, minimum) => {
    const ratio = contrast(tokenValue(foreground, scheme), tokenValue(background, scheme));
    expect(ratio).toBeGreaterThanOrEqual(minimum);
  });
});
