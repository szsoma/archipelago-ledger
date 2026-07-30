import { expect, test } from '@playwright/test';

test('trade sheet confirm stays clickable above the phone navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Current port' }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('spinbutton', { name: 'Quantity' }).fill('1');
  await expect(dialog.getByText(/Total: \d+ Réal/)).toBeVisible();

  // Pre-fix this click timed out: the bottom navigation covered the button.
  await dialog.getByRole('button', { name: 'Confirm purchase' }).click();
  await expect(dialog).toBeHidden();
  await page.keyboard.press('3');
  await expect(page.getByRole('heading', { name: 'Fleet' })).toBeVisible({
    timeout: 5000,
  });
  await expect(page.getByText(/Grain: 1 at average/)).toBeVisible({
    timeout: 5000,
  });
});

test('trade sheet closes with Escape', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Current port' }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('prices modal heading is not covered by the sidebar', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();

  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'More' }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Prices' })
      .click();
  } else {
    await page
      .getByLabel('Intelligence')
      .getByRole('button', { name: 'Prices' })
      .click();
  }
  const heading = page.getByRole('heading', { name: 'Market prices' });
  await expect(heading).toBeVisible();
  const box = await heading.boundingBox();
  if (!box) throw new Error('Expected a layout box for the heading');

  // Pre-fix, elementFromPoint here returned a navigation button (z-50 above z-20).
  const insideDialog = await page.evaluate(
    ([x, y]) => {
      const hit = document.elementFromPoint(x, y);
      return hit !== null && hit.closest('dialog') !== null;
    },
    [box.x + 4, box.y + box.height / 2] as const,
  );
  expect(insideDialog).toBe(true);

  await page.keyboard.press('Escape');
  await expect(heading).toBeHidden();
});

test('More restores its opener after close and a drawer transition', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();
  const moreButton = page.getByRole('button', { name: 'More' });

  await moreButton.click();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await expect(moreButton).toBeFocused();

  await moreButton.click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: "Captain's Log" })
    .click();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await expect(moreButton).toBeFocused();

  await moreButton.click();
  await page
    .getByRole('dialog')
    .getByRole('link', { name: 'Shipyard' })
    .click();
  await expect(page.getByRole('heading', { name: 'Shipyard' })).toBeVisible();
  await expect(page.getByRole('main')).toBeFocused();
});
