// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { createWorld } from '@archipelago/simulation';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGameDatabase, type GameDatabase } from '../persistence/database';
import { SaveRepository } from '../persistence/save-repository';
import { SaveSyncCoordinator } from '../persistence/save-sync-coordinator';
import { BrowserConnectivity } from '../persistence/connectivity';
import { RemoteSaveRepository } from '../persistence/remote-save-repository';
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

function createSync(database: GameDatabase) {
  const local = new SaveRepository(database);
  const connectivity = { isOnline: () => true, subscribe: () => vi.fn() } as BrowserConnectivity;
  const remote = { fetchPrimary: () => Promise.resolve(null), upsertPrimary: vi.fn(), deletePrimary: vi.fn() } as unknown as RemoteSaveRepository;
  return new SaveSyncCoordinator(local, remote, connectivity);
}

describe('GameController.startNewGame', () => {
  it('defaults to a random seed and honors an explicit one', async () => {
    database = createGameDatabase(`seed-test-${crypto.randomUUID()}`);
    const { client, initialize } = fakeClient();
    const sync = createSync(database);
    const controller = new GameController(client, new SaveRepository(database), sync);

    let generated = 100;
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      generated += 1;
      (array as Uint32Array)[0] = generated;
      return array;
    });

    await controller.initialize(null, 1);

    await controller.startNewGame();
    await controller.startNewGame();
    await controller.startNewGame(7);

    expect(initialize).toHaveBeenNthCalledWith(2, 101, null);
    expect(initialize).toHaveBeenNthCalledWith(3, 102, null);
    expect(initialize).toHaveBeenNthCalledWith(4, 7, null);
  });
});

describe('randomSeed', () => {
  it('falls back to 1 if crypto is unavailable', () => {
    const spy = vi
      .spyOn(crypto, 'getRandomValues')
      .mockReturnValue(new Uint32Array(0));
    expect(randomSeed()).toBe(1);
    spy.mockRestore();
  });
});
