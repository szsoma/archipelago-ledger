import type { WorldState } from '@archipelago/simulation';

export interface SaveCandidate {
  saveId: string;
  revision: number;
  checksum: string;
  snapshot: WorldState;
  modifiedAt: number;
}

export type ReconciliationDecision =
  | { kind: 'upload-local'; local: SaveCandidate }
  | { kind: 'download-remote'; remote: SaveCandidate }
  | { kind: 'already-synced'; candidate: SaveCandidate }
  | {
      kind: 'conflict';
      reason: 'different-campaigns' | 'divergent-revision';
      local: SaveCandidate;
      remote: SaveCandidate;
    };

function isUntouchedStarter(snapshot: WorldState): boolean {
  return snapshot.revision === 0 && snapshot.commandJournal.length === 0;
}

export function reconcileSaves(
  local: SaveCandidate | null,
  remote: SaveCandidate | null,
): ReconciliationDecision | null {
  if (!local && !remote) return null;

  if (local && !remote) {
    return { kind: 'upload-local', local };
  }

  if (!local && remote) {
    return { kind: 'download-remote', remote };
  }

  if (!local || !remote) return null;

  if (local.checksum === remote.checksum) {
    return { kind: 'already-synced', candidate: local };
  }

  if (local.saveId === remote.saveId) {
    if (local.revision === remote.revision) {
      return {
        kind: 'conflict',
        reason: 'divergent-revision',
        local,
        remote,
      };
    }
    if (local.revision > remote.revision) {
      return { kind: 'upload-local', local };
    }
    return { kind: 'download-remote', remote };
  }

  if (isUntouchedStarter(local.snapshot)) {
    return { kind: 'download-remote', remote };
  }

  return {
    kind: 'conflict',
    reason: 'different-campaigns',
    local,
    remote,
  };
}
