import { describe, expect, it } from 'vitest';
import {
  applyTrade,
  assertWorldInvariants,
  createWorld,
  quoteTrade,
} from './index';

describe('trade', () => {
  it('quotes every marginal unit before confirmation', () => {
    const state = createWorld(42);
    const quote = quoteTrade(state, {
      goodId: 'grain',
      side: 'buy',
      quantity: 10,
    });

    expect(quote.unitPrices).toHaveLength(10);
    expect(quote.total).toBe(
      quote.unitPrices.reduce((total, price) => total + price, 0),
    );
    expect(quote.lastUnitPrice).toBeGreaterThanOrEqual(quote.firstUnitPrice);
  });

  it('updates cash, stock, cargo average cost, and the ledger atomically', () => {
    const initial = createWorld(42);
    const quote = quoteTrade(initial, {
      goodId: 'grain',
      side: 'buy',
      quantity: 5,
    });
    const next = applyTrade(initial, quote.intent);

    expect(next.player.money).toBe(initial.player.money - quote.total);
    expect(next.player.cargo.grain).toEqual({
      quantity: 5,
      averageCost: Math.round(quote.total / 5),
    });
    expect(next.markets.azurehaven.stock.grain).toBe(
      initial.markets.azurehaven.stock.grain - 5,
    );
    expect(next.ledger.at(-1)).toMatchObject({
      goodId: 'grain',
      side: 'buy',
      quantity: 5,
      total: quote.total,
    });
    expect(() => assertWorldInvariants(next)).not.toThrow();
  });

  it('rejects unaffordable, unavailable, and over-capacity purchases', () => {
    const state = createWorld(42);

    expect(() =>
      quoteTrade(state, {
        goodId: 'spirits',
        side: 'buy',
        quantity: 20,
      }),
    ).toThrow(/money/i);
    expect(() =>
      quoteTrade(state, {
        goodId: 'grain',
        side: 'buy',
        quantity: 21,
      }),
    ).toThrow(/capacity/i);
  });
});
