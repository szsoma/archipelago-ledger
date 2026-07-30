import { expect, test } from '@playwright/test';

test('a corrupt newest revision does not replace the prior valid save', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  const primary = page.getByRole('navigation', {
    name: testInfo.project.name === 'mobile' ? 'Mobile primary' : 'Primary',
    exact: true,
  });
  await primary.getByRole('link', { name: 'Port', exact: true }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  await page.getByRole('button', { name: 'Confirm purchase' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await primary.getByRole('link', { name: 'Fleet', exact: true }).click();
  await page
    .getByRole('navigation', { name: 'Context commands' })
    .getByRole('link', { name: 'Ledger', exact: true })
    .click();
  await expect(page).toHaveURL(/[?&]screen=ledger(?:&|$)/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Ledger' })).toBeVisible();

  const corruptedRecords = await page.evaluate(async () => {
    const request = indexedDB.open('archipelago-ledger');
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error ?? new Error('Could not open save database'));
    });
    const transaction = database.transaction('saves', 'readwrite');
    const store = transaction.objectStore('saves');
    const records = await new Promise<Record<string, unknown>[]>(
      (resolve, reject) => {
        const getAll = store.getAll();
        getAll.onsuccess = () =>
          resolve(getAll.result as Record<string, unknown>[]);
        getAll.onerror = () =>
          reject(getAll.error ?? new Error('Could not read save records'));
      },
    );
    for (const record of records) {
      if (record.revision === 1) {
        record.checksum = '0'.repeat(64);
        store.put(record);
      }
    }
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error('Could not update save records'));
    });
    const verification = database.transaction('saves', 'readonly');
    const verifiedRecords = await new Promise<Record<string, unknown>[]>(
      (resolve, reject) => {
        const getAll = verification.objectStore('saves').getAll();
        getAll.onsuccess = () =>
          resolve(getAll.result as Record<string, unknown>[]);
        getAll.onerror = () =>
          reject(getAll.error ?? new Error('Could not verify save records'));
      },
    );
    database.close();
    return verifiedRecords;
  });
  const corruptedLatest = corruptedRecords.filter(
    (record) => record.revision === 1,
  );
  expect(corruptedLatest).toHaveLength(2);
  expect(
    corruptedLatest.every((record) => record.checksum === '0'.repeat(64)),
  ).toBe(true);
  for (const record of corruptedRecords) {
    expect(record).toHaveProperty('ownerId');
    expect(record).toHaveProperty('saveId');
    expect(typeof record.ownerId).toBe('string');
    expect(typeof record.saveId).toBe('string');
  }

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Ledger' })).toBeVisible();
  await expect(page.getByText('Cash: 500 Réal')).toBeVisible();
  await expect(page.getByText('Save recovery needed')).toBeHidden();
});
