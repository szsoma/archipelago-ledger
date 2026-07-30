import type { WorldState } from '@archipelago/simulation';
import Dexie, { type EntityTable } from 'dexie';
import type { AppSetting, CampaignRecord, GuestOwnerId, OwnerId, RecoveryRecord } from './save-identity';

export interface SaveRecord {
  id: string;
  ownerId: OwnerId;
  saveId: string;
  kind: 'autosave' | 'suspend';
  revision: number;
  createdAt: number;
  complete: 1;
  checksum: string;
  snapshot: WorldState;
}

export class GameDatabase extends Dexie {
  saves!: EntityTable<SaveRecord, 'id'>;
  campaigns!: EntityTable<CampaignRecord, 'id'>;
  recoveries!: EntityTable<RecoveryRecord, 'id'>;
  settings!: EntityTable<AppSetting, 'key'>;

  constructor(name = 'archipelago-ledger') {
    super(name);

    this.version(1).stores({
      saves: 'id, kind, revision, createdAt, complete',
    });

    this.version(2)
      .stores({
        saves:
          'id,[ownerId+saveId],[ownerId+saveId+kind],ownerId,saveId,kind,revision,createdAt,complete',
        campaigns: 'id,&[ownerId+slot],ownerId,saveId,updatedAt',
        recoveries: 'id,ownerId,saveId,revision,createdAt',
        settings: 'key',
      })
      .upgrade(async (transaction) => {
        const saves = await transaction.table<SaveRecord>('saves').toArray();
        if (saves.length === 0) return;

        const guestOwnerId = `guest:${crypto.randomUUID()}` as GuestOwnerId;
        const saveId = crypto.randomUUID();
        const now = Math.max(...saves.map((save) => save.createdAt), Date.now());
        const migrated = saves.map((save) => ({
          ...save,
          id:
            save.kind === 'suspend'
              ? `${guestOwnerId}:${saveId}:suspend`
              : `${guestOwnerId}:${saveId}:${save.id}`,
          ownerId: guestOwnerId,
          saveId,
        }));

        await transaction.table('saves').clear();
        await transaction.table('saves').bulkAdd(migrated);
        await transaction.table('settings').add({
          key: 'guestOwnerId',
          value: guestOwnerId,
        });
        await transaction.table('campaigns').add({
          id: saveId,
          ownerId: guestOwnerId,
          saveId,
          slot: 'primary',
          createdAt: now,
          updatedAt: now,
          lastSyncedRevision: null,
          lastSyncedChecksum: null,
        });
      });
  }
}

export const createGameDatabase = (name?: string): GameDatabase =>
  new GameDatabase(name);
