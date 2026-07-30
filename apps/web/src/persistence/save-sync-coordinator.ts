import type { WorldState } from '@archipelago/simulation';
import type { UserIdentity } from '../auth/auth-types';
import { BrowserConnectivity } from './connectivity';
import { reconcileSaves, type ReconciliationDecision, type SaveCandidate } from './reconciliation';
import { RemoteSaveRepository } from './remote-save-repository';
import type { CampaignRecord, CampaignRef, OwnerId, RecoveryRecord } from './save-identity';
import { toUserOwnerId } from './save-identity';
import { SaveRepository, sha256 } from './save-repository';

export type SyncState =
  | { status: 'saved-local' }
  | { status: 'syncing' }
  | { status: 'synced'; syncedAt: number }
  | { status: 'offline' }
  | { status: 'sync-failed'; message: string }
  | {
      status: 'conflict';
      conflict: {
        reason: 'different-campaigns' | 'divergent-revision';
        local: SaveCandidate;
        remote: SaveCandidate;
      };
    };

export class SaveSyncCoordinator {
  private readonly local: SaveRepository;
  private readonly remote: RemoteSaveRepository;
  private readonly connectivity: BrowserConnectivity;

  private listeners = new Set<() => void>();
  private state: SyncState = { status: 'saved-local' };
  private identity: UserIdentity | null = null;
  private campaign: CampaignRecord | null = null;
  private queuedSnapshot: WorldState | null = null;
  private uploadChain: Promise<void> = Promise.resolve();
  private cloudWriteBlocked = false;
  private disposed = false;
  private connectivityCleanup: (() => void) | null = null;

  constructor(
    local: SaveRepository,
    remote: RemoteSaveRepository,
    connectivity: BrowserConnectivity,
  ) {
    this.local = local;
    this.remote = remote;
    this.connectivity = connectivity;
  }

