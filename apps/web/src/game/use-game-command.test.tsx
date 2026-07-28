// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { GameActions } from './game-context';
import { useGameCommand } from './use-game-command';

function Probe({ actions }: { actions: GameActions }) {
  const { actionError, runCommand } = useGameCommand(actions, 'Fallback');
  return (
    <div>
      {actionError ? <p role="alert">{actionError}</p> : null}
      <button
        type="button"
        onClick={() => void runCommand({ type: 'ADVANCE_TO_EVENT' })}
      >
        go
      </button>
    </div>
  );
}

describe('useGameCommand', () => {
  it('surfaces command errors and clears them on the next run', async () => {
    const user = userEvent.setup();
    const command = vi
      .fn()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue(undefined);
    const actions: GameActions = {
      command,
      quoteTrade: vi.fn(),
      quoteVoyage: vi.fn(),
      exportBackup: vi.fn(),
      importBackup: vi.fn(),
      startNewGame: vi.fn(),
    };

    render(<Probe actions={actions} />);
    await user.click(screen.getByRole('button', { name: 'go' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('boom');

    await user.click(screen.getByRole('button', { name: 'go' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('uses the fallback message for non-Error rejections', async () => {
    const user = userEvent.setup();
    const actions: GameActions = {
      command: vi.fn().mockRejectedValue('nope'),
      quoteTrade: vi.fn(),
      quoteVoyage: vi.fn(),
      exportBackup: vi.fn(),
      importBackup: vi.fn(),
      startNewGame: vi.fn(),
    };

    render(<Probe actions={actions} />);
    await user.click(screen.getByRole('button', { name: 'go' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Fallback');
  });
});
