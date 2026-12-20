import { expect, test } from '@playwright/test';

const PAGE = '/no-such-page/'; // A rebuilt page (the 404) that carries the full navigation.

test.describe('desktop navigation', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop only');

  test('shows About, Work, Contact, X and LinkedIn', async ({ page }) => {
    await page.goto(PAGE);
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about/');
    await expect(nav.getByRole('button', { name: 'Work' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Contact' })).toHaveAttribute(
      'href',
      'mailto:mohammedadnan2307@gmail.com',
    );
    await expect(nav.getByRole('link', { name: 'Adnan on X' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Adnan on LinkedIn' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden();
  });

  test('the Work menu opens on hover, under its button, listing the projects', async ({ page }) => {
    await page.goto(PAGE);
    const button = page.getByRole('button', { name: 'Work' });
    await button.hover();
    const menu = page.locator('#work-menu');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Polynomial Solver' })).toHaveAttribute(
      'href',
      '/polynomial-solver/',
    );
    await expect(menu.getByRole('link', { name: 'Encrypt-Decrypt' })).toHaveAttribute(
      'href',
      '/encrypt-decrypt/',
    );

    // Measure once the opening transition has finished, not part-way through it.
    await menu.evaluate((element) =>
      Promise.all(element.getAnimations().map((animation) => animation.finished)),
    );
    const buttonBox = await button.boundingBox();
    const menuBox = await menu.boundingBox();
    expect(buttonBox && menuBox).toBeTruthy();
    if (buttonBox && menuBox) {
      expect(menuBox.y).toBeGreaterThanOrEqual(buttonBox.y + buttonBox.height - 1);
      const buttonCentre = buttonBox.x + buttonBox.width / 2;
      const menuCentre = menuBox.x + menuBox.width / 2;
      expect(Math.abs(menuCentre - buttonCentre)).toBeLessThan(40);
    }
  });

  test('the Work menu opens from the keyboard and closes with Escape', async ({ page }) => {
    await page.goto(PAGE);
    await page.getByRole('button', { name: 'Work' }).focus();
    await page.keyboard.press('Enter');
    const menu = page.locator('#work-menu');
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('a focused Work menu link shows the light focus outline', async ({ page }) => {
    await page.goto(PAGE);
    await page.getByRole('button', { name: 'Work' }).focus();
    await page.keyboard.press('Enter');
    const link = page.locator('#work-menu').getByRole('link', { name: 'Polynomial Solver' });
    await link.focus();
    await expect(link).toHaveCSS('outline-color', 'rgb(147, 180, 255)');
  });

  test('the Work button and its menu links are at least 44px in both directions', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto(PAGE);
    const button = page.getByRole('button', { name: 'Work' });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#work-menu')).toBeVisible();
    for (const target of [button, ...(await page.locator('#work-menu a').all())]) {
      const box = await target.boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        // A hair under 44, because Firefox reports a 44px box as 43.99999px.
        expect(box.width).toBeGreaterThanOrEqual(43.99);
        expect(box.height).toBeGreaterThanOrEqual(43.99);
      }
    }
  });
});

test.describe('phone menu', () => {
  test.skip(({ isMobile }) => !isMobile, 'phones only');

  test('opens full screen from the menu button and closes from its close button', async ({
    page,
  }) => {
    await page.goto(PAGE);
    await expect(page.locator('.nav-links')).toBeHidden();
    await page.getByRole('button', { name: 'Open menu' }).tap();
    const dialog = page.getByRole('dialog', { name: 'Menu' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'Polynomial Solver' })).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'Contact' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close menu' }).tap();
    await expect(dialog).toBeHidden();
  });

  test('closes with Escape', async ({ page }) => {
    await page.goto(PAGE);
    await page.getByRole('button', { name: 'Open menu' }).tap();
    const dialog = page.getByRole('dialog', { name: 'Menu' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('the phone menu stays on screen until its closing slide has finished', async ({ page }) => {
    await page.goto(PAGE);
    const durations = await page
      .locator('#mobile-menu')
      .evaluate((menu) => getComputedStyle(menu).transitionDuration);
    // The slide waits 0.1 s and then runs 0.3 s, so display and overlay must last 0.4 s.
    expect(durations).toBe('0.3s, 0.4s, 0.4s');
  });
});
