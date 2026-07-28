import { parseSnapshot, type WorldState } from '@archipelago/simulation';
import type { GameDatabase, SaveRecord } from './database';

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

  async saveAutosave(snapshot: WorldState): Promise<void> {
    const record: SaveRecord = {
      id: `autosave-${snapshot.revision}-${crypto.randomUUID()}`,
      kind: 'autosave',
      revision: snapshot.revision,
      createdAt: Date.now(),
      complete: 1,
      checksum: await sha256(snapshot),
      snapshot: structuredClone(snapshot),
    };

    await this.database.transaction('rw', this.database.saves, async () => {
      await this.database.saves.add(record);
      const saves = (
        await this.database.saves.where('kind').equals('autosave').toArray()
      ).sort(
        (left, right) =>
          right.revision - left.revision || right.createdAt - left.createdAt,
      );
      const expired = saves.slice(MAX_AUTOSAVES).map((save) => save.id);
      if (expired.length > 0) {
        await this.database.saves.bulkDelete(expired);
      }
    });
  }

  async saveSuspend(snapshot: WorldState): Promise<void> {
    await this.database.saves.put({
      id: 'suspend',
      kind: 'suspend',
      revision: snapshot.revision,
      createdAt: Date.now(),
      complete: 1,
      checksum: await sha256(snapshot),
      snapshot: structuredClone(snapshot),
    });
  }

  async persist(snapshot: WorldState): Promise<void> {
    const checksum = await sha256(snapshot);
    const createdAt = Date.now();
    const autosave: SaveRecord = {
      id: `autosave-${snapshot.revision}-${crypto.randomUUID()}`,
      kind: 'autosave',
      revision: snapshot.revision,
      createdAt,
      complete: 1,
      checksum,
      snapshot: structuredClone(snapshot),
    };
    const suspend: SaveRecord = {
      id: 'suspend',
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
        await this.database.saves.where('kind').equals('autosave').toArray()
      ).sort(
        (left, right) =>
          right.revision - left.revision || right.createdAt - left.createdAt,
      );
      const expired = saves.slice(MAX_AUTOSAVES).map((save) => save.id);
      if (expired.length > 0) {
        await this.database.saves.bulkDelete(expired);
      }
    });
  }

  async listAutosaves(): Promise<SaveRecord[]> {
    return (
      await this.database.saves.where('kind').equals('autosave').toArray()
    ).sort(
      (left, right) =>
        right.revision - left.revision || right.createdAt - left.createdAt,
    );
  }

  async loadLatest(): Promise<WorldState | null> {
    const candidates = [
      ...(await this.listAutosaves()),
      ...(await this.database.saves.where('kind').equals('suspend').toArray()),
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

  async clearAll(): Promise<void> {
    await this.database.saves.clear();
  }
}
