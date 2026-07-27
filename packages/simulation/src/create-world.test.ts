import { GOOD_IDS, PORT_IDS } from '@archipelago/content';
import { describe, expect, it } from 'vitest';
import { assertWorldInvariants, createWorld } from './index';

describe('createWorld', () => {
  it('replays the same initial world from the same seed', () => {
    expect(createWorld(42)).toEqual(createWorld(42));
    expect(createWorld(42)).not.toEqual(createWorld(43));
  });

  it('starts docked at Azurehaven with a cutter and 500 crowns', () => {
    const state = createWorld(42);

    expect(state.player.money).toBe(500);
    expect(state.player.ship.classId).toBe('cutter');
    expect(state.location).toEqual({ kind: 'docked', portId: 'azurehaven' });
    expect(state.discoveredPortIds).toEqual(['azurehaven']);
  });

  it('creates complete non-negative market and cargo vectors', () => {
    const state = createWorld(42);

    expect(Object.keys(state.markets)).toEqual(PORT_IDS);
    expect(Object.keys(state.player.cargo)).toEqual(GOOD_IDS);
    expect(() => assertWorldInvariants(state)).not.toThrow();
  });
});
