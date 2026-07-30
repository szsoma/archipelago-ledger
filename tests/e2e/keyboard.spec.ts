import { expect, test } from '@playwright/test';

test('critical trade path works without pointer input', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();
  const primary = page.getByRole('navigation', {
    name: testInfo.project.name === 'mobile' ? 'Mobile primary' : 'Primary',
    exact: true,
  });
  const touchTargets = await page
    .locator('a:visible, button:visible, input:visible')
    .evaluateAll((controls) =>
      controls.map((control) => {
        const bounds = control.getBoundingClientRect();
        return { width: bounds.width, height: bounds.height };
      }),
    );
  expect(touchTargets.length).toBeGreaterThan(0);
  expect(
    touchTargets.every(({ width, height }) => width >= 48 && height >= 48),
  ).toBe(true);

  await primary.getByRole('link', { name: 'Port', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Tortuga' })).toBeVisible();
  await expect(page.getByRole('main')).toBeFocused();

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

  const fleet = primary.getByRole('link', { name: 'Fleet', exact: true });
  await fleet.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page.getByText(/Grain: 1 at average \d+/)).toBeVisible({
    timeout: 5000,
  });
  const overflowGeometry = await page.evaluate(() => {
    const workspace = document.getElementById('game-workspace');
    if (!workspace) throw new Error('Expected the game workspace');

    return [
      {
        region: 'document',
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      },
      {
        region: 'body',
        scrollWidth: document.body.scrollWidth,
        clientWidth: document.body.clientWidth,
      },
      {
        region: 'workspace',
        scrollWidth: workspace.scrollWidth,
        clientWidth: workspace.clientWidth,
      },
    ];
  });
  expect(
    overflowGeometry.filter(
      ({ scrollWidth, clientWidth }) => scrollWidth > clientWidth,
    ),
  ).toEqual([]);
});
