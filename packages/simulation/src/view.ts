import type { PortId } from '@archipelago/content';
import type {
  CargoHold,
  DeliveryContract,
  JournalEntry,
  LedgerEntry,
  MarketState,
  PlayerLocation,
  ShipInstance,
  WorldState,
} from './model';

export interface GameView {
  revision: number;
  nowHour: number;
  location: PlayerLocation;
  discoveredPortIds: PortId[];
  markets: Partial<Record<PortId, MarketState>>;
  player: {
    money: number;
    ship: ShipInstance;
    cargo: CargoHold;
  };
  contracts: DeliveryContract[];
  ledger: LedgerEntry[];
  journal: JournalEntry[];
}

export interface GameViewPatch {
  revision: number;
  changed: Partial<Omit<GameView, 'revision'>>;
}

export function toGameView(state: WorldState): GameView {
  const markets = Object.fromEntries(
    state.discoveredPortIds.map((portId) => [
      portId,
      structuredClone(state.markets[portId]),
    ]),
  ) as Partial<Record<PortId, MarketState>>;
  return {
    revision: state.revision,
    nowHour: state.nowHour,
    location: structuredClone(state.location),
    discoveredPortIds: [...state.discoveredPortIds],
    markets,
    player: structuredClone(state.player),
    contracts: structuredClone(state.contracts),
    ledger: structuredClone(state.ledger),
    journal: structuredClone(state.journal),
  };
}

export function diffGameView(
  previous: GameView,
  next: GameView,
): GameViewPatch {
  const changed: GameViewPatch['changed'] = {};
  const keys: (keyof Omit<GameView, 'revision'>)[] = [
    'nowHour',
    'location',
    'discoveredPortIds',
    'markets',
    'player',
    'contracts',
    'ledger',
    'journal',
  ];
  for (const key of keys) {
    if (JSON.stringify(previous[key]) !== JSON.stringify(next[key])) {
      Object.assign(changed, { [key]: next[key] });
    }
  }
  return { revision: next.revision, changed };
}
