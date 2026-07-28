// @vitest-environment jsdom
import '../test/setup';
import { GOODS, PORTS_BY_ID } from '@archipelago/content';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';

vi.mock('../map/create-map-scene', () => ({
  createMapScene: vi.fn().mockResolvedValue({ destroy: vi.fn() }),
}));

const actions = {
  command: vi.fn(),
  quoteTrade: vi.fn(),
  quoteVoyage: vi.fn(),
  exportBackup: vi.fn(),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};

describe('App shell', () => {
  it('moves between six fully labeled destinations', async () => {
    const user = userEvent.setup();
    render(<App view={toGameView(createWorld(42))} actions={actions} />);

    expect(screen.getByRole('heading', { name: 'Regional map' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Fleet' }));
    expect(screen.getByRole('heading', { name: 'Fleet' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Contracts' }));
    expect(
      screen.getByRole('heading', { name: 'Contract board' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Ledger' }));
    expect(screen.getByRole('heading', { name: 'Ledger' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Journal' }));
    expect(screen.getByRole('heading', { name: 'Journal' })).toBeVisible();
  });

  it('shows location and cargo in the status bar', () => {
    const view = toGameView(createWorld(42));
    view.player.cargo.grain.quantity = 12;
    view.player.cargo.grain.averageCost = 10;
    render(<App view={view} actions={actions} />);

    if (view.location.kind !== 'docked') {
      throw new Error('Test expects a docked starting location');
    }
    expect(
      screen.getByRole('heading', { name: 'Archipelago Ledger' })
        .nextElementSibling,
    ).toHaveTextContent(PORTS_BY_ID[view.location.portId].name);
    expect(screen.getByLabelText('Grain: 12 (avg cost 10)')).toBeVisible();
    expect(
      screen.getByLabelText('Grain: 12 (avg cost 10)').querySelector('img'),
    ).toHaveAttribute('src', '/icons/grain.png');
  });

  it('opens and closes the prices modal', async () => {
    const user = userEvent.setup();
    render(<App view={toGameView(createWorld(42))} actions={actions} />);

    await user.click(screen.getByRole('button', { name: 'Prices' }));
    expect(
      screen.getByRole('heading', { name: 'Market prices' }),
    ).toBeVisible();
    expect(
      screen.getByRole('table', {
        name: 'Buy and sell prices in discovered ports',
      }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Close prices' }));
    expect(
      screen.queryByRole('heading', { name: 'Market prices' }),
    ).not.toBeInTheDocument();
  });

  it('closes the prices modal with Escape', async () => {
    const user = userEvent.setup();
    render(<App view={toGameView(createWorld(42))} actions={actions} />);

    await user.click(screen.getByRole('button', { name: 'Prices' }));
    await user.keyboard('{Escape}');
    expect(
      screen.queryByRole('heading', { name: 'Market prices' }),
    ).not.toBeInTheDocument();
  });

  it('renders a column for every good in the prices table', async () => {
    const user = userEvent.setup();
    render(<App view={toGameView(createWorld(42))} actions={actions} />);

    await user.click(screen.getByRole('button', { name: 'Prices' }));
    for (const good of GOODS) {
      expect(screen.getByText(good.name)).toBeVisible();
    }
  });

  it('labels buy and sell prices accessibly and marks the current port', async () => {
    const user = userEvent.setup();
    render(<App view={toGameView(createWorld(42))} actions={actions} />);

    await user.click(screen.getByRole('button', { name: 'Prices' }));
    const currentRowHeader = screen.getByRole('rowheader', {
      name: /Tortuga/,
    });
    expect(currentRowHeader).toHaveTextContent('current port');
    const row = currentRowHeader.closest('tr');
    if (!row) throw new Error('Expected a table row');
    const firstPriceCell = within(row).getAllByRole('cell')[0];
    if (!firstPriceCell) throw new Error('Expected a price cell');
    expect(firstPriceCell).toHaveTextContent(/^Buy \d+ \/ Sell \d+$/);
  });

  it('navigates with keyboard shortcuts and opens the shortcuts modal', async () => {
    const user = userEvent.setup();
    render(<App view={toGameView(createWorld(42))} actions={actions} />);

    await user.keyboard('5');
    expect(screen.getByRole('heading', { name: 'Fleet' })).toBeVisible();

    await user.keyboard('?');
    expect(
      screen.getByRole('heading', { name: 'Keyboard shortcuts' }),
    ).toBeVisible();

    await user.keyboard('{Escape}');
    expect(
      screen.queryByRole('heading', { name: 'Keyboard shortcuts' }),
    ).not.toBeInTheDocument();
  });
});
