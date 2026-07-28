import type { WorldState } from '@archipelago/simulation';
import type { SaveRepository } from './save-repository';
import { sha256 } from './save-repository';
import {
  deleteRemoteSave,
  fetchRemoteSave,
  upsertRemoteSave,
} from './supabase';

export interface HybridSaveRepository extends SaveRepository {
  syncToCloud(snapshot: WorldState): Promise<void>;
  loadFromCloud(slot?: string): Promise<WorldState | null>;
  clearCloud(slot?: string): Promise<void>;
}

export function createHybridSaveRepository(
  local: SaveRepository,
): HybridSaveRepository {
  let lastSyncedChecksum: string | null = null;

  return {
    database: local.database,
    saveAutosave: (snapshot) => local.saveAutosave(snapshot),
    saveSuspend: (snapshot) => local.saveSuspend(snapshot),
    persist: (snapshot) => local.persist(snapshot),
    listAutosaves: () => local.listAutosaves(),
    loadLatest: () => local.loadLatest(),
    clearAll: () => local.clearAll(),

    async syncToCloud(snapshot) {
      const checksum = await sha256(snapshot);
      if (checksum === lastSyncedChecksum) return;
      await upsertRemoteSave(snapshot, checksum, 'autosave');
      lastSyncedChecksum = checksum;
    },

    async loadFromCloud(slot = 'autosave') {
      const remote = await fetchRemoteSave(slot);
      if (!remote) return null;
      if ((await sha256(remote.snapshot)) !== remote.checksum) {
        throw new Error('Cloud save checksum mismatch');
      }
      await local.persist(remote.snapshot);
      lastSyncedChecksum = remote.checksum;
      return remote.snapshot;
    },

    async clearCloud(slot = 'autosave') {
      await deleteRemoteSave(slot);
      lastSyncedChecksum = null;
    },
  };
}
