type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';

function currentTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === 'light' || chosen === 'dark') return chosen;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function labelFor(theme: Theme): string {
  return theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
}

/**
 * Wires the [data-theme-toggle] button. The new theme is revealed in a circle that grows
 * from the button (a View Transition), or instantly where that's unsupported or the
 * visitor prefers reduced motion.
 */
export function initThemeToggle(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
  if (!button) return;
  button.setAttribute('aria-label', labelFor(currentTheme()));
  // ThemeScript catches up on pages shown again or after pre-rendering. Keep the label in step.
  const refreshLabel = (): void => {
    button.setAttribute('aria-label', labelFor(currentTheme()));
  };
  document.addEventListener('prerenderingchange', refreshLabel);
  window.addEventListener('pageshow', refreshLabel);

  button.addEventListener('click', (event) => {
    const root = document.documentElement;
    const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
    const apply = (): void => {
      root.dataset.theme = next;
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Storage is blocked: the choice lasts until the page is reloaded.
      }
      button.setAttribute('aria-label', labelFor(next));
    };

    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('startViewTransition' in document)) {
      apply();
      return;
    }

    const box = button.getBoundingClientRect();
    const x = event.clientX || box.left + box.width / 2;
    const y = event.clientY || box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    root.classList.add('theme-switching');
    const transition = document.startViewTransition(apply);
    void transition.ready.then(
      () => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${String(x)}px ${String(y)}px)`,
              `circle(${String(radius)}px at ${String(x)}px ${String(y)}px)`,
            ],
          },
          { duration: 450, easing: 'ease-out', pseudoElement: '::view-transition-new(root)' },
        );
      },
      () => {
        // A newer transition replaced this one before it started, so there is nothing to animate.
      },
    );
    void transition.finished.finally(() => {
      root.classList.remove('theme-switching');
    });
  });
}
