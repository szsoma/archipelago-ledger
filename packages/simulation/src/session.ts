import { executeCommand } from './commands';
import { createWorld } from './create-world';
import { DomainError } from './errors';
import type { WorldState } from './model';
import { WorkerRequestSchema, type WorkerResponse } from './protocol';
import { parseSnapshot } from './snapshot';
import { quoteTrade } from './trade';
import { quoteVoyage } from './travel';
import { diffGameView, toGameView, type GameView } from './view';

export class SimulationSession {
  private state: WorldState | null = null;
  private view: GameView | null = null;

  handle(input: unknown): WorkerResponse {
    const parsed = WorkerRequestSchema.safeParse(input);
    if (!parsed.success) {
      return {
        requestId:
          typeof input === 'object' &&
          input !== null &&
          'requestId' in input &&
          typeof input.requestId === 'string'
            ? input.requestId
            : 'invalid',
        type: 'ERROR',
        code: 'INVALID_REQUEST',
        message: parsed.error.message,
      };
    }
    const request = parsed.data;

    try {
      if (request.type === 'INITIALIZE') {
        this.state =
          request.snapshot === undefined
            ? createWorld(request.seed ?? 1)
            : parseSnapshot(request.snapshot);
        this.view = toGameView(this.state);
        return { requestId: request.requestId, type: 'READY', view: this.view };
      }
      if (!this.state || !this.view) {
        return {
          requestId: request.requestId,
          type: 'ERROR',
          code: 'NOT_INITIALIZED',
          message: 'Initialize the simulation before using it',
        };
      }
      if (request.type === 'QUOTE_TRADE') {
        return {
          requestId: request.requestId,
          type: 'TRADE_QUOTE',
          quote: quoteTrade(this.state, request.intent),
        };
      }
      if (request.type === 'QUOTE_VOYAGE') {
        return {
          requestId: request.requestId,
          type: 'VOYAGE_QUOTE',
          quote: quoteVoyage(this.state, request.destination),
        };
      }
      if (request.type === 'SNAPSHOT') {
        return {
          requestId: request.requestId,
          type: 'SNAPSHOT',
          snapshot: structuredClone(this.state),
        };
      }

      const previousView = this.view;
      this.state = executeCommand(this.state, request.command);
      this.view = toGameView(this.state);
      return {
        requestId: request.requestId,
        type: 'PATCH',
        patch: diffGameView(previousView, this.view),
      };
    } catch (error) {
      return {
        requestId: request.requestId,
        type: 'ERROR',
        code: error instanceof DomainError ? error.code : 'INVALID_REQUEST',
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
