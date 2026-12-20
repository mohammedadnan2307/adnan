/**
 * The phone menu opens and closes without JavaScript through HTML invoker commands
 * (commandfor/command). This adds the same behaviour where the browser lacks them, and
 * closes the menu when one of its links is chosen.
 */
export function initMobileMenu(): void {
  const dialog = document.getElementById('mobile-menu');
  if (!(dialog instanceof HTMLDialogElement)) return;

  if (!('command' in HTMLButtonElement.prototype)) {
    document.querySelector('[data-menu-open]')?.addEventListener('click', () => {
      dialog.showModal();
    });
    dialog.querySelector('[data-menu-close]')?.addEventListener('click', () => {
      dialog.close();
    });
  }

  dialog.addEventListener('click', (event) => {
    if (event.target instanceof HTMLAnchorElement) dialog.close();
  });
}
