// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LedgerScreen } from './LedgerScreen';

describe('LedgerScreen', () => {
  it('lists newest entries first with formatted time', () => {
    const view = toGameView(createWorld(42));
    view.ledger = [
      {
        id: 'l-1',
        hour: 0,
        portId: 'azurehaven',
        goodId: 'grain',
        side: 'buy',
        quantity: 2,
        total: 22,
        realizedProfit: 0,
      },
      {
        id: 'l-2',
        hour: 30,
        portId: 'coral-reach',
        goodId: 'grain',
        side: 'sell',
        quantity: 2,
        total: 30,
        realizedProfit: 8,
      },
    ];

    render(<LedgerScreen view={view} />);
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent(
      'Day 2, 06:00 — sell 2 Grain for 30; realized 8',
    );
    expect(items[1]).toHaveTextContent(
      'Day 1, 00:00 — buy 2 Grain for 22; realized 0',
    );
  });
});