  getState(): SyncState {
    return this.state;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getActiveCampaign(): CampaignRef {
    if (!this.campaign) {
      throw new Error('No active campaign');
    }
    return this.campaign;
  }

  async activate(
    identity: UserIdentity | null,
  ): Promise<{ campaign: CampaignRef; snapshot: WorldState | null }> {
    this.identity = identity;

    if (this.connectivityCleanup) {
      this.connectivityCleanup();
    }
    this.connectivityCleanup = this.connectivity.subscribe(() =>
      this.handleConnectivityChange(),
    );

    if (!identity) {
      return this.activateGuest();
    }

    return this.activateUser(identity);
  }

  private async activateGuest(): Promise<{
    campaign: CampaignRef;
    snapshot: WorldState | null;
  }> {
    this.campaign = await this.local.getOrCreateGuestCampaign();
    const snapshot = await this.local.loadLatest(this.campaign);
    this.setStatus({ status: 'saved-local' });
    return { campaign: this.campaign, snapshot };
  }

  private async activateUser(
    identity: UserIdentity,
  ): Promise<{ campaign: CampaignRef; snapshot: WorldState | null }> {
    const userOwnerId = toUserOwnerId(identity.userId);
    let userCampaign = await this.local.getPrimaryCampaign(userOwnerId);

    if (!userCampaign) {
      const guestCampaign =
        await this.local.getPrimaryCampaign(
          `guest:` as OwnerId,
        );

      if (guestCampaign) {
        userCampaign = await this.local.claimCampaign(
          guestCampaign,
          userOwnerId,
        );
      } else {
        userCampaign = await this.local.createCampaign(userOwnerId);
      }
    }

    this.campaign = userCampaign;
    const localSnapshot = await this.local.loadLatest(this.campaign);

    const remoteSave = await this.fetchRemoteSafe();
    if (remoteSave) {
      const localCandidate: SaveCandidate | null = localSnapshot
        ? {
            saveId: this.campaign.saveId,
            revision: localSnapshot.revision,
            checksum: await sha256(localSnapshot),
            snapshot: localSnapshot,
            modifiedAt: this.campaign.updatedAt,
          }
        : null;

      const remoteCandidate: SaveCandidate = {
        saveId: remoteSave.saveId,
        revision: remoteSave.revision,
        checksum: remoteSave.checksum,
        snapshot: remoteSave.snapshot,
        modifiedAt: Date.parse(remoteSave.updatedAt),
      };

      const decision = reconcileSaves(localCandidate, remoteCandidate);
      if (decision) {
        return this.applyReconciliation(decision, remoteCandidate, localSnapshot);
      }
    }

    this.setStatus({ status: 'saved-local' });
    return { campaign: this.campaign, snapshot: localSnapshot };
  }

  private async applyReconciliation(
    decision: ReconciliationDecision,
    remoteCandidate: SaveCandidate,
    localSnapshot: WorldState | null,
  ): Promise<{ campaign: CampaignRef; snapshot: WorldState | null }> {
    if (!this.campaign) throw new Error('No campaign');

    switch (decision.kind) {
      case 'upload-local': {
        if (this.connectivity.isOnline()) {
          await this.performUpload(decision.local.snapshot);
        }
        this.setStatus(
          this.connectivity.isOnline()
            ? { status: 'synced', syncedAt: Date.now() }
            : { status: 'offline' },
        );
        return {
          campaign: this.campaign,
          snapshot: decision.local.snapshot,
        };
      }

      case 'download-remote': {
        await this.local.replaceCampaign(
          this.campaign,
          remoteCandidate.saveId,
          remoteCandidate.snapshot,
          {
            revision: remoteCandidate.revision,
            checksum: remoteCandidate.checksum,
          },
        );
        this.campaign = (await this.local.getPrimaryCampaign(
          this.campaign.ownerId,
        ))!;
        this.setStatus({
          status: 'synced',
          syncedAt: Date.now(),
        });
        return {
          campaign: this.campaign,
          snapshot: remoteCandidate.snapshot,
        };
      }

      case 'already-synced': {
        this.setStatus({
          status: 'synced',
          syncedAt: Date.now(),
        });
        return {
          campaign: this.campaign,
          snapshot: localSnapshot ?? decision.candidate.snapshot,
        };
      }

      case 'conflict': {
        this.setStatus({
          status: 'conflict',
          conflict: {
            reason: decision.reason,
            local: decision.local,
            remote: decision.remote,
          },
        });
        return {
          campaign: this.campaign,
          snapshot: localSnapshot,
        };
      }
    }
  }

  private async fetchRemoteSafe(): Promise<{
    saveId: string;
    revision: number;
    checksum: string;
    snapshot: WorldState;
    updatedAt: string;
  } | null> {
    if (!this.identity) return null;
    try {
      return await this.remote.fetchPrimary(this.identity);
    } catch {
      return null;
    }
  }

  enqueue(snapshot: WorldState): void {
    if (!this.queuedSnapshot || snapshot.revision >= this.queuedSnapshot.revision) {
      this.queuedSnapshot = snapshot;
    }

    if (this.disposed || !this.identity) {
      this.setStatus({ status: 'saved-local' });
      return;
    }

    if (!this.connectivity.isOnline()) {
      this.setStatus({ status: 'offline' });
      return;
    }

    if (this.cloudWriteBlocked) {
      this.setStatus({ status: 'sync-failed', message: 'Cloud write blocked by validation error' });
      return;
    }

    this.uploadChain = this.uploadChain.then(() =>
      this.uploadLatest(),
    );
  }

  private async uploadLatest(): Promise<void> {
    if (!this.queuedSnapshot || !this.campaign || !this.identity) return;

    this.setStatus({ status: 'syncing' });
    try {
      const result = await this.remote.upsertPrimary(
        this.identity,
        this.campaign,
        this.queuedSnapshot,
      );
      await this.local.markSynced(
        this.campaign,
        result.revision,
        result.checksum,
      );
      this.cloudWriteBlocked = false;
      this.setStatus({ status: 'synced', syncedAt: Date.now() });
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === 'RemoteSaveValidationError'
      ) {
        this.cloudWriteBlocked = true;
      }
      this.setStatus({
        status: 'sync-failed',
        message: error instanceof Error ? error.message : 'Sync failed',
      });
    }
  }

  async retry(): Promise<void> {
    this.cloudWriteBlocked = false;
    if (!this.identity || !this.queuedSnapshot) return;

    const remoteSave = await this.fetchRemoteSafe();
    if (remoteSave) {
      const localCandidate: SaveCandidate = {
        saveId: this.campaign!.saveId,
        revision: this.queuedSnapshot.revision,
        checksum: await sha256(this.queuedSnapshot),
        snapshot: this.queuedSnapshot,
        modifiedAt: Date.now(),
      };
      const remoteCandidate: SaveCandidate = {
        saveId: remoteSave.saveId,
        revision: remoteSave.revision,
        checksum: remoteSave.checksum,
        snapshot: remoteSave.snapshot,
        modifiedAt: Date.parse(remoteSave.updatedAt),
      };

      const decision = reconcileSaves(localCandidate, remoteCandidate);
      if (decision && decision.kind === 'conflict') {
        this.setStatus({
          status: 'conflict',
          conflict: {
            reason: decision.reason,
            local: decision.local,
            remote: decision.remote,
          },
        });
        return;
      }
    }

    if (this.connectivity.isOnline()) {
      await this.uploadLatest();
    }
  }

  async hasUnsyncedChanges(): Promise<boolean> {
    if (!this.campaign) return false;
    const latest = await this.local.loadLatest(this.campaign);
    if (!latest) return false;
    return (
      this.campaign.lastSyncedChecksum !== null &&
      (await sha256(latest)) !== this.campaign.lastSyncedChecksum
    );
  }

