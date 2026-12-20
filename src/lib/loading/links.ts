import { prefetch } from 'astro:prefetch';

import { afterFirstScreen } from './background';
import { browserEnvironment } from './index';
import { onIntent } from './intent';

/** Links to this site's pages: root-relative, so not mailto:, other sites or downloads. */
const INTERNAL_LINKS = 'a[href^="/"]:not([download])';

/**
 * Prefetches this site's pages (spec 5.2):
 * - in the background step, every internal link on screen, and each one that scrolls into
 *   view later (links in a closed menu count once the menu opens);
 * - straight away, any link the visitor reaches for.
 * Astro's prefetch() itself skips Data Saver, slow connections, the current page and repeats.
 */
export function prefetchLinks(): void {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(INTERNAL_LINKS));
  for (const link of links) {
    onIntent(link, () => {
      prefetch(link.href);
    });
  }
  afterFirstScreen(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (entry.target instanceof HTMLAnchorElement) prefetch(entry.target.href);
      }
    });
    for (const link of links) observer.observe(link);
  }, browserEnvironment());
}
