import { describe, expect, it, vi } from 'vitest';

import {
  afterFirstScreen,
  type BackgroundEnvironment,
  IDLE_TIMEOUT_MS,
} from '../../../../src/lib/loading/background';

type Callback = () => void;

/** A fake browser that records listeners and timers, so each test can fire them by hand. */
function fakeBrowser(
  options: {
    readyState?: DocumentReadyState;
    prerendering?: boolean;
    connection?: BackgroundEnvironment['connection'];
    hasIdleCallback?: boolean;
  } = {},
) {
  const windowListeners = new Map<string, Callback>();
  const documentListeners = new Map<string, Callback>();
  const idleCalls: { callback: Callback; timeout: number }[] = [];
  const timers: { callback: Callback; delay: number }[] = [];
  const fakeDocument = {
    readyState: options.readyState ?? 'complete',
    prerendering: options.prerendering ?? false,
    addEventListener: (type: string, listener: Callback) => {
      documentListeners.set(type, listener);
    },
  };
  const env: BackgroundEnvironment = {
    document: fakeDocument,
    connection: options.connection,
    addEventListener: (type, listener) => {
      windowListeners.set(type, listener);
    },
    requestIdleCallback:
      options.hasIdleCallback === false
        ? undefined
        : (callback, idleOptions) => {
            idleCalls.push({ callback, timeout: idleOptions.timeout });
          },
    setTimeout: (callback, delay) => {
      timers.push({ callback, delay });
    },
  };
  return { env, document: fakeDocument, windowListeners, documentListeners, idleCalls, timers };
}

describe('afterFirstScreen', () => {
  it('waits for the browser to go idle, at most 2 seconds, once the page has loaded', () => {
    const start = vi.fn();
    const browser = fakeBrowser();
    afterFirstScreen(start, browser.env);
    expect(start).not.toHaveBeenCalled();
    expect(browser.idleCalls).toHaveLength(1);
    expect(browser.idleCalls[0]?.timeout).toBe(IDLE_TIMEOUT_MS);
    browser.idleCalls[0]?.callback();
    expect(start).toHaveBeenCalledOnce();
  });

  it('waits for the load event while the page is still loading', () => {
    const start = vi.fn();
    const browser = fakeBrowser({ readyState: 'interactive' });
    afterFirstScreen(start, browser.env);
    expect(browser.idleCalls).toHaveLength(0);
    browser.windowListeners.get('load')?.();
    expect(browser.idleCalls).toHaveLength(1);
    browser.idleCalls[0]?.callback();
    expect(start).toHaveBeenCalledOnce();
  });

  it('falls back to a timer where requestIdleCallback is missing, as in Safari', () => {
    const start = vi.fn();
    const browser = fakeBrowser({ hasIdleCallback: false });
    afterFirstScreen(start, browser.env);
    expect(browser.timers).toHaveLength(1);
    browser.timers[0]?.callback();
    expect(start).toHaveBeenCalledOnce();
  });

  it('waits until a pre-rendered page is actually shown', () => {
    const start = vi.fn();
    const browser = fakeBrowser({ prerendering: true });
    afterFirstScreen(start, browser.env);
    expect(browser.idleCalls).toHaveLength(0);
    browser.document.prerendering = false;
    browser.documentListeners.get('prerenderingchange')?.();
    expect(browser.idleCalls).toHaveLength(1);
    browser.idleCalls[0]?.callback();
    expect(start).toHaveBeenCalledOnce();
  });

  it.each([{ saveData: true }, { effectiveType: 'slow-2g' }])(
    'does nothing when the visitor saves data (%o)',
    (connection) => {
      const start = vi.fn();
      const browser = fakeBrowser({ connection });
      afterFirstScreen(start, browser.env);
      expect(browser.idleCalls).toHaveLength(0);
      expect(browser.windowListeners.size).toBe(0);
      expect(start).not.toHaveBeenCalled();
    },
  );
});
