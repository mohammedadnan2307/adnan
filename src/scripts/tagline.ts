/** Shows each tagline's pause button and wires it to pause and restart the rotation. */
export function initTaglines(): void {
  for (const tagline of document.querySelectorAll<HTMLElement>('[data-tagline]')) {
    const button = tagline.querySelector<HTMLButtonElement>('[data-tagline-pause]');
    if (!button) continue;
    button.hidden = false;
    button.addEventListener('click', () => {
      const paused = tagline.toggleAttribute('data-paused');
      button.textContent = paused ? 'Play animation' : 'Pause animation';
    });
  }
}
