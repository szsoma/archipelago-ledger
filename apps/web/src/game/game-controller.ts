import type { PortId } from '@archipelago/content';
import type {
  GameCommand,
  GameView,
  TradeIntent,
  TradeQuote,
  VoyageQuote,
  WorldState,
} from '@archipelago/simulation';
import type { UserIdentity } from '../auth/auth-types';
import { exportSnapshotBackup, parseBackup } from '../persistence/backup';
import type { RecoveryRecord } from '../persistence/save-identity';
import { SaveRepository } from '../persistence/save-repository';
import type { SyncState } from '../persistence/save-sync-coordinator';
import { SaveSyncCoordinator } from '../persistence/save-sync-coordinator';
import type { SimulationClient } from './simulation-client';

export const randomSeed = (): number =>
  crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

export class GameController {
  private initialization: Promise<void> | null = null;
  private readonly sync: SaveSyncCoordinator;
  private readonly local: SaveRepository;

  constructor(
    private readonly client: SimulationClient,
    local: SaveRepository,
    sync: SaveSyncCoordinator,
  ) {
    this.local = local;
    this.sync = sync;
  }

  getView = (): GameView | null => this.client.getView();
  subscribe = (listener: () => void): (() => void) =>
    this.client.subscribe(listener);

  getSyncState = (): SyncState => this.sync.getState();
  subscribeSync = (listener: () => void): (() => void) =>
    this.sync.subscribe(listener);

  initialize(identity: UserIdentity | null, seed = 1): Promise<void> {
    this.initialization ??= this.initializeOnce(identity, seed);
    return this.initialization;
  }

  private async initializeOnce(
    identity: UserIdentity | null,
    seed: number,
  ): Promise<void> {
    const active = await this.sync.activate(identity);
    await this.client.initialize(seed, active.snapshot);
    if (active.snapshot === null) {
      const stable = await this.client.snapshot();
      await this.local.persist(this.sync.getActiveCampaign(), stable);
      this.sync.enqueue(stable);
    }
  }

  async command(command: GameCommand): Promise<void> {
    await this.client.command(command);
    const snapshot = await this.client.snapshot();
    await this.local.persist(this.sync.getActiveCampaign(), snapshot);
    this.sync.enqueue(snapshot);
  }

  async switchIdentity(identity: UserIdentity | null): Promise<void> {
    this.initialization = null;
    const active = await this.sync.activate(identity);
    const seed = active.snapshot?.seed ?? 1;
    await this.client.initialize(seed, active.snapshot);
    if (active.snapshot === null) {
      const stable = await this.client.snapshot();
      this.sync.enqueue(stable);
    }
  }

  retrySync(): Promise<void> {
    return this.sync.retry();
  }

  async resolveSaveConflict(choice: 'local' | 'cloud'): Promise<void> {
    const snapshot = await this.sync.resolveConflict(choice);
    await this.client.initialize(snapshot.seed, snapshot);
  }

  async prepareSignOut(): Promise<'ready' | 'unsynced'> {
    const unsynced = await this.sync.hasUnsyncedChanges();
    return unsynced ? 'unsynced' : 'ready';
  }

  listRecoveries(): Promise<RecoveryRecord[]> {
    return this.sync.listRecoveries();
  }

  exportRecovery(id: string): Promise<Blob> {
    return this.sync.getRecovery(id).then((recovery) => {
      if (!recovery) throw new Error('Recovery save not found');
      return exportSnapshotBackup(recovery.snapshot);
    });
  }

  restoreRecovery(id: string): Promise<void> {
    return this.sync.restoreRecovery(id).then(async (snapshot) => {
      await this.client.initialize(snapshot.seed, snapshot);
    });
  }

  deleteRecovery(id: string): Promise<void> {
    return this.sync.deleteRecovery(id);
  }

  quoteTrade(intent: TradeIntent): Promise<TradeQuote> {
    return this.client.quoteTrade(intent);
  }

  quoteVoyage(destination: PortId): Promise<VoyageQuote> {
    return this.client.quoteVoyage(destination);
  }

  async exportBackup(): Promise<Blob> {
    const campaign = this.sync.getActiveCampaign();
    // We need SaveRepository for the export but it's internal to the sync
    // Instead, we export the current world state snapshot
    const snapshot = await this.client.snapshot();
    return exportSnapshotBackup(snapshot);
  }

  async importBackup(blob: Blob): Promise<void> {
    const snapshot = await parseBackup(blob);
    await this.sync.replaceWithImported(snapshot);
    await this.client.initialize(snapshot.seed, snapshot);
  }

  async startNewGame(seed = randomSeed()): Promise<void> {
    await this.client.initialize(seed, null);
    const snapshot = await this.client.snapshot();
    await this.sync.startNewCampaign(snapshot);
  }

  destroy(): void {
    this.sync.dispose();
    this.client.destroy();
  }
}
