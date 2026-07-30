import { expect, test } from '@playwright/test';

test('buy, sail, discover, sell, and resume', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();
  const primary = page.getByRole('navigation', {
    name: testInfo.project.name === 'mobile' ? 'Mobile primary' : 'Primary',
    exact: true,
  });

  await primary.getByRole('link', { name: 'Port', exact: true }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('spinbutton', { name: 'Quantity' }).fill('1');
  await expect(dialog.getByText(/Total: \d+ Réal/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Confirm purchase' }).click();
  await expect(dialog).toBeHidden();

  await primary.getByRole('link', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: 'Plot route to Nassau' }).click();
  await expect(
    page.getByText(/under a day · \d+ Réal · low risk/),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Depart' }).click();
  await page
    .getByRole('navigation', { name: 'Context commands' })
    .getByRole('button', { name: 'Advance to arrival' })
    .click();
  await expect(
    page.getByRole('heading', {
      name: 'Direct routes from Nassau',
      exact: true,
    }),
  ).toBeVisible();

  await primary.getByRole('link', { name: 'Port', exact: true }).click();
  await page.getByRole('button', { name: 'Sell Grain' }).click();
  await dialog.getByRole('spinbutton', { name: 'Quantity' }).fill('1');
  await dialog.getByRole('button', { name: 'Confirm sale' }).click();
  if (testInfo.project.name === 'mobile') {
    await primary.getByRole('link', { name: 'Fleet', exact: true }).click();
    await page
      .getByRole('navigation', { name: 'Context commands' })
      .getByRole('link', { name: 'Ledger', exact: true })
      .click();
  } else {
    await primary.getByRole('link', { name: 'Ledger', exact: true }).click();
  }
  await expect(page.getByText(/sell 1 Grain/)).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Ledger' })).toBeVisible();
  await expect(page.getByText(/sell 1 Grain/)).toBeVisible();
});
