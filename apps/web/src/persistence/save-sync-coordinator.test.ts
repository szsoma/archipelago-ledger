// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { createWorld } from '@archipelago/simulation';
import { describe, expect, it, vi } from 'vitest';
import { BrowserConnectivity } from './connectivity';
import { RemoteSaveRepository } from './remote-save-repository';
import { sha256 } from './save-repository';
import { SaveSyncCoordinator } from './save-sync-coordinator';

describe('SaveSyncCoordinator', () => {
  function createFakes() {
    const connectivity = {
      isOnline: vi.fn().mockReturnValue(true),
      subscribe: vi.fn().mockReturnValue(vi.fn()),
      _listeners: new Set<() => void>(),
    } as unknown as BrowserConnectivity & { _listeners: Set<() => void> };

    connectivity.subscribe = vi.fn((listener: () => void) => {
      connectivity._listeners.add(listener);
      return () => {
        connectivity._listeners.delete(listener);
      };
    });

    const local = {
      getOrCreateGuestCampaign: vi.fn(),
      getPrimaryCampaign: vi.fn(),
      createCampaign: vi.fn(),
      claimCampaign: vi.fn(),
      persist: vi.fn(),
      listAutosaves: vi.fn().mockResolvedValue([]),
      loadLatest: vi.fn(),
      replaceCampaign: vi.fn(),
      markSynced: vi.fn(),
      archiveRecovery: vi.fn(),
      listRecoveries: vi.fn().mockResolvedValue([]),
      getRecovery: vi.fn(),
      deleteRecovery: vi.fn(),
      clearCampaign: vi.fn(),
    } as never;

    const remote = {
      fetchPrimary: vi.fn().mockResolvedValue(null),
      upsertPrimary: vi.fn(),
      deletePrimary: vi.fn(),
    } as never;

    return { connectivity, local, remote };
  }

  function makeCoordinator(
    overrides: Partial<{
      connectivity: BrowserConnectivity;
      local: unknown;
      remote: unknown;
    }> = {},
  ) {
    const fakes = createFakes();
    const local = (overrides.local ?? fakes.local) as never;
    const remote = (overrides.remote ?? fakes.remote) as never;
    const connectivity =
      (overrides.connectivity as BrowserConnectivity) ?? fakes.connectivity;
    return {
      coordinator: new SaveSyncCoordinator(
        local,
        remote as RemoteSaveRepository,
        connectivity,
      ),
      local,
      remote,
      connectivity,
    };
  }

  it('guest activation reports Saved locally', async () => {
    const { coordinator, local, remote } = makeCoordinator();
    const campaign = {
      ownerId: 'guest:test',
      saveId: 'test-id',
      slot: 'primary' as const,
      id: 'test-id',
      createdAt: 0,
      updatedAt: 0,
      lastSyncedRevision: null,
      lastSyncedChecksum: null,
    };
    (local as Record<string, unknown>).getOrCreateGuestCampaign = vi
      .fn()
      .mockResolvedValue(campaign);
    (local as Record<string, unknown>).loadLatest = vi
      .fn()
      .mockResolvedValue(null);

    const result = await coordinator.activate(null);

    expect(result.snapshot).toBeNull();
    expect(coordinator.getState().status).toBe('saved-local');
  });

  it('authenticated enqueue invokes syncing and eventually synced', async () => {
    const { coordinator, local, remote } = makeCoordinator();
    const campaign = {
      ownerId: 'user:test',
      saveId: 'test-id',
      slot: 'primary' as const,
      id: 'test-id',
      createdAt: 0,
      updatedAt: 0,
      lastSyncedRevision: null,
      lastSyncedChecksum: null,
    };
    (local as Record<string, unknown>).getPrimaryCampaign = vi
      .fn()
      .mockResolvedValue(campaign);
    (local as Record<string, unknown>).loadLatest = vi
      .fn()
      .mockResolvedValue(null);

    const snapshot = createWorld(42);
    const checksum = await sha256(snapshot);
    (remote as Record<string, unknown>).upsertPrimary = vi
      .fn()
      .mockResolvedValue({
        revision: snapshot.revision,
        checksum,
      });

    await coordinator.activate({
      userId: 'user-1',
      email: 'test@example.com',
    });

    coordinator.enqueue(snapshot);

    // Wait for the upload chain
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(coordinator.getState().status).toBe('synced');
  });

  it('enqueue returns immediately without awaiting upload', () => {
    const { coordinator, local, remote } = makeCoordinator();
    const campaign = {
      ownerId: 'user:test',
      saveId: 'test-id',
      slot: 'primary' as const,
      id: 'test-id',
      createdAt: 0,
      updatedAt: 0,
      lastSyncedRevision: null,
      lastSyncedChecksum: null,
    };
    (local as Record<string, unknown>).getPrimaryCampaign = vi
      .fn()
      .mockResolvedValue(campaign);
    (local as Record<string, unknown>).loadLatest = vi
      .fn()
      .mockResolvedValue(null);

    const snapshot = createWorld(42);
    let resolver: () => void = () => {};
    (remote as Record<string, unknown>).upsertPrimary = vi
      .fn()
      .mockReturnValue(
        new Promise<void>((resolve) => {
          resolver = () => resolve(undefined);
        }),
      );

    return coordinator
      .activate({
        userId: 'user-1',
        email: 'test@example.com',
      })
      .then(() => {
        const before = Date.now();
        coordinator.enqueue(snapshot);
        const after = Date.now();
        expect(after - before).toBeLessThan(100);
        resolver();
      });
  });

  it('offline enqueue reports Offline', async () => {
    const { coordinator, connectivity, local, remote } = makeCoordinator();
    (connectivity as Record<string, unknown>).isOnline = vi
      .fn()
      .mockReturnValue(false);

    const campaign = {
      ownerId: 'user:test',
      saveId: 'test-id',
      slot: 'primary' as const,
      id: 'test-id',
      createdAt: 0,
      updatedAt: 0,
      lastSyncedRevision: null,
      lastSyncedChecksum: null,
    };
    (local as Record<string, unknown>).getPrimaryCampaign = vi
      .fn()
      .mockResolvedValue(campaign);
    (local as Record<string, unknown>).loadLatest = vi
      .fn()
      .mockResolvedValue(null);

    await coordinator.activate({
      userId: 'user-1',
      email: 'test@example.com',
    });

    const snapshot = createWorld(42);
    coordinator.enqueue(snapshot);

    expect(coordinator.getState().status).toBe('offline');
  });

  it('hasUnsyncedChanges detects stale checksum', async () => {
    const { coordinator, local } = makeCoordinator();
    const snapshot = createWorld(42);
    const checksum = await sha256(snapshot);
    const campaign = {
      ownerId: 'user:test',
      saveId: 'test-id',
      slot: 'primary' as const,
      id: 'test-id',
      createdAt: 0,
      updatedAt: 0,
      lastSyncedRevision: 0,
      lastSyncedChecksum: 'different-checksum',
    };
    (local as Record<string, unknown>).getPrimaryCampaign = vi
      .fn()
      .mockResolvedValue(campaign);
    (local as Record<string, unknown>).loadLatest = vi
      .fn()
      .mockResolvedValue(snapshot);

    await coordinator.activate({
      userId: 'user-1',
      email: 'test@example.com',
    });

    expect(await coordinator.hasUnsyncedChanges()).toBe(true);
  });

  it('dispose removes connectivity listeners', () => {
    const { coordinator, connectivity } = makeCoordinator();
    const cleanup = vi.fn();
    (connectivity as Record<string, unknown>).subscribe = vi
      .fn()
      .mockReturnValue(cleanup);

    coordinator.activate(null);
    coordinator.dispose();

    expect(cleanup).toHaveBeenCalled();
  });
});
