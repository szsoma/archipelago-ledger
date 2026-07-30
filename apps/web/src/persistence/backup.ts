import { parseSnapshot, type WorldState } from '@archipelago/simulation';
import { z } from 'zod';
import type { CampaignRef } from './save-identity';
import { sha256, type SaveRepository } from './save-repository';

const BackupEnvelopeSchema = z.object({
  format: z.literal('archipelago-ledger-backup'),
  version: z.literal(1),
  checksum: z.string().regex(/^[a-f0-9]{64}$/),
  snapshot: z.unknown(),
});

export async function exportLatestBackup(
  repository: SaveRepository,
  campaign: CampaignRef,
): Promise<Blob> {
  const snapshot = await repository.loadLatest(campaign);
  if (!snapshot) throw new Error('No save exists to export');
  return exportSnapshotBackup(snapshot);
}

export async function exportSnapshotBackup(
  snapshot: WorldState,
): Promise<Blob> {
  return new Blob(
    [
      JSON.stringify({
        format: 'archipelago-ledger-backup',
        version: 1,
        checksum: await sha256(snapshot),
        snapshot,
      }),
    ],
    { type: 'application/json' },
  );
}

export async function parseBackup(blob: Blob): Promise<WorldState> {
  const envelope = BackupEnvelopeSchema.parse(
    JSON.parse(await blob.text()) as unknown,
  );
  const snapshot = parseSnapshot(envelope.snapshot);
  if ((await sha256(snapshot)) !== envelope.checksum) {
    throw new Error('Backup checksum mismatch');
  }
  return snapshot;
}
