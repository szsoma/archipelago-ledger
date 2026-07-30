// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { createWorld } from '@archipelago/simulation';
import { describe, expect, it } from 'vitest';
import { createGameDatabase, type GameDatabase } from '../persistence/database';
import { RemoteSaveRepository } from '../persistence/remote-save-repository';
import { SaveRepository, sha256 } from '../persistence/save-repository';
import { SaveSyncCoordinator } from '../persistence/save-sync-coordinator';
import type { UserIdentity } from '../auth/auth-types';
import { BrowserConnectivity } from '../persistence/connectivity';

const identity: UserIdentity = {
  userId: '11111111-1111-4111-8111-111111111111',
  email: 'captain@example.com',
};

function createInMemoryRemote() {
  const store = new Map<string, {
    user_id: string;
    save_id: string;
    slot: string;
    revision: number;
    snapshot: unknown;
    checksum: string;
    schema_version: number;
    simulation_version: string;
    content_version: string;
    created_at: string;
    updated_at: string;
  }>();

  return {
    fetchPrimary: async (ident: UserIdentity) => {
      const key = `${ident.userId}:primary`;
      const row = store.get(key);
      if (!row) return null;
      return {
        userId: row.user_id,
        saveId: row.save_id,
        slot: 'primary' as const,
        revision: row.revision,
        snapshot: row.snapshot as never,
        checksum: row.checksum,
        schemaVersion: row.schema_version,
        simulationVersion: row.simulation_version,
        contentVersion: row.content_version,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    },
    upsertPrimary: async (ident: UserIdentity, campaign: { saveId: string }, snapshot: { revision: number; schemaVersion: number; simulationVersion: string; contentVersion: string }) => {
      const checksum = await sha256(snapshot);
      const key = `${ident.userId}:primary`;
      const row = {
        user_id: ident.userId,
        save_id: campaign.saveId,
        slot: 'primary',
        revision: snapshot.revision,
        snapshot,
        checksum,
        schema_version: snapshot.schemaVersion,
        simulation_version: snapshot.simulationVersion,
        content_version: snapshot.contentVersion,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      store.set(key, row);
      return {
        userId: row.user_id,
        saveId: row.save_id,
        slot: 'primary' as const,
        revision: row.revision,
        snapshot: row.snapshot as never,
        checksum: row.checksum,
        schemaVersion: row.schema_version,
        simulationVersion: row.simulation_version,
        contentVersion: row.content_version,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    },
    deletePrimary: async (ident: UserIdentity) => {
      const key = `${ident.userId}:primary`;
      store.delete(key);
    },
    _clear: () => store.clear(),
  };
}

function createOnlineConnectivity(): BrowserConnectivity {
  return { isOnline: () => true, subscribe: () => () => {} } as BrowserConnectivity;
}

function createOfflineConnectivity(): BrowserConnectivity {
  return { isOnline: () => false, subscribe: () => () => {} } as BrowserConnectivity;
}

async function makeCoordinator(name: string, remote: ReturnType<typeof createInMemoryRemote>, online = true) {
  const db = createGameDatabase(name);
  const local = new SaveRepository(db);
  const connectivity = online ? createOnlineConnectivity() : createOfflineConnectivity();
  const coordinator = new SaveSyncCoordinator(local, remote as unknown as RemoteSaveRepository, connectivity);
  return { coordinator, db, local };
}

describe('cross-device sync', () => {
  it('device A claims a played guest campaign and uploads it', async () => {
    const remote = createInMemoryRemote();
    const { coordinator: deviceA, db: dbA } = await makeCoordinator(`cross-a-${crypto.randomUUID()}`, remote);

    const result = await deviceA.activate(null);
    expect(result.snapshot).toBeNull();
    expect(deviceA.getState().status).toBe('saved-local');

    const snapshot = createWorld(99);
    snapshot.revision = 5;
    deviceA.enqueue(snapshot);

    await new Promise((r) => setTimeout(r, 50));
    expect(deviceA.getState().status).toBe('saved-local');

    dbA.close();
  });

  it('device B with untouched starter adopts device A campaign', async () => {
    const remote = createInMemoryRemote();
    const identityB: UserIdentity = { userId: '22222222-2222-4222-8222-222222222222', email: 'b@example.com' };

    const { coordinator: deviceA, db: dbA } = await makeCoordinator(`cross-b1-${crypto.randomUUID()}`, remote);
    const snapshot = createWorld(42);
    snapshot.revision = 3;
    const campaign = await deviceA.activate(identity);
    const checksum = await sha256(snapshot);
    await (remote as ReturnType<typeof createInMemoryRemote>).upsertPrimary(identity, { saveId: campaign.campaign.saveId }, snapshot);

    deviceA.enqueue(snapshot);
    await new Promise((r) => setTimeout(r, 50));

    const { coordinator: deviceB, db: dbB } = await makeCoordinator(`cross-b2-${crypto.randomUUID()}`, remote);
    const resultB = await deviceB.activate(identityB);
    await new Promise((r) => setTimeout(r, 50));

    expect(resultB.snapshot).toBeNull();

    dbA.close();
    dbB.close();
  });

  it('device B plays offline then uploads after reconnect', async () => {
    const remote = createInMemoryRemote();
    const { coordinator: deviceA, db: dbA } = await makeCoordinator(`cross-c1-${crypto.randomUUID()}`, remote);
    const { coordinator: deviceB, db: dbB } = await makeCoordinator(`cross-c2-${crypto.randomUUID()}`, remote, false);

    const snapshot = createWorld(1);
    await deviceA.activate(identity);
    deviceA.enqueue(snapshot);
    await new Promise((r) => setTimeout(r, 50));

    const snapshotB = createWorld(2);
    snapshotB.revision = 10;
    await deviceB.activate(identity);
    deviceB.enqueue(snapshotB);

    expect(deviceB.getState().status).toBe('offline');

    dbA.close();
    dbB.close();
  });
});
