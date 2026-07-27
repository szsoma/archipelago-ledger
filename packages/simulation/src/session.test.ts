import { describe, expect, it } from 'vitest';
import { SimulationSession } from './index';

describe('SimulationSession', () => {
  it('initializes once and returns compact patches after commands', () => {
    const session = new SimulationSession();
    const ready = session.handle({
      requestId: 'init-1',
      type: 'INITIALIZE',
      seed: 42,
    });
    expect(ready.type).toBe('READY');

    const result = session.handle({
      requestId: 'command-1',
      type: 'COMMAND',
      command: {
        type: 'TRADE',
        intent: { goodId: 'grain', side: 'buy', quantity: 1 },
      },
    });
    expect(result.type).toBe('PATCH');
    if (result.type !== 'PATCH') throw new Error('Expected patch');
    expect(result.patch.revision).toBe(1);
    expect(result.patch.changed.player).toBeDefined();
    expect(result.patch.changed.markets).toBeDefined();
    expect(result.patch.changed.discoveredPortIds).toBeUndefined();

    const snapshot = session.handle({
      requestId: 'snapshot-after-command',
      type: 'SNAPSHOT',
    });
    expect(snapshot.type).toBe('SNAPSHOT');
    if (snapshot.type !== 'SNAPSHOT') throw new Error('Expected snapshot');
    expect(snapshot.snapshot.commandJournal).toHaveLength(1);
    expect(snapshot.snapshot.commandJournal[0]?.commandType).toBe('TRADE');
  });

  it('returns structured domain errors without mutating state', () => {
    const session = new SimulationSession();
    session.handle({ requestId: 'init-1', type: 'INITIALIZE', seed: 42 });
    const before = session.handle({
      requestId: 'snapshot-1',
      type: 'SNAPSHOT',
    });
    const error = session.handle({
      requestId: 'command-2',
      type: 'COMMAND',
      command: {
        type: 'TRADE',
        intent: { goodId: 'grain', side: 'buy', quantity: 99 },
      },
    });
    const after = session.handle({
      requestId: 'snapshot-2',
      type: 'SNAPSHOT',
    });

    expect(error).toMatchObject({
      type: 'ERROR',
      code: 'INSUFFICIENT_CAPACITY',
    });
    expect(after).toEqual({
      ...before,
      requestId: 'snapshot-2',
    });
  });
});
