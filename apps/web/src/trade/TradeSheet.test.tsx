// @vitest-environment jsdom
import '../test/setup';
import type { TradeQuote } from '@archipelago/simulation';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TradeSheet } from './TradeSheet';

describe('TradeSheet', () => {
  it('shows a complete marginal quote before confirmation', async () => {
    const user = userEvent.setup();
    const quoteTrade = vi.fn().mockResolvedValue({
      intent: { goodId: 'grain', side: 'buy', quantity: 2 },
      portId: 'azurehaven',
      unitPrices: [10, 11],
      firstUnitPrice: 10,
      lastUnitPrice: 11,
      total: 21,
      slippagePercent: 10,
      capacityAfter: 2,
      averageCostAfter: 11,
      warning: 'Price changes 10% across this order',
    } satisfies TradeQuote);
    const command = vi.fn().mockResolvedValue(undefined);

    render(
      <TradeSheet
        goodId="grain"
        side="buy"
        money={500}
        maxByCapacity={20}
        onClose={vi.fn()}
        actions={{
          command,
          quoteTrade,
          quoteVoyage: vi.fn(),
          exportBackup: vi.fn(),
          importBackup: vi.fn(),
          startNewGame: vi.fn(),
        }}
      />,
    );

    await user.clear(screen.getByRole('spinbutton', { name: 'Quantity' }));
    await user.type(screen.getByRole('spinbutton', { name: 'Quantity' }), '2');

    expect(await screen.findByText('Total: 21 Réal')).toBeVisible();
    expect(screen.getByText('First unit 10; last unit 11')).toBeVisible();
    expect(
      screen.getByText('Price changes 10% across this order'),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Confirm purchase' }));
    const expectedIntent = {
      goodId: 'grain',
      side: 'buy',
      quantity: 2,
    } as const;
    expect(command).toHaveBeenCalledWith({
      type: 'TRADE',
      intent: expectedIntent,
    });
  });

  it('offers a Max button capped by affordability and previews money after trade', async () => {
    const user = userEvent.setup();
    const quoteTrade = vi.fn().mockImplementation((intent) => {
      const typedIntent = intent as {
        goodId: 'grain';
        side: 'buy';
        quantity: number;
      };
      const { quantity } = typedIntent;
      const total = quantity * 11;
      if (total > 25) {
        return Promise.reject(new Error('INSUFFICIENT_MONEY: not enough'));
      }
      return Promise.resolve({
        intent: typedIntent,
        portId: 'azurehaven',
        unitPrices: Array.from({ length: quantity }, () => 11),
        firstUnitPrice: 11,
        lastUnitPrice: 11,
        total,
        slippagePercent: 0,
        capacityAfter: quantity,
        averageCostAfter: 11,
        warning: null,
      } satisfies TradeQuote);
    });

    render(
      <TradeSheet
        goodId="grain"
        side="buy"
        money={25}
        maxByCapacity={20}
        onClose={vi.fn()}
        actions={{
          command: vi.fn(),
          quoteTrade,
          quoteVoyage: vi.fn(),
          exportBackup: vi.fn(),
          importBackup: vi.fn(),
          startNewGame: vi.fn(),
        }}
      />,
    );

    const maxButton = await screen.findByRole('button', { name: 'Max' });
    await waitFor(() => expect(maxButton).toBeEnabled());
    await user.click(maxButton);
    expect(screen.getByRole('spinbutton', { name: 'Quantity' })).toHaveValue(2);
    expect(await screen.findByText('Total: 22 Réal')).toBeVisible();
    expect(screen.getByText('Money after trade: 3 Réal')).toBeVisible();
  });
});
