import type {
  GoodId,
  MarketVector,
  PortId,
  ShipClassId,
} from '@archipelago/content';

export const SCHEMA_VERSION = 1 as const;
export const SIMULATION_VERSION = '0.1.0' as const;
export const CONTENT_VERSION = 'vertical-slice-1' as const;

export const MAX_JOURNAL_ENTRIES = 200;
export const MAX_LEDGER_ENTRIES = 500;

export interface CargoPosition {
  quantity: number;
  averageCost: number;
}

export type CargoHold = Record<GoodId, CargoPosition>;

export interface ShipInstance {
  id: string;
  name: string;
  classId: ShipClassId;
}

export interface MarketState {
  stock: MarketVector;
  lastNetFlow: MarketVector;
  lastSettlementDay: number;
}

export interface VoyageState {
  from: PortId;
  to: PortId;
  routeId: string;
  departureHour: number;
  arrivalHour: number;
  cost: number;
}

export type PlayerLocation =
  { kind: 'docked'; portId: PortId } | { kind: 'at-sea'; voyage: VoyageState };

export interface LedgerEntry {
  id: string;
  hour: number;
  portId: PortId;
  goodId: GoodId;
  side: 'buy' | 'sell' | 'contract';
  quantity: number;
  total: number;
  realizedProfit: number;
}

export interface JournalEntry {
  id: string;
  hour: number;
  level: 'interrupt' | 'banner' | 'log';
  message: string;
}

export type GameCommandType =
  | 'TRADE'
  | 'DEPART'
  | 'ADVANCE_TO_EVENT'
  | 'ACCEPT_CONTRACT'
  | 'COMPLETE_CONTRACT'
  | 'BUY_SHIP';

export interface CommandJournalEntry {
  revision: number;
  hour: number;
  commandType: GameCommandType;
  commandJson: string;
}

export interface DeliveryContract {
  id: string;
  sourcePortId: PortId;
  destinationPortId: PortId;
  goodId: GoodId;
  quantity: number;
  reward: number;
  deadlineHour: number;
  status: 'offered' | 'accepted' | 'completed' | 'failed';
}

export interface WorldState {
  schemaVersion: typeof SCHEMA_VERSION;
  simulationVersion: typeof SIMULATION_VERSION;
  contentVersion: typeof CONTENT_VERSION;
  seed: number;
  rngState: number;
  revision: number;
  nowHour: number;
  location: PlayerLocation;
  discoveredPortIds: PortId[];
  markets: Record<PortId, MarketState>;
  player: {
    money: number;
    ship: ShipInstance;
    cargo: CargoHold;
  };
  contracts: DeliveryContract[];
  commandJournal: CommandJournalEntry[];
  ledger: LedgerEntry[];
  journal: JournalEntry[];
}
