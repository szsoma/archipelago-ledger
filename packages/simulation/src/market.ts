import {
  GOOD_IDS,
  GOODS_BY_ID,
  PORTS_BY_ID,
  PORT_IDS,
  type GoodId,
} from '@archipelago/content';
import { assertWorldInvariants } from './invariants';
import type { WorldState } from './model';
import { randomInt } from './rng';

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(maximum, Math.max(minimum, value));

export function priceAtStock(
  goodId: GoodId,
  stock: number,
  side: 'buy' | 'sell',
): number {
  const good = GOODS_BY_ID[goodId];
  const scarcity = clamp((good.targetStock - stock) / good.targetStock, -1, 1);
  const scarcityBasisPoints = Math.round(scarcity * 6_000);
  const spreadBasisPoints = side === 'buy' ? 500 : -500;
  const raw = Math.round(
    (good.basePrice * (10_000 + scarcityBasisPoints + spreadBasisPoints)) /
      10_000,
  );
  return clamp(raw, Math.ceil(good.basePrice * 0.4), good.basePrice * 2);
}

function settleDay(state: WorldState): void {
  for (const portId of PORT_IDS) {
    const definition = PORTS_BY_ID[portId];
    const market = state.markets[portId];
    for (const goodId of GOOD_IDS) {
      const noise = randomInt(state.rngState, -2, 2);
      state.rngState = noise.nextState;
      const target = GOODS_BY_ID[goodId].targetStock;
      const previousStock = market.stock[goodId];
      const nextStock = clamp(
        market.stock[goodId] +
          definition.dailyProduction[goodId] -
          definition.dailyConsumption[goodId] +
          noise.value,
        0,
        target * 3,
      );
      market.stock[goodId] = nextStock;
      market.lastNetFlow[goodId] = nextStock - previousStock;
    }
    market.lastSettlementDay = Math.floor(state.nowHour / 24);
  }
}

export function advanceHours(input: WorldState, hours: number): WorldState {
  if (!Number.isInteger(hours) || hours < 0) {
    throw new Error('Hours must be a non-negative integer');
  }

  const state = structuredClone(input);
  for (let index = 0; index < hours; index += 1) {
    state.nowHour += 1;
    if (state.nowHour % 24 === 0) {
      settleDay(state);
    }
  }
  assertWorldInvariants(state);
  return state;
}
