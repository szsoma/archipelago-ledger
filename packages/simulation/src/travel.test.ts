import { describe, expect, it } from 'vitest';
import { advanceToNextEvent, createWorld, depart, quoteVoyage } from './index';

describe('voyages', () => {
  it('quotes time, cost, risk, and discovery before departure', () => {
    const state = createWorld(42);
    const quote = quoteVoyage(state, 'coral-reach');

    expect(quote).toMatchObject({
      from: 'azurehaven',
      to: 'coral-reach',
      risk: 'low',
      discoversPort: true,
    });
    expect(quote.hours).toBe(12);
    expect(quote.cost).toBeGreaterThan(0);
  });

  it('advances deterministic markets and pauses exactly on arrival', () => {
    const initial = createWorld(42);
    const sailing = depart(initial, 'coral-reach');
    const arrived = advanceToNextEvent(sailing);

    expect(sailing.location.kind).toBe('at-sea');
    expect(arrived.location).toEqual({
      kind: 'docked',
      portId: 'coral-reach',
    });
    expect(arrived.nowHour).toBe(12);
    expect(arrived.discoveredPortIds).toContain('coral-reach');
    expect(arrived.journal.at(-1)?.level).toBe('banner');
  });

  it('rejects unknown direct destinations and unaffordable voyages', () => {
    const state = createWorld(42);

    expect(() => quoteVoyage(state, 'ember-cay')).toThrow(/direct route/i);
    state.player.money = 0;
    expect(() => depart(state, 'coral-reach')).toThrow(/voyage/i);
  });
});
