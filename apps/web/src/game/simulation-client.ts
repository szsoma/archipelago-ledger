import type { PortId } from '@archipelago/content';
import type {
  GameCommand,
  GameView,
  TradeIntent,
  TradeQuote,
  VoyageQuote,
  WorkerRequest,
  WorkerResponse,
  WorldState,
} from '@archipelago/simulation';
import SimulationWorker from '../simulation.worker?worker';

type Listener = () => void;

export interface WorkerLike {
  postMessage(message: WorkerRequest): void;
  addEventListener(
    type: 'message',
    listener: (event: MessageEvent<WorkerResponse>) => void,
  ): void;
  removeEventListener(
    type: 'message',
    listener: (event: MessageEvent<WorkerResponse>) => void,
  ): void;
  terminate(): void;
}

export class SimulationClient {
  private readonly pending = new Map<
    string,
    {
      resolve: (response: WorkerResponse) => void;
      reject: (error: Error) => void;
    }
  >();
  private readonly listeners = new Set<Listener>();
  private view: GameView | null = null;
  private requestSequence = 0;

  constructor(private readonly worker: WorkerLike) {
    worker.addEventListener('message', this.onMessage);
  }

  getView = (): GameView | null => this.view;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async initialize(seed: number, snapshot: WorldState | null): Promise<void> {
    const request: WorkerRequest =
      snapshot === null
        ? {
            requestId: this.nextRequestId(),
            type: 'INITIALIZE',
            seed,
          }
        : {
            requestId: this.nextRequestId(),
            type: 'INITIALIZE',
            snapshot,
          };
    const response = await this.send(request);
    if (response.type !== 'READY') throw new Error('Expected READY response');
  }

  async command(command: GameCommand): Promise<void> {
    const response = await this.send({
      requestId: this.nextRequestId(),
      type: 'COMMAND',
      command,
    });
    if (response.type !== 'PATCH') throw new Error('Expected PATCH response');
  }

  async quoteTrade(intent: TradeIntent): Promise<TradeQuote> {
    const response = await this.send({
      requestId: this.nextRequestId(),
      type: 'QUOTE_TRADE',
      intent,
    });
    if (response.type !== 'TRADE_QUOTE') {
      throw new Error('Expected TRADE_QUOTE response');
    }
    return response.quote;
  }

  async quoteVoyage(destination: PortId): Promise<VoyageQuote> {
    const response = await this.send({
      requestId: this.nextRequestId(),
      type: 'QUOTE_VOYAGE',
      destination,
    });
    if (response.type !== 'VOYAGE_QUOTE') {
      throw new Error('Expected VOYAGE_QUOTE response');
    }
    return response.quote;
  }

  async snapshot(): Promise<WorldState> {
    const response = await this.send({
      requestId: this.nextRequestId(),
      type: 'SNAPSHOT',
    });
    if (response.type !== 'SNAPSHOT') {
      throw new Error('Expected SNAPSHOT response');
    }
    return response.snapshot;
  }

  destroy(): void {
    this.worker.removeEventListener('message', this.onMessage);
    this.worker.terminate();
    for (const pending of this.pending.values()) {
      pending.reject(new Error('Simulation client destroyed'));
    }
    this.pending.clear();
  }

  private readonly onMessage = (event: MessageEvent<WorkerResponse>): void => {
    const response = event.data;
    if (response.type === 'READY') {
      this.view = response.view;
      this.emit();
    } else if (response.type === 'PATCH') {
      if (!this.view) throw new Error('Patch received before READY');
      this.view = {
        ...this.view,
        ...response.patch.changed,
        revision: response.patch.revision,
      };
      this.emit();
    }

    const pending = this.pending.get(response.requestId);
    if (!pending) return;
    this.pending.delete(response.requestId);
    if (response.type === 'ERROR') {
      pending.reject(new Error(`${response.code}: ${response.message}`));
    } else {
      pending.resolve(response);
    }
  };

  private emit(): void {
    for (const listener of this.listeners) listener();
  }

  private nextRequestId(): string {
    this.requestSequence += 1;
    return `request-${this.requestSequence}`;
  }

  private send(request: WorkerRequest): Promise<WorkerResponse> {
    return new Promise((resolve, reject) => {
      this.pending.set(request.requestId, { resolve, reject });
      this.worker.postMessage(request);
    });
  }
}

export const createBrowserSimulationClient = (): SimulationClient =>
  new SimulationClient(new SimulationWorker());
