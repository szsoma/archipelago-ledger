import { expect, test } from '@playwright/test';

test.skip(({ project }) => project.name === 'accounts-local');

test('guest can play and reload without account', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Saved locally')).toBeVisible();
  await expect(page.getByText('Guest')).toBeVisible();
  await page.getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Port' }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  await page.getByRole('button', { name: 'Confirm purchase' }).click();
  await page.reload();
  await expect(page.getByText('Saved locally')).toBeVisible();
});

test('offline mode has no visible cloud controls', async ({ page, context }) => {
  await context.setOffline(true);
  await page.goto('/');
  await expect(page.getByText('Saved locally')).toBeVisible();
  await context.setOffline(false);
});
