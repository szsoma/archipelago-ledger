import { parseSnapshot, type WorldState } from '@archipelago/simulation';
import type { GameDatabase, SaveRecord } from './database';
import type { CampaignRecord, CampaignRef, GuestOwnerId, OwnerId, RecoveryRecord, UserOwnerId } from './save-identity';

const MAX_AUTOSAVES = 10;

export async function sha256(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export class SaveRepository {
  readonly database: GameDatabase;

  constructor(database: GameDatabase) {
    this.database = database;
  }

  async getOrCreateGuestCampaign(): Promise<CampaignRecord> {
    const setting = await this.database.settings.get('guestOwnerId');
    if (setting) {
      const primary = await this.database.campaigns
        .where('[ownerId+slot]')
        .equals([setting.value, 'primary'])
        .first();
      if (primary) return primary;
    }
    const guestOwnerId = (setting?.value ??
      `guest:${crypto.randomUUID()}`) as GuestOwnerId;
    if (!setting) {
      await this.database.settings.put({
        key: 'guestOwnerId',
        value: guestOwnerId,
      });
    }
    return this.createCampaign(guestOwnerId);
  }

  async getPrimaryCampaign(
    ownerId: OwnerId,
  ): Promise<CampaignRecord | null> {
    return (
      (await this.database.campaigns
        .where('[ownerId+slot]')
        .equals([ownerId, 'primary'])
        .first()) ?? null
    );
  }

  async createCampaign(
    ownerId: OwnerId,
    saveId?: string,
  ): Promise<CampaignRecord> {
    const id = saveId ?? crypto.randomUUID();
    const now = Date.now();
    const record: CampaignRecord = {
      id,
      ownerId,
      saveId: id,
      slot: 'primary',
      createdAt: now,
      updatedAt: now,
      lastSyncedRevision: null,
      lastSyncedChecksum: null,
    };
    await this.database.campaigns.add(record);
    return record;
  }

  async claimCampaign(
    campaign: CampaignRef,
    userOwnerId: UserOwnerId,
  ): Promise<CampaignRecord> {
    return this.database.transaction(
      'rw',
      [this.database.saves, this.database.campaigns],
      async () => {
        const saves = await this.database.saves
          .where('[ownerId+saveId]')
          .equals([campaign.ownerId, campaign.saveId])
          .toArray();
        const migrated = saves.map((save) => ({
          ...save,
          id: save.id.replace(
            `${campaign.ownerId}:${campaign.saveId}`,
            `${userOwnerId}:${campaign.saveId}`,
          ),
          ownerId: userOwnerId as OwnerId,
        }));
        await this.database.saves.bulkDelete(saves.map((s) => s.id));
        await this.database.saves.bulkAdd(migrated);

        await this.database.campaigns.delete(campaign.saveId);
        const record: CampaignRecord = {
          id: campaign.saveId,
          ownerId: userOwnerId,
          saveId: campaign.saveId,
          slot: 'primary',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          lastSyncedRevision: null,
          lastSyncedChecksum: null,
        };
        await this.database.campaigns.add(record);
        return record;
      },
    );
  }

  async persist(
    campaign: CampaignRef,
    snapshot: WorldState,
  ): Promise<void> {
    const checksum = await sha256(snapshot);
    const createdAt = Date.now();
    const autosave: SaveRecord = {
      id: `${campaign.ownerId}:${campaign.saveId}:autosave:${snapshot.revision}:${crypto.randomUUID()}`,
      ownerId: campaign.ownerId,
      saveId: campaign.saveId,
      kind: 'autosave',
      revision: snapshot.revision,
      createdAt,
      complete: 1,
      checksum,
      snapshot: structuredClone(snapshot),
    };
    const suspend: SaveRecord = {
      id: `${campaign.ownerId}:${campaign.saveId}:suspend`,
      ownerId: campaign.ownerId,
      saveId: campaign.saveId,
      kind: 'suspend',
      revision: snapshot.revision,
      createdAt,
      complete: 1,
      checksum,
      snapshot: structuredClone(snapshot),
    };

    await this.database.transaction('rw', this.database.saves, async () => {
      await this.database.saves.add(autosave);
      await this.database.saves.put(suspend);
      const saves = (
        await this.database.saves
          .where('[ownerId+saveId]')
          .equals([campaign.ownerId, campaign.saveId])
          .and((record) => record.kind === 'autosave')
          .toArray()
      ).sort(
        (left, right) =>
          right.revision - left.revision || right.createdAt - left.createdAt,
      );
      const expired = saves.slice(MAX_AUTOSAVES).map((save) => save.id);
      if (expired.length > 0) {
        await this.database.saves.bulkDelete(expired);
      }
    });

    await this.database.campaigns.update(campaign.saveId, {
      updatedAt: createdAt,
    });
  }

  async listAutosaves(campaign: CampaignRef): Promise<SaveRecord[]> {
    return (
      await this.database.saves
        .where('[ownerId+saveId]')
        .equals([campaign.ownerId, campaign.saveId])
        .and((record) => record.kind === 'autosave')
        .toArray()
    ).sort(
      (left, right) =>
        right.revision - left.revision || right.createdAt - left.createdAt,
    );
  }

  async loadLatest(campaign: CampaignRef): Promise<WorldState | null> {
    const candidates = [
      ...(await this.database.saves
        .where('[ownerId+saveId]')
        .equals([campaign.ownerId, campaign.saveId])
        .and((record) => record.kind === 'autosave')
        .toArray()),
      ...(await this.database.saves
        .where('[ownerId+saveId]')
        .equals([campaign.ownerId, campaign.saveId])
        .and((record) => record.kind === 'suspend')
        .toArray()),
    ].sort(
      (left, right) =>
        right.revision - left.revision || right.createdAt - left.createdAt,
    );

    let checksumFailure: Error | null = null;
    for (const record of candidates) {
      if ((await sha256(record.snapshot)) !== record.checksum) {
        checksumFailure = new Error(`Save checksum mismatch for ${record.id}`);
        continue;
      }
      try {
        return parseSnapshot(structuredClone(record.snapshot));
      } catch (error) {
        checksumFailure =
          error instanceof Error ? error : new Error('Save validation failed');
      }
    }

    if (checksumFailure && candidates.length > 0) throw checksumFailure;
    return null;
  }

  async replaceCampaign(
    campaign: CampaignRef,
    nextSaveId: string,
    snapshot: WorldState,
    sync: { revision: number; checksum: string } | null,
  ): Promise<CampaignRecord> {
    const checksum = await sha256(snapshot);
    const createdAt = Date.now();
    const autosave: SaveRecord = {
      id: `${campaign.ownerId}:${nextSaveId}:autosave:${snapshot.revision}:${crypto.randomUUID()}`,
      ownerId: campaign.ownerId,
      saveId: nextSaveId,
      kind: 'autosave',
      revision: snapshot.revision,
      createdAt,
      complete: 1,
      checksum,
      snapshot: structuredClone(snapshot),
    };
    const suspend: SaveRecord = {
      id: `${campaign.ownerId}:${nextSaveId}:suspend`,
      ownerId: campaign.ownerId,
      saveId: nextSaveId,
      kind: 'suspend',
      revision: snapshot.revision,
      createdAt,
      complete: 1,
      checksum,
      snapshot: structuredClone(snapshot),
    };

    return this.database.transaction(
      'rw',
      [this.database.saves, this.database.campaigns],
      async () => {
        await this.database.saves
          .where('[ownerId+saveId]')
          .equals([campaign.ownerId, campaign.saveId])
          .delete();

        await this.database.campaigns.delete(campaign.saveId);

        await this.database.saves.bulkAdd([autosave, suspend]);

        const record: CampaignRecord = {
          id: nextSaveId,
          ownerId: campaign.ownerId,
          saveId: nextSaveId,
          slot: 'primary',
          createdAt,
          updatedAt: createdAt,
          lastSyncedRevision: sync?.revision ?? null,
          lastSyncedChecksum: sync?.checksum ?? null,
        };
        await this.database.campaigns.add(record);
        return record;
      },
    );
  }

  async markSynced(
    campaign: CampaignRef,
    revision: number,
    checksum: string,
  ): Promise<void> {
    await this.database.campaigns.update(campaign.saveId, {
      lastSyncedRevision: revision,
      lastSyncedChecksum: checksum,
    });
  }

  async archiveRecovery(
    ownerId: OwnerId,
    source: RecoveryRecord['source'],
    saveId: string,
    snapshot: WorldState,
  ): Promise<RecoveryRecord> {
    const record: RecoveryRecord = {
      id: crypto.randomUUID(),
      ownerId,
      saveId,
      source,
      revision: snapshot.revision,
      createdAt: Date.now(),
      checksum: await sha256(snapshot),
      snapshot: structuredClone(snapshot),
    };
    await this.database.recoveries.add(record);
    return record;
  }

  async listRecoveries(ownerId: OwnerId): Promise<RecoveryRecord[]> {
    return (
      await this.database.recoveries
        .where('ownerId')
        .equals(ownerId)
        .toArray()
    ).sort((left, right) => right.createdAt - left.createdAt);
  }

  async getRecovery(id: string): Promise<RecoveryRecord | null> {
    return (await this.database.recoveries.get(id)) ?? null;
  }

  async deleteRecovery(id: string): Promise<void> {
    await this.database.recoveries.delete(id);
  }

  async clearCampaign(campaign: CampaignRef): Promise<void> {
    await this.database.transaction(
      'rw',
      [this.database.saves, this.database.campaigns],
      async () => {
        await this.database.saves
          .where('[ownerId+saveId]')
          .equals([campaign.ownerId, campaign.saveId])
          .delete();
        await this.database.campaigns.delete(campaign.saveId);
      },
    );
  }
}
