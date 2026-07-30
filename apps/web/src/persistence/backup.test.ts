// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { createWorld } from '@archipelago/simulation';
import { afterEach, describe, expect, it } from 'vitest';
import { exportLatestBackup, exportSnapshotBackup, parseBackup } from './backup';
import { createGameDatabase, type GameDatabase } from './database';
import { SaveRepository } from './save-repository';

let database: GameDatabase | null = null;

afterEach(async () => {
  database?.close();
  if (database) await database.delete();
  database = null;
});

describe('backup', () => {
  it('round-trips an exact validated backup', async () => {
    database = createGameDatabase(`backup-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const campaign = await repository.getOrCreateGuestCampaign();
    const expected = createWorld(77);
    expected.revision = 4;
    await repository.persist(campaign, expected);

    const backup = await exportLatestBackup(repository, campaign);
    expect(await parseBackup(backup)).toEqual(expected);
    expect(await repository.loadLatest(campaign)).toEqual(expected);
  });

  it('exports a snapshot backup', async () => {
    const snapshot = createWorld(42);
    const blob = await exportSnapshotBackup(snapshot);
    expect(await parseBackup(blob)).toEqual(snapshot);
  });

  it('rejects a backup whose checksum does not match', async () => {
    database = createGameDatabase(`corrupt-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const campaign = await repository.getOrCreateGuestCampaign();
    await repository.persist(campaign, createWorld(5));
    const blob = new Blob([
      JSON.stringify({
        format: 'archipelago-ledger-backup',
        version: 1,
        checksum: 'wrong',
        snapshot: createWorld(5),
      }),
    ]);

    await expect(parseBackup(blob)).rejects.toThrow(/checksum/i);
    expect(await repository.loadLatest(campaign)).not.toBeNull();
  });
});
