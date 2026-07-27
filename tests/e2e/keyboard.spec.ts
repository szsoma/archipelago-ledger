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

  await page.getByRole('button', { name: 'Port' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Azurehaven' })).toBeVisible();

  await page.getByRole('button', { name: 'Buy Grain' }).focus();
  await page.keyboard.press('Enter');
  const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
  await quantity.focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('1');
  await expect(page.getByText(/Total: \d+ crowns/)).toBeVisible();
  await page.getByRole('button', { name: 'Confirm purchase' }).focus();
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'Fleet' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Grain: 1/)).toBeVisible();
  await expect(page.locator('body')).not.toHaveCSS('overflow-x', 'scroll');
});
