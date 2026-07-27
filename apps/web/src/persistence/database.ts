import type { WorldState } from '@archipelago/simulation';
import Dexie, { type EntityTable } from 'dexie';

export interface SaveRecord {
  id: string;
  kind: 'autosave' | 'suspend';
  revision: number;
  createdAt: number;
  complete: 1;
  checksum: string;
  snapshot: WorldState;
}

export class GameDatabase extends Dexie {
  saves!: EntityTable<SaveRecord, 'id'>;

  constructor(name = 'archipelago-ledger') {
    super(name);
    this.version(1).stores({
      saves: 'id, kind, revision, createdAt, complete',
    });
  }
}

export const createGameDatabase = (name?: string): GameDatabase =>
  new GameDatabase(name);
