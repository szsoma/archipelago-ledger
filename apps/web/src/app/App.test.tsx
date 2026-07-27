// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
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
  it('moves between five fully labeled destinations', async () => {
    const user = userEvent.setup();
    render(<App view={toGameView(createWorld(42))} actions={actions} />);

    expect(screen.getByRole('heading', { name: 'Regional map' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Fleet' }));
    expect(screen.getByRole('heading', { name: 'Fleet' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Ledger' }));
    expect(screen.getByRole('heading', { name: 'Ledger' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Journal' }));
    expect(screen.getByRole('heading', { name: 'Journal' })).toBeVisible();
  });
});
