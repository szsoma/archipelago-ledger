import { expect, test } from '@playwright/test';

test('production journey stays within initial interaction budgets', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const target = window as Window & { __longTasks?: number[] };
    target.__longTasks = [];
    try {
      const observer = new PerformanceObserver((list) => {
        target.__longTasks?.push(
          ...list.getEntries().map((entry) => entry.duration),
        );
      });
      observer.observe({ entryTypes: ['longtask'] });
    } catch {
      target.__longTasks = [];
    }
  });

  const shellStarted = performance.now();
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();
  await expect(page.locator('.map-canvas')).toHaveAttribute(
    'data-map-ready',
    'true',
  );
  expect(performance.now() - shellStarted).toBeLessThan(3_000);

  await page.getByRole('button', { name: 'Port', exact: true }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  const confirm = page.getByRole('button', { name: 'Confirm purchase' });
  await expect(confirm).toBeEnabled();
  const saveStarted = performance.now();
  await confirm.click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(performance.now() - saveStarted).toBeLessThan(250);

  const longTasks = await page.evaluate(
    () => (window as Window & { __longTasks?: number[] }).__longTasks ?? [],
  );
  expect(Math.max(0, ...longTasks)).toBeLessThanOrEqual(50);
});