  async resolveConflict(choice: 'local' | 'cloud'): Promise<WorldState> {
    const current = this.state;
    if (current.status !== 'conflict' || !this.campaign) {
      throw new Error('No conflict to resolve');
    }

    if (choice === 'local') {
      await this.local.archiveRecovery(
        this.campaign.ownerId,
        'cloud',
        current.conflict.remote.saveId,
        current.conflict.remote.snapshot,
      );
      await this.performUpload(current.conflict.local.snapshot);
      this.setStatus({ status: 'synced', syncedAt: Date.now() });
      return current.conflict.local.snapshot;
    } else {
      await this.local.archiveRecovery(
        this.campaign.ownerId,
        'local',
        current.conflict.local.saveId,
        current.conflict.local.snapshot,
      );
      await this.local.replaceCampaign(
        this.campaign,
        current.conflict.remote.saveId,
        current.conflict.remote.snapshot,
        {
          revision: current.conflict.remote.revision,
          checksum: current.conflict.remote.checksum,
        },
      );
      this.campaign = (await this.local.getPrimaryCampaign(
        this.campaign.ownerId,
      ))!;
      this.setStatus({ status: 'synced', syncedAt: Date.now() });
      return current.conflict.remote.snapshot;
    }
  }

  private async performUpload(snapshot: WorldState): Promise<void> {
    if (!this.campaign || !this.identity) return;
    const result = await this.remote.upsertPrimary(
      this.identity,
      this.campaign,
      snapshot,
    );
    await this.local.markSynced(
      this.campaign,
      result.revision,
      result.checksum,
    );
  }

  async listRecoveries(): Promise<RecoveryRecord[]> {
    if (!this.campaign) return [];
    return this.local.listRecoveries(this.campaign.ownerId);
  }

  async getRecovery(id: string): Promise<RecoveryRecord | null> {
    return this.local.getRecovery(id);
  }

  async restoreRecovery(id: string): Promise<WorldState> {
    const recovery = await this.local.getRecovery(id);
    if (!recovery) throw new Error('Recovery save not found');
    if (!this.campaign) throw new Error('No active campaign');

    const currentSnapshot = await this.local.loadLatest(this.campaign);
    if (currentSnapshot) {
      await this.local.archiveRecovery(
        this.campaign.ownerId,
        'local',
        this.campaign.saveId,
        currentSnapshot,
      );
    }

    await this.local.replaceCampaign(
      this.campaign,
      recovery.saveId,
      recovery.snapshot,
      null,
    );
    this.campaign = (await this.local.getPrimaryCampaign(
      this.campaign.ownerId,
    ))!;

    if (this.connectivity.isOnline() && this.identity) {
      await this.performUpload(recovery.snapshot);
    }

    return recovery.snapshot;
  }

  async startNewCampaign(snapshot: WorldState): Promise<void> {
    if (!this.campaign) throw new Error('No active campaign');

    const currentSnapshot = await this.local.loadLatest(this.campaign);
    if (currentSnapshot) {
      await this.local.archiveRecovery(
        this.campaign.ownerId,
        'local',
        this.campaign.saveId,
        currentSnapshot,
      );
    }

    const newSaveId = crypto.randomUUID();
    await this.local.replaceCampaign(this.campaign, newSaveId, snapshot, null);
    this.campaign = (await this.local.getPrimaryCampaign(
      this.campaign.ownerId,
    ))!;

    if (this.connectivity.isOnline() && this.identity) {
      await this.performUpload(snapshot);
    }
  }

  async replaceWithImported(snapshot: WorldState): Promise<void> {
    if (!this.campaign) throw new Error('No active campaign');

    const currentSnapshot = await this.local.loadLatest(this.campaign);
    if (currentSnapshot) {
      await this.local.archiveRecovery(
        this.campaign.ownerId,
        'local',
        this.campaign.saveId,
        currentSnapshot,
      );
    }

    const newSaveId = crypto.randomUUID();
    await this.local.replaceCampaign(this.campaign, newSaveId, snapshot, null);
    this.campaign = (await this.local.getPrimaryCampaign(
      this.campaign.ownerId,
    ))!;

    if (this.connectivity.isOnline() && this.identity) {
      await this.performUpload(snapshot);
    }
  }

  async deleteRecovery(id: string): Promise<void> {
    await this.local.deleteRecovery(id);
  }

  dispose(): void {
    this.disposed = true;
    if (this.connectivityCleanup) {
      this.connectivityCleanup();
      this.connectivityCleanup = null;
    }
    this.listeners.clear();
  }

  private setStatus(state: SyncState): void {
    this.state = state;
    for (const listener of this.listeners) {
      listener();
    }
  }

  private handleConnectivityChange(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}
