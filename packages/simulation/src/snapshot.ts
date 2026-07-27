import { GOOD_IDS, PORT_IDS, SHIP_CLASS_IDS } from '@archipelago/content';
import { z } from 'zod';
import { assertWorldInvariants } from './invariants';
import {
  CONTENT_VERSION,
  SCHEMA_VERSION,
  SIMULATION_VERSION,
  type WorldState,
} from './model';

const GoodIdSchema = z.enum(GOOD_IDS);
const PortIdSchema = z.enum(PORT_IDS);
const CargoPositionSchema = z.object({
  quantity: z.int().nonnegative(),
  averageCost: z.int().nonnegative(),
});
const CargoSchema = z.record(GoodIdSchema, CargoPositionSchema);
const MarketVectorSchema = z.record(GoodIdSchema, z.int().nonnegative());
const MarketFlowVectorSchema = z.record(GoodIdSchema, z.int());
const MarketSchema = z.object({
  stock: MarketVectorSchema,
  lastNetFlow: MarketFlowVectorSchema,
  lastSettlementDay: z.int().nonnegative(),
});
const VoyageSchema = z.object({
  from: PortIdSchema,
  to: PortIdSchema,
  routeId: z.string().min(1),
  departureHour: z.int().nonnegative(),
  arrivalHour: z.int().positive(),
  cost: z.int().nonnegative(),
});
const LocationSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('docked'), portId: PortIdSchema }),
  z.object({ kind: z.literal('at-sea'), voyage: VoyageSchema }),
]);
const ContractSchema = z.object({
  id: z.string().min(1),
  sourcePortId: PortIdSchema,
  destinationPortId: PortIdSchema,
  goodId: GoodIdSchema,
  quantity: z.int().positive(),
  reward: z.int().positive(),
  deadlineHour: z.int().positive(),
  status: z.enum(['offered', 'accepted', 'completed', 'failed']),
});
const LedgerSchema = z.object({
  id: z.string().min(1),
  hour: z.int().nonnegative(),
  portId: PortIdSchema,
  goodId: GoodIdSchema,
  side: z.enum(['buy', 'sell', 'contract']),
  quantity: z.int().positive(),
  total: z.int().nonnegative(),
  realizedProfit: z.int(),
});
const JournalSchema = z.object({
  id: z.string().min(1),
  hour: z.int().nonnegative(),
  level: z.enum(['interrupt', 'banner', 'log']),
  message: z.string().min(1),
});
const CommandJournalSchema = z.object({
  revision: z.int().positive(),
  hour: z.int().nonnegative(),
  commandType: z.enum([
    'TRADE',
    'DEPART',
    'ADVANCE_TO_EVENT',
    'ACCEPT_CONTRACT',
    'COMPLETE_CONTRACT',
    'BUY_SHIP',
  ]),
  commandJson: z.string().min(2),
});

const WorldStateSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  simulationVersion: z.literal(SIMULATION_VERSION),
  contentVersion: z.literal(CONTENT_VERSION),
  seed: z.int(),
  rngState: z.int().nonnegative(),
  revision: z.int().nonnegative(),
  nowHour: z.int().nonnegative(),
  location: LocationSchema,
  discoveredPortIds: z.array(PortIdSchema).min(1),
  markets: z.record(PortIdSchema, MarketSchema),
  player: z.object({
    money: z.int().nonnegative(),
    ship: z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      classId: z.enum(SHIP_CLASS_IDS),
    }),
    cargo: CargoSchema,
  }),
  contracts: z.array(ContractSchema),
  commandJournal: z.array(CommandJournalSchema).max(100),
  ledger: z.array(LedgerSchema),
  journal: z.array(JournalSchema),
});

export function parseSnapshot(input: unknown): WorldState {
  const state = WorldStateSchema.parse(input);
  assertWorldInvariants(state);
  return state;
}
