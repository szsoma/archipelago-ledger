// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PortScreen } from './PortScreen';

const actions = {
  command: vi.fn(),
  quoteTrade: vi.fn(),
  quoteVoyage: vi.fn(),
  exportBackup: vi.fn(),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};

describe('PortScreen', () => {
  it('disables buying goods the port has no stock of', () => {
    const view = toGameView(createWorld(42));
    if (view.location.kind !== 'docked') throw new Error('docked expected');
    const market = view.markets[view.location.portId];
    if (!market) throw new Error('market expected');
    market.stock.grain = 0;

    render(<PortScreen view={view} actions={actions} />);
    expect(screen.getByRole('button', { name: 'Buy Grain' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Buy Timber' })).toBeEnabled();
  });

  it('disables buying a ship that cannot hold the current cargo', () => {
    const view = toGameView(createWorld(42));
    view.player.ship.classId = 'sloop';
    view.player.cargo.grain.quantity = 30;
    view.player.money = 10_000;

    render(<PortScreen view={view} actions={actions} />);
    expect(screen.getByRole('button', { name: /Buy Cutter/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Buy Brig/ })).toBeEnabled();
  });

  it('confirms a ship purchase before issuing the command', async () => {
    const user = userEvent.setup();
    const command = vi.fn();
    const view = toGameView(createWorld(42));
    view.player.money = 10_000;

    render(
      <PortScreen
        view={view}
        actions={{ ...actions, command }}
      />,
    );
    await user.click(screen.getByRole('button', { name: /Buy Sloop/ }));
    expect(screen.getByRole('dialog')).toHaveTextContent(
      /Confirm ship purchase/,
    );
    expect(command).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole('button', { name: 'Confirm purchase' }),
    );
    expect(command).toHaveBeenCalledWith({
      type: 'BUY_SHIP',
      classId: 'sloop',
    });
  });
});
