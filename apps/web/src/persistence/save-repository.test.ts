// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { createWorld } from '@archipelago/simulation';
import { afterEach, describe, expect, it } from 'vitest';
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
    const campaign = await repository.getOrCreateGuestCampaign();

    for (let revision = 0; revision < 11; revision += 1) {
      const state = createWorld(42);
      state.revision = revision;
      await repository.persist(campaign, state);
    }

    const saves = await repository.listAutosaves(campaign);
    expect(saves).toHaveLength(10);
    expect(saves.map((save) => save.revision)).toEqual([
      10, 9, 8, 7, 6, 5, 4, 3, 2, 1,
    ]);
    expect((await repository.loadLatest(campaign))?.revision).toBe(10);
  });

  it('persist writes autosave and suspend records in one pass', async () => {
    database = createGameDatabase(`persist-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const campaign = await repository.getOrCreateGuestCampaign();
    const state = createWorld(31);
    state.revision = 3;

    await repository.persist(campaign, state);

    expect((await repository.loadLatest(campaign))?.revision).toBe(3);
    const saves = await database.saves
      .where('[ownerId+saveId]')
      .equals([campaign.ownerId, campaign.saveId])
      .and((record) => record.kind === 'suspend')
      .toArray();
    const suspend = saves[0];
    expect(suspend?.revision).toBe(3);
    expect(suspend?.checksum).toHaveLength(64);
    const autosaves = await repository.listAutosaves(campaign);
    expect(autosaves).toHaveLength(1);
    expect(autosaves[0]?.revision).toBe(3);
  });

  it('falls back to the newest valid snapshot when the latest is corrupt', async () => {
    database = createGameDatabase(`fallback-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const campaign = await repository.getOrCreateGuestCampaign();
    const older = createWorld(42);
    const newest = createWorld(42);
    newest.revision = 1;
    await repository.persist(campaign, older);
    await repository.persist(campaign, newest);

    const latest = (await repository.listAutosaves(campaign))[0];
    if (!latest) throw new Error('Expected latest autosave');
    await database.saves.update(latest.id, { checksum: '0'.repeat(64) });
    const suspend = await database.saves
      .where('[ownerId+saveId]')
      .equals([campaign.ownerId, campaign.saveId])
      .and((record) => record.kind === 'suspend')
      .first();
    if (suspend) {
      await database.saves.update(suspend.id, { checksum: '0'.repeat(64) });
    }

    expect((await repository.loadLatest(campaign))?.revision).toBe(0);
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

  it('never loads one owner campaign through another owner reference', async () => {
    database = createGameDatabase(`isolation-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const guest = await repository.getOrCreateGuestCampaign();
    const user = await repository.createCampaign(
      'user:11111111-1111-1111-1111-111111111111',
    );
    const guestState = createWorld(1);
    const userState = createWorld(2);
    userState.revision = 8;

    await repository.persist(guest, guestState);
    await repository.persist(user, userState);

    expect((await repository.loadLatest(guest))?.seed).toBe(1);
    expect((await repository.loadLatest(user))?.seed).toBe(2);
  });

  it('claims a guest campaign without changing its save id', async () => {
    database = createGameDatabase(`claim-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const guest = await repository.getOrCreateGuestCampaign();
    await repository.persist(guest, createWorld(3));
    const claimed = await repository.claimCampaign(
      guest,
      'user:11111111-1111-1111-1111-111111111111',
    );

    expect(claimed.saveId).toBe(guest.saveId);
    expect(
      await repository.getPrimaryCampaign(guest.ownerId),
    ).toBeNull();
    expect((await repository.loadLatest(claimed))?.seed).toBe(3);
  });

  it('archives and explicitly removes an unselected conflict branch', async () => {
    database = createGameDatabase(`recovery-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const guest = await repository.getOrCreateGuestCampaign();
    const snapshot = createWorld(9);
    const recovery = await repository.archiveRecovery(
      guest.ownerId,
      'cloud',
      guest.saveId,
      snapshot,
    );

    expect(await repository.listRecoveries(guest.ownerId)).toHaveLength(1);
    await repository.deleteRecovery(recovery.id);
    expect(await repository.listRecoveries(guest.ownerId)).toEqual([]);
  });
});
