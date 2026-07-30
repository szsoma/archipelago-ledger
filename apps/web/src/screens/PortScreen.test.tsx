// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PortScreen } from './PortScreen';

const actions = {
  command: vi.fn(),
  quoteTrade: vi.fn(),
  quoteVoyage: vi.fn(),
  exportBackup: vi.fn(),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};

beforeEach(() => {
  vi.resetAllMocks();
});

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

  it('provides a market anchor for contextual trade navigation', () => {
    render(<PortScreen view={toGameView(createWorld(42))} actions={actions} />);

    expect(
      screen.getByRole('table', { name: 'Current market' }).parentElement,
    ).toHaveAttribute('id', 'market');
  });
});
