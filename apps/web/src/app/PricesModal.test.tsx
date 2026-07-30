// @vitest-environment jsdom
import '../test/setup';
import { GOODS } from '@archipelago/content';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PricesModal } from './PricesModal';

describe('PricesModal', () => {
  it('renders an accessible column for every good', () => {
    render(
      <PricesModal view={toGameView(createWorld(42))} onClose={vi.fn()} />,
    );

    const table = screen.getByRole('table', {
      name: 'Buy and sell prices in discovered ports',
    });
    for (const good of GOODS) {
      expect(
        within(table).getByRole('columnheader', { name: good.name }),
      ).toBeVisible();
    }
  });

  it('labels buy and sell values and identifies the current port', () => {
    render(
      <PricesModal view={toGameView(createWorld(42))} onClose={vi.fn()} />,
    );

    const currentPort = screen.getByRole('rowheader', {
      name: /Tortuga.*current port/,
    });
    const row = currentPort.closest('tr');
    if (!row) throw new Error('Expected the current port table row');
    const firstPrice = within(row).getAllByRole('cell')[0];
    if (!firstPrice) throw new Error('Expected a price cell');

    expect(firstPrice).toHaveTextContent(/^Buy \d+ \/ Sell \d+$/);
  });
});
