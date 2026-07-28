// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ShipyardScreen } from './ShipyardScreen';

const actions = {
  command: vi.fn(),
  quoteTrade: vi.fn(),
  quoteVoyage: vi.fn(),
  exportBackup: vi.fn(),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};

describe('ShipyardScreen', () => {
  it('lists all ships with the current one marked', () => {
    const view = toGameView(createWorld(42));
    render(<ShipyardScreen view={view} actions={actions} />);

    expect(screen.getByRole('heading', { name: 'Cutter' })).toBeVisible();
    expect(screen.getByText(/Current ship/)).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Schooner' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Barque' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Brig' })).toBeVisible();
  });

  it('confirms a purchase before issuing the command', async () => {
    const user = userEvent.setup();
    const command = vi.fn();
    const view = toGameView(createWorld(42));
    view.player.money = 10_000;

    render(<ShipyardScreen view={view} actions={{ ...actions, command }} />);

    await user.click(screen.getByRole('button', { name: /Buy for 500 Réal/ }));
    expect(screen.getByRole('dialog')).toHaveTextContent(
      /Confirm ship purchase/,
    );
    expect(command).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Confirm purchase' }));
    expect(command).toHaveBeenCalledWith({
      type: 'BUY_SHIP',
      classId: 'schooner',
    });
  });
});
