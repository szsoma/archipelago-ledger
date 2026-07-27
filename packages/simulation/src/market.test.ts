import { GOOD_IDS, GOODS_BY_ID, PORT_IDS } from '@archipelago/content';
import { describe, expect, it } from 'vitest';
import {
  advanceHours,
  assertWorldInvariants,
  createWorld,
  priceAtStock,
} from './index';

describe('market pricing', () => {
  it('raises prices during scarcity and bounds every quote', () => {
    const good = GOODS_BY_ID.grain;
    const scarce = priceAtStock('grain', 5, 'buy');
    const balanced = priceAtStock('grain', good.targetStock, 'buy');
    const surplus = priceAtStock('grain', good.targetStock * 3, 'buy');

    expect(scarce).toBeGreaterThan(balanced);
    expect(balanced).toBeGreaterThan(surplus);
    expect(scarce).toBeLessThanOrEqual(good.basePrice * 2);
    expect(surplus).toBeGreaterThanOrEqual(Math.ceil(good.basePrice * 0.4));
  });
});

describe('hourly settlement', () => {
  it('settles production and consumption only at day boundaries', () => {
    const initial = createWorld(17);
    const before = structuredClone(initial.markets);
    const hour23 = advanceHours(initial, 23);
    const hour24 = advanceHours(initial, 24);

    expect(hour23.markets).toEqual(before);
    expect(hour24.markets).not.toEqual(before);
    expect(hour24.nowHour).toBe(24);
  });

  it('is deterministic and preserves bounded valid stock', () => {
    const left = advanceHours(createWorld(99), 24 * 120);
    const right = advanceHours(createWorld(99), 24 * 120);

    expect(left).toEqual(right);
    expect(() => assertWorldInvariants(left)).not.toThrow();
    for (const portId of PORT_IDS) {
      for (const [goodId, stock] of Object.entries(
        left.markets[portId].stock,
      )) {
        const target =
          GOODS_BY_ID[goodId as keyof typeof GOODS_BY_ID].targetStock;
        expect(stock).toBeLessThanOrEqual(target * 3);
      }
    }
  });

  it('accounts for every daily stock change as explicit net flow', () => {
    const before = createWorld(99);
    const after = advanceHours(before, 24);

    for (const portId of PORT_IDS) {
      for (const goodId of GOOD_IDS) {
        expect(
          after.markets[portId].stock[goodId] -
            before.markets[portId].stock[goodId],
        ).toBe(after.markets[portId].lastNetFlow[goodId]);
      }
    }
  });
});
