// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ContractsScreen } from './ContractsScreen';

const actions = {
  command: vi.fn(),
  quoteTrade: vi.fn(),
  quoteVoyage: vi.fn(),
  exportBackup: vi.fn(),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};

describe('ContractsScreen', () => {
  function dockedView(seed: number) {
    const view = toGameView(createWorld(seed));
    if (view.location.kind !== 'docked') throw new Error('test expects docked');
    return view;
  }

  it('renders a message when there are no actionable contracts', () => {
    const view = dockedView(42);
    view.contracts = [];
    render(<ContractsScreen view={view} actions={actions} />);
    expect(
      screen.getByText('No actionable contracts at this port.'),
    ).toBeVisible();
  });

  it('shows offered contracts and lets the player accept one', async () => {
    const user = userEvent.setup();
    const view = dockedView(42);
    if (view.location.kind !== 'docked') throw new Error('test expects docked');
    const portId = view.location.portId;
    view.contracts = [
      {
        id: 'c-1',
        sourcePortId: portId,
        destinationPortId: portId,
        goodId: 'grain',
        quantity: 10,
        reward: 120,
        deadlineHour: 100,
        status: 'offered',
      },
    ];

    render(<ContractsScreen view={view} actions={actions} />);
    expect(
      screen.getByText((text) => text.includes('Deliver 10 Grain')),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Accept contract' }));
    expect(actions.command).toHaveBeenCalledWith({
      type: 'ACCEPT_CONTRACT',
      contractId: 'c-1',
    });
  });

  it('lists accepted contracts from anywhere with cargo progress and time left', () => {
    const view = dockedView(42);
    view.nowHour = 10;
    view.contracts = [
      {
        id: 'c-9',
        sourcePortId: 'bellwater',
        destinationPortId: 'driftwood',
        goodId: 'grain',
        quantity: 5,
        reward: 90,
        deadlineHour: 58,
        status: 'accepted',
      },
    ];
    view.player.cargo.grain.quantity = 3;

    render(<ContractsScreen view={view} actions={actions} />);
    expect(
      screen.getByText((text) => text.includes('Deliver 5 Grain to Driftwood')),
    ).toBeVisible();
    expect(screen.getByText(/Aboard: 3\/5/)).toBeVisible();
    expect(screen.getByText(/2d left/)).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Complete contract' }),
    ).not.toBeInTheDocument();
  });

  it('completes an accepted contract at its destination', async () => {
    const user = userEvent.setup();
    const view = dockedView(42);
    if (view.location.kind !== 'docked') throw new Error('test expects docked');
    view.contracts = [
      {
        id: 'c-7',
        sourcePortId: 'bellwater',
        destinationPortId: view.location.portId,
        goodId: 'grain',
        quantity: 5,
        reward: 90,
        deadlineHour: 58,
        status: 'accepted',
      },
    ];
    view.player.cargo.grain.quantity = 5;

    render(<ContractsScreen view={view} actions={actions} />);
    await user.click(
      screen.getByRole('button', { name: 'Complete contract' }),
    );
    expect(actions.command).toHaveBeenCalledWith({
      type: 'COMPLETE_CONTRACT',
      contractId: 'c-7',
    });
  });
});
