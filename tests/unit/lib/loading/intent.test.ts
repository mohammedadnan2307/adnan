import { describe, expect, it, vi } from 'vitest';

import { onIntent } from '../../../../src/lib/loading/intent';

/** A pointer event as the browser sends it; Node has no PointerEvent, so the type is added. */
function pointer(type: string, pointerType: string): Event {
  return Object.assign(new Event(type), { pointerType });
}

describe('onIntent', () => {
  it('acts when a mouse points at the target', () => {
    const target = new EventTarget();
    const act = vi.fn();
    onIntent(target, act);
    target.dispatchEvent(pointer('pointerenter', 'mouse'));
    expect(act).toHaveBeenCalledOnce();
  });

  it('ignores a finger passing over, but acts when it presses', () => {
    const target = new EventTarget();
    const act = vi.fn();
    onIntent(target, act);
    target.dispatchEvent(pointer('pointerenter', 'touch'));
    expect(act).not.toHaveBeenCalled();
    target.dispatchEvent(pointer('pointerdown', 'touch'));
    expect(act).toHaveBeenCalledOnce();
  });

  it('acts on keyboard focus', () => {
    const target = new EventTarget();
    const act = vi.fn();
    onIntent(target, act);
    target.dispatchEvent(new Event('focusin'));
    expect(act).toHaveBeenCalledOnce();
  });

  it('acts only once', () => {
    const target = new EventTarget();
    const act = vi.fn();
    onIntent(target, act);
    target.dispatchEvent(pointer('pointerenter', 'mouse'));
    target.dispatchEvent(pointer('pointerdown', 'mouse'));
    target.dispatchEvent(new Event('focusin'));
    expect(act).toHaveBeenCalledOnce();
  });
});
