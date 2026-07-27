import {
  GOOD_IDS,
  PORTS,
  type GoodId,
  type MarketVector,
} from '@archipelago/content';
import {
  CONTENT_VERSION,
  SCHEMA_VERSION,
  SIMULATION_VERSION,
  type CargoHold,
  type WorldState,
} from './model';
import { generateContracts } from './contracts';
import { randomInt } from './rng';

const emptyCargo = (): CargoHold =>
  Object.fromEntries(
    GOOD_IDS.map((goodId) => [goodId, { quantity: 0, averageCost: 0 }]),
  ) as CargoHold;

export function createWorld(seed: number): WorldState {
  let rngState = seed >>> 0 || 0x6d2b79f5;
  const markets = Object.fromEntries(
    PORTS.map((port) => {
      const stock = Object.fromEntries(
        GOOD_IDS.map((goodId) => {
          const jitter = randomInt(rngState, -4, 4);
          rngState = jitter.nextState;
          return [
            goodId,
            Math.max(0, port.initialStock[goodId] + jitter.value),
          ];
        }),
      ) as Record<GoodId, number>;
      return [
        port.id,
        {
          stock: stock,
          lastNetFlow: Object.fromEntries(
            GOOD_IDS.map((goodId) => [goodId, 0]),
          ) as MarketVector,
          lastSettlementDay: 0,
        },
      ];
    }),
  ) as WorldState['markets'];

  const state: WorldState = {
    schemaVersion: SCHEMA_VERSION,
    simulationVersion: SIMULATION_VERSION,
    contentVersion: CONTENT_VERSION,
    seed,
    rngState,
    revision: 0,
    nowHour: 0,
    location: { kind: 'docked', portId: 'azurehaven' },
    discoveredPortIds: ['azurehaven'],
    markets,
    player: {
      money: 500,
      ship: {
        id: 'player-ship-1',
        name: 'Wayfinder',
        classId: 'cutter',
      },
      cargo: emptyCargo(),
    },
    contracts: [],
    commandJournal: [],
    ledger: [],
    journal: [
      {
        id: 'journal-0',
        hour: 0,
        level: 'banner',
        message: 'Wayfinder is ready in Azurehaven.',
      },
    ],
  };
  state.contracts = generateContracts(state);
  return state;
}
