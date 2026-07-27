import { GOOD_IDS, PORT_IDS, SHIP_CLASS_IDS } from '@archipelago/content';
import { z } from 'zod';
import type { DomainErrorCode } from './errors';
import type { WorldState } from './model';
import type { TradeQuote } from './trade';
import type { VoyageQuote } from './travel';
import type { GameView, GameViewPatch } from './view';

const TradeIntentSchema = z.object({
  goodId: z.enum(GOOD_IDS),
  side: z.enum(['buy', 'sell']),
  quantity: z.int().positive(),
});

const CommandSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('TRADE'), intent: TradeIntentSchema }),
  z.object({
    type: z.literal('DEPART'),
    destination: z.enum(PORT_IDS),
  }),
  z.object({ type: z.literal('ADVANCE_TO_EVENT') }),
  z.object({
    type: z.literal('ACCEPT_CONTRACT'),
    contractId: z.string().min(1),
  }),
  z.object({
    type: z.literal('COMPLETE_CONTRACT'),
    contractId: z.string().min(1),
  }),
  z.object({
    type: z.literal('BUY_SHIP'),
    classId: z.enum(SHIP_CLASS_IDS),
  }),
]);

export const WorkerRequestSchema = z.discriminatedUnion('type', [
  z.object({
    requestId: z.string().min(1),
    type: z.literal('INITIALIZE'),
    seed: z.int().optional(),
    snapshot: z.unknown().optional(),
  }),
  z.object({
    requestId: z.string().min(1),
    type: z.literal('COMMAND'),
    command: CommandSchema,
  }),
  z.object({
    requestId: z.string().min(1),
    type: z.literal('QUOTE_TRADE'),
    intent: TradeIntentSchema,
  }),
  z.object({
    requestId: z.string().min(1),
    type: z.literal('QUOTE_VOYAGE'),
    destination: z.enum(PORT_IDS),
  }),
  z.object({
    requestId: z.string().min(1),
    type: z.literal('SNAPSHOT'),
  }),
]);

export type WorkerRequest = z.infer<typeof WorkerRequestSchema>;

export type WorkerResponse =
  | { requestId: string; type: 'READY'; view: GameView }
  | { requestId: string; type: 'PATCH'; patch: GameViewPatch }
  | { requestId: string; type: 'TRADE_QUOTE'; quote: TradeQuote }
  | { requestId: string; type: 'VOYAGE_QUOTE'; quote: VoyageQuote }
  | { requestId: string; type: 'SNAPSHOT'; snapshot: WorldState }
  | {
      requestId: string;
      type: 'ERROR';
      code: DomainErrorCode | 'INVALID_REQUEST' | 'NOT_INITIALIZED';
      message: string;
    };
