import { expect, test } from '@playwright/test';

test('buy, sail, discover, sell, and resume', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Port', exact: true }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('spinbutton', { name: 'Quantity' }).fill('1');
  await expect(dialog.getByText(/Total: \d+ Réal/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Confirm purchase' }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: 'Map' }).click();
  await page.getByRole('button', { name: 'Plot route to Nassau' }).click();
  await expect(
    page.getByText(/under a day · \d+ Réal · low risk/),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Depart' }).click();
  await page.getByRole('button', { name: 'Advance to arrival' }).click();
  await expect(page.getByRole('heading', { name: 'Nassau' })).toBeVisible();

  await page.getByRole('button', { name: 'Port', exact: true }).click();
  await page.getByRole('button', { name: 'Sell Grain' }).click();
  await dialog.getByRole('spinbutton', { name: 'Quantity' }).fill('1');
  await dialog.getByRole('button', { name: 'Confirm sale' }).click();
  await page.getByRole('button', { name: 'Ledger' }).click();
  await expect(page.getByText(/sell 1 Grain/)).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Ledger' }).click();
  await expect(page.getByText(/sell 1 Grain/)).toBeVisible();
});
