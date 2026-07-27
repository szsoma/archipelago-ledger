import type { PortId } from '@archipelago/content';
import type {
  GameCommand,
  GameView,
  TradeIntent,
  TradeQuote,
  VoyageQuote,
} from '@archipelago/simulation';
import { exportLatestBackup, importBackup } from '../persistence/backup';
import type { SaveRepository } from '../persistence/save-repository';
import type { SimulationClient } from './simulation-client';

export class GameController {
  private initialization: Promise<void> | null = null;

  constructor(
    private readonly client: SimulationClient,
    private readonly saves: SaveRepository,
  ) {}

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
  }

  async startNewGame(seed = 1): Promise<void> {
    await this.saves.clearAll();
    await this.client.initialize(seed, null);
    const snapshot = await this.client.snapshot();
    await this.saves.saveAutosave(snapshot);
    await this.saves.saveSuspend(snapshot);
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
  }

  destroy(): void {
    this.client.destroy();
  }
}
