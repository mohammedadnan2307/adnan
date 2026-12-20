const INTENT_EVENTS = ['pointerenter', 'pointerdown', 'focusin'] as const;

/**
 * Calls `act` once, the first time the visitor reaches for `target` (spec 5.1, rule 3).
 * That means a mouse pointing at it, keyboard focus landing on it, or a finger or pen
 * pressing it.
 */
export function onIntent(target: EventTarget, act: () => void): void {
  const listener = (event: Event): void => {
    // Only a mouse "points at" something: touch and pen count when they press (pointerdown).
    const pointerType = (event as Partial<PointerEvent>).pointerType;
    if (event.type === 'pointerenter' && pointerType !== 'mouse') return;
    for (const type of INTENT_EVENTS) target.removeEventListener(type, listener);
    act();
  };
  for (const type of INTENT_EVENTS) target.addEventListener(type, listener, { passive: true });
}
