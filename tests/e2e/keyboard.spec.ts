import { expect, test } from '@playwright/test';

test('critical trade path works without pointer input', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();
  const touchTargets = await page
    .locator('button:visible')
    .evaluateAll((buttons) =>
      buttons.map((button) => {
        const bounds = button.getBoundingClientRect();
        return { width: bounds.width, height: bounds.height };
      }),
    );
  expect(touchTargets.length).toBeGreaterThan(0);
  expect(
    touchTargets.every(({ width, height }) => width >= 48 && height >= 48),
  ).toBe(true);

  await page.getByRole('button', { name: 'Port', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Tortuga' })).toBeVisible();

  await page.getByRole('button', { name: 'Buy Grain' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  const quantity = dialog.getByRole('spinbutton', { name: 'Quantity' });
  await expect(quantity).toBeFocused();
  await quantity.fill('1');
  await expect(dialog.getByText(/Total: \d+ Réal/)).toBeVisible({
    timeout: 5000,
  });
  const confirm = dialog.getByRole('button', { name: 'Confirm purchase' });
  await confirm.focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();

  const fleet = page.getByRole('button', { name: 'Fleet', exact: true });
  await fleet.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Grain: 1 at average \d+/)).toBeVisible({
    timeout: 5000,
  });
  await expect(page.locator('body')).not.toHaveCSS('overflow-x', 'scroll');
});
