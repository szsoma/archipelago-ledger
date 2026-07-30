import { GOODS, PORTS_BY_ID } from '@archipelago/content';
import {
  createWorld,
  depart,
  priceAtStock,
  toGameView,
} from '@archipelago/simulation';
import { describe, expect, it } from 'vitest';
import { buildIntelligence } from './intelligence';

describe('buildIntelligence', () => {
  it('uses the earliest accepted delivery as the objective and deadline', () => {
    const view = toGameView(createWorld(42));
    const [later, earlier] = view.contracts.filter(
      (contract) => contract.status === 'offered',
    );
    if (!later || !earlier) throw new Error('Expected two offered contracts');

    later.status = 'accepted';
    later.deadlineHour = view.nowHour + 72;
    earlier.status = 'accepted';
    earlier.deadlineHour = view.nowHour + 24;

    const intelligence = buildIntelligence(view, null);

    expect(intelligence.objective).toContain(
      PORTS_BY_ID[earlier.destinationPortId].name,
    );
    expect(intelligence.deadlines[0]?.contractId).toBe(earlier.id);
  });

  it('compares every good at the selected and current discovered markets', () => {
    const state = createWorld(42);
    const view = toGameView(state);
    view.discoveredPortIds.push('bellwater');
    view.markets.bellwater = structuredClone(state.markets.bellwater);

    const intelligence = buildIntelligence(view, 'bellwater');

    expect(intelligence.market?.portName).toBe('Nassau');
    expect(intelligence.market?.goods).toHaveLength(GOODS.length);
    const firstGood = intelligence.market?.goods[0];
    expect(typeof firstGood?.goodId).toBe('string');
    expect(typeof firstGood?.selectedBuy).toBe('number');
    expect(typeof firstGood?.selectedSell).toBe('number');
    expect(typeof firstGood?.currentSell).toBe('number');
  });

  it('finds the best discovered sale opportunity for held cargo', () => {
    const state = createWorld(42);
    const view = toGameView(state);
    view.player.cargo.grain.quantity = 4;
    view.discoveredPortIds.push('bellwater');
    view.markets.bellwater = structuredClone(state.markets.bellwater);

    const intelligence = buildIntelligence(view, 'bellwater');
    const expectedPorts = ['azurehaven', 'bellwater'] as const;
    const bestPortId = expectedPorts.reduce((best, candidate) => {
      const bestMarket = view.markets[best];
      const candidateMarket = view.markets[candidate];
      if (!bestMarket || !candidateMarket) {
        throw new Error('Expected discovered markets');
      }
      return priceAtStock('grain', candidateMarket.stock.grain, 'sell') >
        priceAtStock('grain', bestMarket.stock.grain, 'sell')
        ? candidate
        : best;
    });
    const bestMarket = view.markets[bestPortId];
    if (!bestMarket) throw new Error('Expected best market');
    const unitSellPrice = priceAtStock('grain', bestMarket.stock.grain, 'sell');

    expect(intelligence.opportunities[0]).toEqual(
      expect.objectContaining({
        goodId: 'grain',
        portId: bestPortId,
        unitSellPrice,
        projectedGross: unitSellPrice * 4,
      }),
    );
  });

  it('summarizes an active voyage and keeps the five newest events', () => {
    const state = depart(createWorld(42), 'bellwater');
    for (let index = 0; index < 6; index += 1) {
      state.journal.push({
        id: `event-${index}`,
        hour: state.nowHour + index,
        level: 'log',
        message: `Event ${index}`,
      });
    }
    const view = toGameView(state);

    const intelligence = buildIntelligence(view, null);

    expect(intelligence.voyage).toContain('Nassau');
    expect(intelligence.recentEvents).toHaveLength(5);
    expect(intelligence.recentEvents[0]?.message).toBe('Event 5');
  });
});
