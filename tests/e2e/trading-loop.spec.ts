import { expect, test } from '@playwright/test';

test('buy, sail, discover, sell, and resume', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Port' }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('spinbutton', { name: 'Quantity' }).fill('1');
  await expect(dialog.getByText(/Total: \d+ crowns/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Confirm purchase' }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: 'Map' }).click();
  await page.getByRole('button', { name: 'Plot route to Coral Reach' }).click();
  await expect(
    page.getByText(/12 hours · \d+ crowns · low risk/),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Depart' }).click();
  await page.getByRole('button', { name: 'Advance to arrival' }).click();
  await expect(page.getByText('Coral Reach')).toBeVisible();

  await page.getByRole('button', { name: 'Port' }).click();
  await page.getByRole('button', { name: 'Sell Grain' }).click();
  await dialog.getByRole('spinbutton', { name: 'Quantity' }).fill('1');
  await dialog.getByRole('button', { name: 'Confirm sale' }).click();
  await page.getByRole('button', { name: 'Ledger' }).click();
  await expect(page.getByText(/sell 1 Grain/)).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Ledger' }).click();
  await expect(page.getByText(/sell 1 Grain/)).toBeVisible();
});
