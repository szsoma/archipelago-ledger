// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { createWorld } from '@archipelago/simulation';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGameDatabase, type GameDatabase } from '../persistence/database';
import { SaveRepository } from '../persistence/save-repository';
import { GameController, randomSeed } from './game-controller';
import type { SimulationClient } from './simulation-client';

let database: GameDatabase | null = null;

afterEach(async () => {
  database?.close();
  if (database) await database.delete();
  database = null;
  vi.restoreAllMocks();
});

function fakeClient() {
  const initialize = vi.fn().mockResolvedValue(undefined);
  const client = {
    initialize,
    command: vi.fn(),
    quoteTrade: vi.fn(),
    quoteVoyage: vi.fn(),
    snapshot: vi.fn().mockResolvedValue(createWorld(1)),
    getView: vi.fn().mockReturnValue(null),
    subscribe: vi.fn().mockReturnValue(() => {}),
    destroy: vi.fn(),
  } as unknown as SimulationClient;
  return { client, initialize };
}

describe('GameController.startNewGame', () => {
  it('defaults to a random seed and honors an explicit one', async () => {
    database = createGameDatabase(`seed-test-${crypto.randomUUID()}`);
    const { client, initialize } = fakeClient();
    const controller = new GameController(
      client,
      new SaveRepository(database),
    );

    let generated = 100;
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      generated += 1;
      (array as Uint32Array)[0] = generated;
      return array;
    });

    await controller.startNewGame();
    await controller.startNewGame();
    await controller.startNewGame(7);

    expect(initialize).toHaveBeenNthCalledWith(1, 101, null);
    expect(initialize).toHaveBeenNthCalledWith(2, 102, null);
    expect(initialize).toHaveBeenNthCalledWith(3, 7, null);
  });
});

describe('randomSeed', () => {
  it('falls back to 1 if crypto is unavailable', () => {
    const spy = vi.spyOn(crypto, 'getRandomValues').mockReturnValue(new Uint32Array(0));
    expect(randomSeed()).toBe(1);
    spy.mockRestore();
  });
});
