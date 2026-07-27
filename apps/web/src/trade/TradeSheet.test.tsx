// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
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
    });
    const command = vi.fn().mockResolvedValue(undefined);

    render(
      <TradeSheet
        goodId="grain"
        side="buy"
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

    expect(await screen.findByText('Total: 21 crowns')).toBeVisible();
    expect(screen.getByText('First unit 10; last unit 11')).toBeVisible();
    expect(
      screen.getByText('Price changes 10% across this order'),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Confirm purchase' }));
    expect(command).toHaveBeenCalledWith({
      type: 'TRADE',
      intent: { goodId: 'grain', side: 'buy', quantity: 2 },
    });
  });
});
