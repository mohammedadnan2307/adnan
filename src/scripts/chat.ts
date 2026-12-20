import { CHAT_LOAD_TIMEOUT_MS } from '../config/chat';
import { loadWhenNeeded } from '../lib/loading';

// Spec 6.1, WCAG 2.4.11: while the full-screen panel is open, the page behind it can't take focus.
function setPageInert(panel: HTMLElement, inert: boolean, made: Element[]): void {
  if (inert) {
    for (const child of document.body.children) {
      if (child.contains(panel) || child.hasAttribute('inert')) continue;
      child.setAttribute('inert', '');
      made.push(child);
    }
  } else {
    for (const child of made.splice(0)) child.removeAttribute('inert');
  }
}

/**
 * The chat (spec 5.2).
 * - The panel holds Chatbase's official iframe. It's created in the background step, or as soon
 *   as the visitor reaches for the chat button, so it's usually ready before the panel opens.
 * - Until the iframe has loaded, the panel shows a spinner.
 * - If it hasn't loaded within CHAT_LOAD_TIMEOUT_MS, the panel says so, next to the email link
 *   that's always there.
 */
export function initChat(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-chat-button]');
  const panel = document.querySelector<HTMLElement>('[data-chat-panel]');
  const body = panel?.querySelector<HTMLElement>('[data-chat-body]');
  const statusText = panel?.querySelector<HTMLElement>('[data-chat-status-text]');
  const close = panel?.querySelector<HTMLButtonElement>('[data-chat-close]');
  const src = panel?.dataset.src;
  if (!button || !panel || !body || !statusText || !close || !src) return;

  loadWhenNeeded(button, () => {
    const frame = document.createElement('iframe');
    frame.src = src;
    frame.title = 'Chat with Ady';
    const timer = window.setTimeout(() => {
      panel.dataset.state = 'failed';
      statusText.textContent = "Chat couldn't load.";
    }, CHAT_LOAD_TIMEOUT_MS);
    frame.addEventListener(
      'load',
      () => {
        window.clearTimeout(timer);
        panel.dataset.state = 'ready';
      },
      { once: true },
    );
    panel.dataset.state = 'loading';
    body.append(frame);
  });

  // Opening moves focus to the close button. Closing returns it to the chat button when the
  // browser doesn't, as with Safari, where clicking a button doesn't focus it and the closed
  // panel's close button can still be the active element when this event fires.
  // "beforetoggle" fires before the panel shows, so the page is inert from the moment it's visible.
  const madeInert: Element[] = [];
  panel.addEventListener('beforetoggle', (event) => {
    if (!(event instanceof ToggleEvent)) return;
    if (event.newState === 'open' && matchMedia('(width < 640px)').matches) {
      setPageInert(panel, true, madeInert);
    }
  });
  panel.addEventListener('toggle', (event) => {
    if (!(event instanceof ToggleEvent)) return;
    if (event.newState === 'closed') setPageInert(panel, false, madeInert);
    const focused = document.activeElement;
    if (event.newState === 'open' && !panel.contains(focused)) {
      close.focus();
    } else if (
      event.newState === 'closed' &&
      (focused === null || focused === document.body || panel.contains(focused))
    ) {
      button.focus({ preventScroll: true });
    }
  });
}
