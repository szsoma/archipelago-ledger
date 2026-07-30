import { parseSnapshot, type WorldState } from '@archipelago/simulation';
import { z } from 'zod';

export interface RemoteSave {
  userId: string;
  saveId: string;
  slot: 'primary';
  revision: number;
  snapshot: WorldState;
  checksum: string;
  schemaVersion: number;
  simulationVersion: string;
  contentVersion: string;
  createdAt: string;
  updatedAt: string;
}

const RowSchema = z.object({
  user_id: z.string().uuid(),
  save_id: z.string().uuid(),
  slot: z.string(),
  revision: z.number().int().min(0),
  snapshot: z.unknown(),
  checksum: z.string(),
  schema_version: z.number(),
  simulation_version: z.string(),
  content_version: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

export class RemoteSaveValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RemoteSaveValidationError';
  }
}

export async function validateRemoteRow(
  row: unknown,
  sha256: (value: unknown) => Promise<string>,
): Promise<RemoteSave> {
  const parsed = RowSchema.parse(row);
  const snapshot = parseSnapshot(parsed.snapshot);

  if (parsed.revision !== snapshot.revision) {
    throw new RemoteSaveValidationError(
      `Revision mismatch: row=${parsed.revision} snapshot=${snapshot.revision}`,
    );
  }
  if (parsed.schema_version !== snapshot.schemaVersion) {
    throw new RemoteSaveValidationError(
      `Schema version mismatch: row=${parsed.schema_version} snapshot=${snapshot.schemaVersion}`,
    );
  }
  if (parsed.simulation_version !== snapshot.simulationVersion) {
    throw new RemoteSaveValidationError(
      `Simulation version mismatch`,
    );
  }
  if (parsed.content_version !== snapshot.contentVersion) {
    throw new RemoteSaveValidationError(
      `Content version mismatch`,
    );
  }

  const computed = await sha256(snapshot);
  if (computed !== parsed.checksum) {
    throw new RemoteSaveValidationError(
      `Checksum mismatch: stored=${parsed.checksum} computed=${computed}`,
    );
  }

  return {
    userId: parsed.user_id,
    saveId: parsed.save_id,
    slot: 'primary',
    revision: parsed.revision,
    snapshot,
    checksum: parsed.checksum,
    schemaVersion: parsed.schema_version,
    simulationVersion: parsed.simulation_version,
    contentVersion: parsed.content_version,
    createdAt: parsed.created_at,
    updatedAt: parsed.updated_at,
  };
}
