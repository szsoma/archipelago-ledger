import { describe, expect, it } from 'vitest';
import {
  createWorld,
  executeCommand,
  MAX_JOURNAL_ENTRIES,
  MAX_LEDGER_ENTRIES,
} from './index';

describe('executeCommand history caps', () => {
  it('trims journal and ledger to their retention limits', () => {
    let state = createWorld(42);
    state.player.money = 1_000_000;

    for (let index = 0; index < MAX_LEDGER_ENTRIES + 50; index += 1) {
      state = executeCommand(state, {
        type: 'TRADE',
        intent: {
          goodId: 'grain',
          side: index % 2 === 0 ? 'buy' : 'sell',
          quantity: 1,
        },
      });
    }

    expect(state.journal).toHaveLength(MAX_JOURNAL_ENTRIES);
    expect(state.ledger).toHaveLength(MAX_LEDGER_ENTRIES);
    expect(state.commandJournal).toHaveLength(100);
    expect(state.journal.at(-1)?.message).toContain('Sold');
    expect(state.commandJournal.at(-1)?.revision).toBe(state.revision);
  });
});
