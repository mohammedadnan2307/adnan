import { type ConnectionInfo, prefersLessData } from './connection';

/** The longest the background step waits for the browser to go idle after load (spec 5.1). */
export const IDLE_TIMEOUT_MS = 2000;

/** The browser APIs the background step uses. Unit tests pass fakes. */
export interface BackgroundEnvironment {
  readonly document: {
    readonly readyState: DocumentReadyState;
    /** True while the browser pre-renders the page (Speculation Rules). */
    readonly prerendering?: boolean | undefined;
    addEventListener(
      type: 'prerenderingchange',
      listener: () => void,
      options: { once: true },
    ): void;
  };
  readonly connection: ConnectionInfo | null | undefined;
  addEventListener(type: 'load', listener: () => void, options: { once: true }): void;
  readonly requestIdleCallback?:
    ((callback: () => void, options: { timeout: number }) => unknown) | undefined;
  setTimeout(callback: () => void, delay: number): unknown;
}

/**
 * Calls `start` once the page is shown, has loaded and the browser is idle, at most
 * IDLE_TIMEOUT_MS after load. Never calls it when the visitor saves data.
 * This covers spec 5.1, rules 1, 2, 4 and 5.
 */
export function afterFirstScreen(start: () => void, env: BackgroundEnvironment): void {
  if (prefersLessData(env.connection)) return;

  const whenIdle = (): void => {
    if (env.requestIdleCallback) env.requestIdleCallback(start, { timeout: IDLE_TIMEOUT_MS });
    else env.setTimeout(start, 1);
  };
  const whenLoaded = (): void => {
    if (env.document.readyState === 'complete') whenIdle();
    else env.addEventListener('load', whenIdle, { once: true });
  };

  if (env.document.prerendering === true) {
    env.document.addEventListener('prerenderingchange', whenLoaded, { once: true });
  } else {
    whenLoaded();
  }
}
