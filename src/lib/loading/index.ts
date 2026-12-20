import { afterFirstScreen, type BackgroundEnvironment } from './background';
import type { ConnectionInfo } from './connection';
import { onIntent } from './intent';

/** The real browser, as afterFirstScreen sees it. */
export function browserEnvironment(): BackgroundEnvironment {
  return {
    document,
    connection: (navigator as Navigator & { connection?: ConnectionInfo | null }).connection,
    addEventListener: (type, listener, options) => {
      window.addEventListener(type, listener, options);
    },
    requestIdleCallback:
      'requestIdleCallback' in window
        ? (callback, options) => window.requestIdleCallback(callback, options)
        : undefined,
    setTimeout: (callback, delay) => window.setTimeout(callback, delay),
  };
}

/**
 * Loads something a tap might need (spec 5.1). It loads in the background step after the
 * first screen, or straight away when the visitor reaches for `trigger`, whichever comes
 * first, and only once. With Data Saver on, only reaching for it loads it.
 */
export function loadWhenNeeded(
  trigger: EventTarget | null,
  load: () => void,
  env: BackgroundEnvironment = browserEnvironment(),
): void {
  let loaded = false;
  const once = (): void => {
    if (loaded) return;
    loaded = true;
    load();
  };
  afterFirstScreen(once, env);
  if (trigger) onIntent(trigger, once);
}
