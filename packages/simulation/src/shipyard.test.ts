import { describe, expect, it } from 'vitest';
import { buyShip, createWorld, quoteShipPurchase } from './index';

describe('shipyard', () => {
  it('quotes a 50 percent trade-in for the current ship', () => {
    const state = createWorld(7);
    state.player.money = 1_000;

    expect(quoteShipPurchase(state, 'sloop')).toEqual({
      currentClassId: 'cutter',
      targetClassId: 'sloop',
      purchasePrice: 900,
      tradeInValue: 200,
      total: 700,
      capacityAfter: 35,
    });
  });

  it('replaces the active ship while preserving cargo', () => {
    const state = createWorld(7);
    state.player.money = 1_000;
    state.player.cargo.grain = { quantity: 4, averageCost: 12 };

    const next = buyShip(state, 'sloop');

    expect(next.player.ship.classId).toBe('sloop');
    expect(next.player.money).toBe(300);
    expect(next.player.cargo.grain.quantity).toBe(4);
  });

  it('rejects unaffordable or capacity-reducing replacements', () => {
    const state = createWorld(7);
    expect(() => buyShip(state, 'brig')).toThrow(/afford/i);

    state.player.ship.classId = 'sloop';
    state.player.cargo.grain.quantity = 25;
    expect(() => buyShip(state, 'cutter')).toThrow(/cargo/i);
  });
});
