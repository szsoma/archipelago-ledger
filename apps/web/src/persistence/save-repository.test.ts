// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { createWorld } from '@archipelago/simulation';
import { afterEach, describe, expect, it } from 'vitest';
import { exportLatestBackup, importBackup } from './backup';
import { createGameDatabase, type GameDatabase } from './database';
import { SaveRepository, sha256 } from './save-repository';

let database: GameDatabase | null = null;

afterEach(async () => {
  database?.close();
  if (database) await database.delete();
  database = null;
});

describe('SaveRepository', () => {
  it('commits the newest snapshot before retaining ten autosaves', async () => {
    database = createGameDatabase(`save-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);

    for (let revision = 0; revision < 11; revision += 1) {
      const state = createWorld(42);
      state.revision = revision;
      await repository.saveAutosave(state);
    }

    const saves = await repository.listAutosaves();
    expect(saves).toHaveLength(10);
    expect(saves.map((save) => save.revision)).toEqual([
      10, 9, 8, 7, 6, 5, 4, 3, 2, 1,
    ]);
    expect((await repository.loadLatest())?.revision).toBe(10);
  });

  it('persist writes autosave and suspend records in one pass', async () => {
    database = createGameDatabase(`persist-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const state = createWorld(31);
    state.revision = 3;

    await repository.persist(state);

    expect((await repository.loadLatest())?.revision).toBe(3);
    const suspend = await database.saves.get('suspend');
    expect(suspend?.revision).toBe(3);
    expect(suspend?.checksum).toHaveLength(64);
    const autosaves = await repository.listAutosaves();
    expect(autosaves).toHaveLength(1);
    expect(autosaves[0]?.revision).toBe(3);
  });

  it('round-trips an exact validated backup', async () => {
    database = createGameDatabase(`backup-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const expected = createWorld(77);
    expected.revision = 4;
    await repository.saveAutosave(expected);

    const backup = await exportLatestBackup(repository);
    await database.saves.clear();
    const imported = await importBackup(backup, repository);

    expect(imported).toEqual(expected);
    expect(await repository.loadLatest()).toEqual(expected);
  });

  it('rejects a backup whose checksum does not match', async () => {
    database = createGameDatabase(`corrupt-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const blob = new Blob([
      JSON.stringify({
        format: 'archipelago-ledger-backup',
        version: 1,
        checksum: 'wrong',
        snapshot: createWorld(5),
      }),
    ]);

    await expect(importBackup(blob, repository)).rejects.toThrow(/checksum/i);
    expect(await repository.loadLatest()).toBeNull();
  });

  it('migrates version 1 saves into one stable guest campaign', async () => {
    const name = `migration-test-${crypto.randomUUID()}`;
    const legacy = new Dexie(name);
    legacy.version(1).stores({
      saves: 'id, kind, revision, createdAt, complete',
    });
    const snapshot = createWorld(42);
    await legacy.table('saves').bulkAdd([
      {
        id: 'autosave-0-legacy',
        kind: 'autosave',
        revision: 0,
        createdAt: 10,
        complete: 1,
        checksum: await sha256(snapshot),
        snapshot,
      },
      {
        id: 'suspend',
        kind: 'suspend',
        revision: 0,
        createdAt: 10,
        complete: 1,
        checksum: await sha256(snapshot),
        snapshot,
      },
    ]);
    legacy.close();

    database = createGameDatabase(name);
    await database.open();
    const guest = await database.settings.get('guestOwnerId');
    const campaigns = await database.campaigns.toArray();
    const saves = await database.saves.toArray();

    expect(guest?.value).toMatch(/^guest:/);
    expect(campaigns).toHaveLength(1);
    expect(campaigns[0]?.ownerId).toBe(guest?.value);
    expect(new Set(saves.map((record) => record.saveId))).toEqual(
      new Set([campaigns[0]?.saveId]),
    );
    expect(saves.every((record) => record.ownerId === guest?.value)).toBe(true);
  });

  it('falls back to the newest valid snapshot when the latest is corrupt', async () => {
    database = createGameDatabase(`fallback-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const older = createWorld(42);
    const newest = createWorld(42);
    newest.revision = 1;
    await repository.saveAutosave(older);
    await repository.saveAutosave(newest);

    const latest = (await repository.listAutosaves())[0];
    if (!latest) throw new Error('Expected latest autosave');
    await database.saves.update(latest.id, { checksum: '0'.repeat(64) });

    expect((await repository.loadLatest())?.revision).toBe(0);
  });
});
