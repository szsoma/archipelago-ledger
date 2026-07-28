// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { createWorld } from '@archipelago/simulation';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHybridSaveRepository } from './cloud-save-repository';
import { createGameDatabase, type GameDatabase } from './database';
import { SaveRepository } from './save-repository';
import { upsertRemoteSave } from './supabase';

vi.mock('./supabase', () => ({
  upsertRemoteSave: vi.fn().mockResolvedValue(undefined),
  fetchRemoteSave: vi.fn().mockResolvedValue(null),
  deleteRemoteSave: vi.fn().mockResolvedValue(undefined),
}));

let database: GameDatabase | null = null;

afterEach(async () => {
  database?.close();
  if (database) await database.delete();
  database = null;
  vi.clearAllMocks();
});

describe('createHybridSaveRepository', () => {
  it('skips the network call when the snapshot checksum is unchanged', async () => {
    database = createGameDatabase(`cloud-test-${crypto.randomUUID()}`);
    const hybrid = createHybridSaveRepository(new SaveRepository(database));
    const snapshot = createWorld(9);

    await hybrid.syncToCloud(snapshot);
    await hybrid.syncToCloud(snapshot);
    expect(upsertRemoteSave).toHaveBeenCalledTimes(1);

    await hybrid.syncToCloud({ ...snapshot, revision: snapshot.revision + 1 });
    expect(upsertRemoteSave).toHaveBeenCalledTimes(2);
  });
});
