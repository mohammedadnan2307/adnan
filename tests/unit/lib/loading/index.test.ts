import { describe, expect, it, vi } from 'vitest';

import type { BackgroundEnvironment } from '../../../../src/lib/loading/background';
import { loadWhenNeeded } from '../../../../src/lib/loading/index';

/** A loaded page whose idle callbacks the test fires by hand. */
function loadedPage(connection?: BackgroundEnvironment['connection']) {
  const idle: (() => void)[] = [];
  const env: BackgroundEnvironment = {
    document: { readyState: 'complete', addEventListener: () => undefined },
    connection,
    addEventListener: () => undefined,
    requestIdleCallback: (callback) => {
      idle.push(callback);
    },
    setTimeout: () => undefined,
  };
  const runIdle = (): void => {
    for (const callback of idle) callback();
  };
  return { env, runIdle };
}

describe('loadWhenNeeded', () => {
  it('loads in the background step', () => {
    const load = vi.fn();
    const page = loadedPage();
    loadWhenNeeded(new EventTarget(), load, page.env);
    expect(load).not.toHaveBeenCalled();
    page.runIdle();
    expect(load).toHaveBeenCalledOnce();
  });

  it('loads at once on intent, and not again in the background step', () => {
    const load = vi.fn();
    const page = loadedPage();
    const trigger = new EventTarget();
    loadWhenNeeded(trigger, load, page.env);
    trigger.dispatchEvent(new Event('focusin'));
    expect(load).toHaveBeenCalledOnce();
    page.runIdle();
    expect(load).toHaveBeenCalledOnce();
  });

  it('with Data Saver on, loads only on intent', () => {
    const load = vi.fn();
    const page = loadedPage({ saveData: true });
    const trigger = new EventTarget();
    loadWhenNeeded(trigger, load, page.env);
    page.runIdle();
    expect(load).not.toHaveBeenCalled();
    trigger.dispatchEvent(new Event('focusin'));
    expect(load).toHaveBeenCalledOnce();
  });
});
