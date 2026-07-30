// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { GameActions } from '../game/game-context';
import { CommandDeckShell } from './CommandDeckShell';
import { buildIntelligence } from './intelligence';
import type { ScreenState } from './screen-state';

const actions: GameActions = {
  command: vi.fn(),
  quoteTrade: vi.fn(),
  quoteVoyage: vi.fn(),
  exportBackup: vi.fn(),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};

function ThrowingWorkspace(): never {
  throw new Error('Broken workspace');
}

afterEach(() => {
  vi.restoreAllMocks();
});

it('resets the workspace error fallback when the screen changes', () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const view = toGameView(createWorld(42));
  const intelligence = buildIntelligence(view, null);
  const renderShell = (screenState: ScreenState, children: React.ReactNode) => (
    <CommandDeckShell
      view={view}
      actions={actions}
      screenState={screenState}
      intelligence={intelligence}
      quote={null}
    >
      {children}
    </CommandDeckShell>
  );
  const { rerender } = render(
    renderShell({ screen: 'map', selectedPortId: null }, <ThrowingWorkspace />),
  );
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Something went wrong showing this screen.',
  );

  rerender(
    renderShell(
      { screen: 'fleet', selectedPortId: null },
      <h2>Safe fleet workspace</h2>,
    ),
  );

  expect(
    screen.getByRole('heading', { name: 'Safe fleet workspace' }),
  ).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
