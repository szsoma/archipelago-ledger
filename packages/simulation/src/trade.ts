import {
  SHIP_CLASSES_BY_ID,
  type GoodId,
  type PortId,
} from '@archipelago/content';
import { DomainError } from './errors';
import { assertWorldInvariants } from './invariants';
import { priceAtStock } from './market';
import type { WorldState } from './model';

export interface TradeIntent {
  goodId: GoodId;
  side: 'buy' | 'sell';
  quantity: number;
}

export interface TradeQuote {
  intent: TradeIntent;
  portId: PortId;
  unitPrices: number[];
  firstUnitPrice: number;
  lastUnitPrice: number;
  total: number;
  slippagePercent: number;
  capacityAfter: number;
  averageCostAfter: number;
  warning: string | null;
}

const cargoUsed = (state: WorldState): number =>
  Object.values(state.player.cargo).reduce(
    (total, position) => total + position.quantity,
    0,
  );

export function quoteTrade(state: WorldState, intent: TradeIntent): TradeQuote {
  if (state.location.kind !== 'docked') {
    throw new DomainError('NOT_DOCKED', 'Trading requires a docked ship');
  }
  if (!Number.isInteger(intent.quantity) || intent.quantity <= 0) {
    throw new DomainError(
      'INVALID_QUANTITY',
      'Trade quantity must be a positive integer',
    );
  }

  const portId = state.location.portId;
  const market = state.markets[portId];
  const cargo = state.player.cargo[intent.goodId];
  const capacity = SHIP_CLASSES_BY_ID[state.player.ship.classId].cargoCapacity;
  const used = cargoUsed(state);

  if (intent.side === 'buy') {
    if (market.stock[intent.goodId] < intent.quantity) {
      throw new DomainError(
        'INSUFFICIENT_STOCK',
        'Port does not have enough stock',
      );
    }
    if (used + intent.quantity > capacity) {
      throw new DomainError(
        'INSUFFICIENT_CAPACITY',
        'Trade exceeds cargo capacity',
      );
    }
  } else if (cargo.quantity < intent.quantity) {
    throw new DomainError(
      'INSUFFICIENT_CARGO',
      'Ship does not carry enough cargo',
    );
  }

  const unitPrices = Array.from({ length: intent.quantity }, (_, index) => {
    const stock =
      intent.side === 'buy'
        ? market.stock[intent.goodId] - index
        : market.stock[intent.goodId] + index;
    return priceAtStock(intent.goodId, stock, intent.side);
  });
  const total = unitPrices.reduce((sum, price) => sum + price, 0);

  if (intent.side === 'buy' && total > state.player.money) {
    throw new DomainError(
      'INSUFFICIENT_MONEY',
      'Player does not have enough money',
    );
  }

  const firstUnitPrice = unitPrices[0] ?? 0;
  const lastUnitPrice = unitPrices.at(-1) ?? 0;
  const slippagePercent =
    firstUnitPrice === 0
      ? 0
      : Math.round(
          (Math.abs(lastUnitPrice - firstUnitPrice) / firstUnitPrice) * 100,
        );
  const nextQuantity =
    intent.side === 'buy'
      ? cargo.quantity + intent.quantity
      : cargo.quantity - intent.quantity;
  const averageCostAfter =
    intent.side === 'buy'
      ? Math.round((cargo.quantity * cargo.averageCost + total) / nextQuantity)
      : nextQuantity === 0
        ? 0
        : cargo.averageCost;

  return {
    intent,
    portId,
    unitPrices,
    firstUnitPrice,
    lastUnitPrice,
    total,
    slippagePercent,
    capacityAfter:
      used + (intent.side === 'buy' ? intent.quantity : -intent.quantity),
    averageCostAfter,
    warning:
      slippagePercent >= 5
        ? `Price changes ${slippagePercent}% across this order`
        : null,
  };
}

export function applyTrade(input: WorldState, intent: TradeIntent): WorldState {
  const quote = quoteTrade(input, intent);
  const state = structuredClone(input);
  const market = state.markets[quote.portId];
  const cargo = state.player.cargo[intent.goodId];
  const priorAverageCost = cargo.averageCost;

  if (intent.side === 'buy') {
    state.player.money -= quote.total;
    market.stock[intent.goodId] -= intent.quantity;
    cargo.quantity += intent.quantity;
    cargo.averageCost = quote.averageCostAfter;
  } else {
    state.player.money += quote.total;
    market.stock[intent.goodId] += intent.quantity;
    cargo.quantity -= intent.quantity;
    cargo.averageCost = quote.averageCostAfter;
  }

  const realizedProfit =
    intent.side === 'sell'
      ? quote.total - priorAverageCost * intent.quantity
      : 0;
  state.ledger.push({
    id: `ledger-${state.revision + 1}-${state.ledger.length}`,
    hour: state.nowHour,
    portId: quote.portId,
    goodId: intent.goodId,
    side: intent.side,
    quantity: intent.quantity,
    total: quote.total,
    realizedProfit,
  });
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'log',
    message: `${intent.side === 'buy' ? 'Bought' : 'Sold'} ${intent.quantity} ${intent.goodId} for ${quote.total} crowns.`,
  });
  assertWorldInvariants(state);
  return state;
}
