/**
 * The Work menu is a popover that opens without JavaScript (popovertarget). This adds:
 * - opening on mouse hover, as today's site does
 * - a click on a hover-opened menu pins it open instead of closing it
 * - placement under the button where CSS anchor positioning is unsupported
 */
export function initWorkMenu(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-work-button]');
  const menu = document.getElementById('work-menu');
  if (!button || !menu) return;

  // The menu's own margin gives the gap under the button, and transform centres it
  // without touching the translate that the open animation uses.
  if (!CSS.supports('anchor-name: --work-menu')) {
    menu.addEventListener('beforetoggle', (event) => {
      if (!(event instanceof ToggleEvent) || event.newState !== 'open') return;
      const box = button.getBoundingClientRect();
      menu.style.top = `${String(box.bottom)}px`;
      menu.style.left = `${String(box.left + box.width / 2)}px`;
      menu.style.transform = 'translateX(-50%)';
    });
  }

  let openedByHover = false;
  let closeTimer = 0;
  const isOpen = (): boolean => menu.matches(':popover-open');

  const hoverIn = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse') return;
    window.clearTimeout(closeTimer);
    if (!isOpen()) {
      menu.showPopover();
      openedByHover = true;
    }
  };
  const hoverOut = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse' || !openedByHover) return;
    closeTimer = window.setTimeout(() => {
      if (openedByHover && isOpen()) menu.hidePopover();
    }, 200);
  };

  for (const element of [button, menu]) {
    element.addEventListener('pointerenter', hoverIn);
    element.addEventListener('pointerleave', hoverOut);
  }

  button.addEventListener('click', (event) => {
    if (!openedByHover) return;
    // Cancelling the click stops popovertarget from toggling the menu closed.
    event.preventDefault();
    openedByHover = false;
  });

  menu.addEventListener('toggle', (event) => {
    if (event instanceof ToggleEvent && event.newState === 'closed') openedByHover = false;
  });
}
