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
    expect(screen.getByText('No actionable contracts at this port.')).toBeVisible();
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
});
