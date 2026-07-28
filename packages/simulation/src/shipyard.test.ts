import { describe, expect, it } from 'vitest';
import { buyShip, createWorld, quoteShipPurchase } from './index';

describe('shipyard', () => {
  it('quotes a 50 percent trade-in for the current ship', () => {
    const state = createWorld(7);
    state.player.money = 1_000;

    expect(quoteShipPurchase(state, 'schooner')).toEqual({
      currentClassId: 'cutter',
      targetClassId: 'schooner',
      purchasePrice: 700,
      tradeInValue: 200,
      total: 500,
      capacityAfter: 30,
    });
  });

  it('replaces the active ship while preserving cargo', () => {
    const state = createWorld(7);
    state.player.money = 1_000;
    state.player.cargo.grain = { quantity: 4, averageCost: 12 };

    const next = buyShip(state, 'schooner');

    expect(next.player.ship.classId).toBe('schooner');
    expect(next.player.money).toBe(500);
    expect(next.player.cargo.grain.quantity).toBe(4);
  });

  it('rejects unaffordable or capacity-reducing replacements', () => {
    const state = createWorld(7);
    expect(() => buyShip(state, 'brig')).toThrow(/afford/i);

    state.player.ship.classId = 'brig';
    state.player.cargo.grain.quantity = 25;
    expect(() => buyShip(state, 'cutter')).toThrow(/cargo/i);
  });
});
