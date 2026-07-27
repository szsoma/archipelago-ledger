import type { WorldState } from '@archipelago/simulation';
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
  constructor(private readonly database: GameDatabase) {}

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

  async listAutosaves(): Promise<SaveRecord[]> {
    return (
      await this.database.saves.where('kind').equals('autosave').toArray()
    ).sort(
      (left, right) =>
        right.revision - left.revision || right.createdAt - left.createdAt,
    );
  }

  async loadLatest(): Promise<WorldState | null> {
    const autosave = (await this.listAutosaves())[0];
    const suspend = await this.database.saves.get('suspend');
    const record =
      !autosave ||
      (suspend &&
        (suspend.revision > autosave.revision ||
          (suspend.revision === autosave.revision &&
            suspend.createdAt > autosave.createdAt)))
        ? suspend
        : autosave;
    if (!record) return null;
    if ((await sha256(record.snapshot)) !== record.checksum) {
      throw new Error(`Save checksum mismatch for ${record.id}`);
    }
    return structuredClone(record.snapshot);
  }

  async clearAll(): Promise<void> {
    await this.database.saves.clear();
  }
}
