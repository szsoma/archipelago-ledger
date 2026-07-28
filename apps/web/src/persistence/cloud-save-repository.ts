import type { WorldState } from '@archipelago/simulation';
import {
  deleteRemoteSave,
  fetchRemoteSave,
  upsertRemoteSave,
} from './supabase';
import type { SaveRepository } from './save-repository';
import { sha256 } from './save-repository';

export interface HybridSaveRepository extends SaveRepository {
  syncToCloud(slot?: string): Promise<void>;
  loadFromCloud(slot?: string): Promise<WorldState | null>;
  clearCloud(slot?: string): Promise<void>;
}

export function createHybridSaveRepository(
  local: SaveRepository,
): HybridSaveRepository {
  return {
    database: local.database,
    saveAutosave: (snapshot) => local.saveAutosave(snapshot),
    saveSuspend: (snapshot) => local.saveSuspend(snapshot),
    listAutosaves: () => local.listAutosaves(),
    loadLatest: () => local.loadLatest(),
    clearAll: () => local.clearAll(),

    async syncToCloud(slot = 'autosave'): Promise<void> {
      const snapshot = await local.loadLatest();
      if (!snapshot) return;
      await upsertRemoteSave(snapshot, await sha256(snapshot), slot);
    },

    async loadFromCloud(slot = 'autosave'): Promise<WorldState | null> {
      const remote = await fetchRemoteSave(slot);
      if (!remote) return null;
      if ((await sha256(remote.snapshot)) !== remote.checksum) {
        throw new Error('Cloud save checksum mismatch');
      }
      return remote.snapshot;
    },

    async clearCloud(slot = 'autosave'): Promise<void> {
      await deleteRemoteSave(slot);
    },
  };
}
