for (const row of document.querySelectorAll<HTMLElement>('[data-watch-row]')) setUpWatchRow(row);

/**
 * Recent Watches' arrow buttons (spec 6.3). They show on computers only when the row
 * overflows, and each one turns off at its end of the row.
 */
function setUpWatchRow(row: HTMLElement): void {
  const posters = row.querySelector<HTMLElement>('[data-posters]');
  const back = row.querySelector<HTMLButtonElement>('[data-scroll-back]');
  const forward = row.querySelector<HTMLButtonElement>('[data-scroll-forward]');
  if (!posters || !back || !forward) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const update = (): void => {
    const end = posters.scrollWidth - posters.clientWidth;
    row.toggleAttribute('data-overflowing', end > 1);
    setDisabled(back, forward, posters.scrollLeft <= 1);
    setDisabled(forward, back, posters.scrollLeft >= end - 1);
  };
  const scroll = (direction: 1 | -1): void => {
    posters.scrollBy({
      left: direction * posters.clientWidth * 0.8,
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
    });
  };

  back.addEventListener('click', () => {
    scroll(-1);
  });
  forward.addEventListener('click', () => {
    scroll(1);
  });
  posters.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(posters);
  update();
}

/**
 * Turns a button off at its end of the row. If it holds keyboard focus, focus moves to the
 * other arrow first: a disabled button drops focus to the page, and in Safari the next Tab
 * then restarts from the top.
 */
function setDisabled(button: HTMLButtonElement, other: HTMLButtonElement, off: boolean): void {
  if (off && document.activeElement === button && !other.disabled) other.focus();
  button.disabled = off;
}
