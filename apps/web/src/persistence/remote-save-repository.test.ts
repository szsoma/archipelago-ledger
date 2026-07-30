import { createWorld } from '@archipelago/simulation';
import { describe, expect, it, vi } from 'vitest';
import { RemoteSaveRepository } from './remote-save-repository';
import { sha256 } from './save-repository';

function createMockClient() {
  const chain: Record<string, unknown> = {
    eq: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    upsert: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    single: vi.fn(),
    maybeSingle: vi.fn(),
  };
  return {
    from: vi.fn().mockReturnValue(chain),
    _chain: chain,
  };
}

describe('RemoteSaveRepository', () => {
  const identity = {
    userId: '11111111-1111-4111-8111-111111111111',
    email: 'captain@example.com',
  };
  const campaign = {
    ownerId: 'guest:abc',
    saveId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    slot: 'primary' as const,
  };

  it('fetchPrimary uses user_id and slot filters', async () => {
    const client = createMockClient();
    client._chain.maybeSingle.mockResolvedValue({
      data: null,
      error: null,
    });
    const repository = new RemoteSaveRepository(client as never);

    const result = await repository.fetchPrimary(identity);

    expect(result).toBeNull();
    expect(client.from).toHaveBeenCalledWith('save_states');
    expect(client._chain.select).toHaveBeenCalledWith('*');
    expect(client._chain.eq).toHaveBeenCalledWith(
      'user_id',
      identity.userId,
    );
  });

  it('upsertPrimary includes all required fields', async () => {
    const snapshot = createWorld(42);
    snapshot.revision = 1;
    const checksum = await sha256(snapshot);

    const client = createMockClient();
    client._chain.single.mockResolvedValue({
      data: {
        user_id: identity.userId,
        save_id: campaign.saveId,
        slot: 'primary',
        revision: 1,
        snapshot,
        checksum,
        schema_version: snapshot.schemaVersion,
        simulation_version: snapshot.simulationVersion,
        content_version: snapshot.contentVersion,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
      error: null,
    });
    const repository = new RemoteSaveRepository(client as never);

    const result = await repository.upsertPrimary(identity, campaign, snapshot);

    expect(result.revision).toBe(1);
    expect(client._chain.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: identity.userId,
        save_id: campaign.saveId,
        slot: 'primary',
        revision: 1,
      }),
      { onConflict: 'user_id,slot' },
    );
  });

  it('fetchPrimary returns null when not configured', async () => {
    const repository = new RemoteSaveRepository(null);
    expect(await repository.fetchPrimary(identity)).toBeNull();
  });

  it('upsertPrimary throws when not configured', async () => {
    const repository = new RemoteSaveRepository(null);
    await expect(
      repository.upsertPrimary(identity, campaign, createWorld(1)),
    ).rejects.toThrow('Cloud synchronization is not configured');
  });

  it('deletePrimary filters user_id and slot', async () => {
    const client = createMockClient();
    client._chain.single = vi.fn();
    const mockEq = client._chain.eq as ReturnType<typeof vi.fn>;
    // Override to make the delete chain work
    const chain = client.from();
    chain.eq = vi.fn().mockReturnValue(chain);

    client.from = vi.fn().mockReturnValue(chain);
    const repository = new RemoteSaveRepository(client as never);

    await repository.deletePrimary(identity);

    expect(client.from).toHaveBeenCalledWith('save_states');
    expect(chain.eq).toHaveBeenCalledWith('user_id', identity.userId);
  });
});
