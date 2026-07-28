import type { PortId } from '@archipelago/content';
import type {
  GameCommand,
  GameView,
  TradeIntent,
  TradeQuote,
  VoyageQuote,
} from '@archipelago/simulation';
import { exportLatestBackup, importBackup } from '../persistence/backup';
import type { HybridSaveRepository } from '../persistence/cloud-save-repository';
import { createHybridSaveRepository } from '../persistence/cloud-save-repository';
import type { SaveRepository } from '../persistence/save-repository';
import type { SimulationClient } from './simulation-client';

export class GameController {
  private initialization: Promise<void> | null = null;
  private readonly saves: HybridSaveRepository;

  constructor(
    private readonly client: SimulationClient,
    localSaves: SaveRepository,
  ) {
    this.saves = createHybridSaveRepository(localSaves);
  }

  getView = (): GameView | null => this.client.getView();
  subscribe = (listener: () => void): (() => void) =>
    this.client.subscribe(listener);

  initialize(seed = 1): Promise<void> {
    this.initialization ??= this.initializeOnce(seed);
    return this.initialization;
  }

  private async initializeOnce(seed: number): Promise<void> {
    const snapshot = await this.saves.loadLatest();
    await this.client.initialize(seed, snapshot);
    const stable = await this.client.snapshot();
    if (snapshot === null) await this.saves.saveAutosave(stable);
    await this.saves.saveSuspend(stable);
  }

  async command(command: GameCommand): Promise<void> {
    await this.client.command(command);
    const snapshot = await this.client.snapshot();
    await this.saves.saveAutosave(snapshot);
    await this.saves.saveSuspend(snapshot);
    await this.syncCloudSafe();
  }

  async startNewGame(seed = 1): Promise<void> {
    await this.saves.clearAll();
    await this.saves.clearCloud();
    await this.client.initialize(seed, null);
    const snapshot = await this.client.snapshot();
    await this.saves.saveAutosave(snapshot);
    await this.saves.saveSuspend(snapshot);
    await this.syncCloudSafe();
  }

  quoteTrade(intent: TradeIntent): Promise<TradeQuote> {
    return this.client.quoteTrade(intent);
  }

  quoteVoyage(destination: PortId): Promise<VoyageQuote> {
    return this.client.quoteVoyage(destination);
  }

  exportBackup(): Promise<Blob> {
    return exportLatestBackup(this.saves);
  }

  async importBackup(blob: Blob): Promise<void> {
    const snapshot = await importBackup(blob, this.saves);
    await this.client.initialize(snapshot.seed, snapshot);
    await this.syncCloudSafe();
  }

  async syncToCloud(): Promise<void> {
    await this.saves.syncToCloud();
  }

  private async syncCloudSafe(): Promise<void> {
    try {
      await this.saves.syncToCloud();
    } catch {
      /* Offline or unauthenticated users fall back to local saves. */
    }
  }

  destroy(): void {
    this.client.destroy();
  }
}
