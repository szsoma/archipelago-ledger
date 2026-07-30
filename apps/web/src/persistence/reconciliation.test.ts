import { createWorld } from '@archipelago/simulation';
import { describe, expect, it } from 'vitest';
import { reconcileSaves, type SaveCandidate } from './reconciliation';

function makeLocal(opts: {
  saveId?: string;
  revision?: number;
  checksum?: string;
  seed?: number;
  withCommands?: boolean;
}): SaveCandidate {
  const snapshot = createWorld(opts.seed ?? 1);
  snapshot.revision = opts.revision ?? 0;
  if (opts.withCommands) {
    snapshot.commandJournal = [
      {
        commandType: 'TRADE' as const,
        revision: 0,
        hour: 0,
        commandJson: '{}',
      },
    ];
  }
  return {
    saveId: opts.saveId ?? 'local-aaaa',
    revision: snapshot.revision,
    checksum: opts.checksum ?? 'a'.repeat(64),
    snapshot,
    modifiedAt: 1000,
  };
}

function makeRemote(opts: {
  saveId?: string;
  revision?: number;
  checksum?: string;
  seed?: number;
}): SaveCandidate {
  const snapshot = createWorld(opts.seed ?? 2);
  snapshot.revision = opts.revision ?? 0;
  return {
    saveId: opts.saveId ?? 'cloud-bbbb',
    revision: snapshot.revision,
    checksum: opts.checksum ?? 'b'.repeat(64),
    snapshot,
    modifiedAt: 2000,
  };
}

describe('reconcileSaves', () => {
  it('returns null when both are null', () => {
    expect(reconcileSaves(null, null)).toBeNull();
  });

  it('uploads local when remote is null', () => {
    const local = makeLocal({ revision: 5 });
    const result = reconcileSaves(local, null);
    expect(result?.kind).toBe('upload-local');
  });

  it('downloads remote when local is null', () => {
    const remote = makeRemote({ revision: 3 });
    const result = reconcileSaves(null, remote);
    expect(result?.kind).toBe('download-remote');
  });

  it('records already-synced when checksums match', () => {
    const checksum = 's'.repeat(64);
    const local = makeLocal({ saveId: 'same-id', checksum });
    const remote = makeRemote({ saveId: 'same-id', checksum });
    const result = reconcileSaves(local, remote);
    expect(result?.kind).toBe('already-synced');
  });

  it('uploads local when same saveId and local has higher revision', () => {
    const local = makeLocal({ saveId: 'same-id', revision: 4 });
    const remote = makeRemote({ saveId: 'same-id', revision: 3 });
    const result = reconcileSaves(local, remote);
    expect(result?.kind).toBe('upload-local');
  });

  it('downloads remote when same saveId and remote has higher revision', () => {
    const local = makeLocal({ saveId: 'same-id', revision: 3 });
    const remote = makeRemote({ saveId: 'same-id', revision: 4 });
    const result = reconcileSaves(local, remote);
    expect(result?.kind).toBe('download-remote');
  });

  it('loads cloud when local is untouched starter with different saveId', () => {
    const local = makeLocal({
      saveId: 'local-aaaa',
      revision: 0,
      withCommands: false,
    });
    const remote = makeRemote({ saveId: 'cloud-bbbb', revision: 5 });
    const result = reconcileSaves(local, remote);
    expect(result?.kind).toBe('download-remote');
  });

  it('conflicts when both are played with different saveId', () => {
    const local = makeLocal({
      saveId: 'local-aaaa',
      revision: 3,
      withCommands: true,
    });
    const remote = makeRemote({ saveId: 'cloud-bbbb', revision: 2 });
    const result = reconcileSaves(local, remote);
    expect(result?.kind).toBe('conflict');
    if (result?.kind === 'conflict') {
      expect(result.reason).toBe('different-campaigns');
    }
  });

  it('conflicts when same saveId, same revision, different checksum', () => {
    const local = makeLocal({
      saveId: 'same-id',
      revision: 3,
      checksum: 'a'.repeat(64),
    });
    const remote = makeRemote({
      saveId: 'same-id',
      revision: 3,
      checksum: 'b'.repeat(64),
    });
    const result = reconcileSaves(local, remote);
    expect(result?.kind).toBe('conflict');
    if (result?.kind === 'conflict') {
      expect(result.reason).toBe('divergent-revision');
    }
  });
});
