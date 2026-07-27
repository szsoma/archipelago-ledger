import { expect, test } from '@playwright/test';

test('installed shell reloads without a network', async ({ context, page }) => {
  await page.goto('/');
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();
  await context.setOffline(false);
});
