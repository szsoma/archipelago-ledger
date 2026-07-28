import { describe, expect, it } from 'vitest';
import {
  acceptContract,
  advanceToNextEvent,
  createWorld,
  depart,
  quoteVoyage,
} from './index';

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

  it('fails accepted contracts whose deadline passed during the voyage', () => {
    let state = createWorld(11);
    const contract = state.contracts.find(
      (candidate) => candidate.sourcePortId === 'azurehaven',
    );
    if (!contract) throw new Error('Expected local contract');
    state = acceptContract(state, contract.id);

    const sailing = depart(state, 'coral-reach');
    if (sailing.location.kind !== 'at-sea') {
      throw new Error('Expected an active voyage');
    }
    // Force the deadline to fall inside the voyage window.
    const expiring = sailing.contracts.find(
      (candidate) => candidate.id === contract.id,
    );
    if (!expiring) throw new Error('Expected the accepted contract');
    expiring.deadlineHour = sailing.location.voyage.departureHour + 1;

    const arrived = advanceToNextEvent(sailing);

    expect(
      arrived.contracts.find((candidate) => candidate.id === contract.id)
        ?.status,
    ).toBe('failed');
    expect(
      arrived.journal.some(
        (entry) =>
          entry.level === 'interrupt' && entry.message.includes(contract.id),
      ),
    ).toBe(true);
  });
});
