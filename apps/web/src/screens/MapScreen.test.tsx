// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MapScreen } from './MapScreen';

vi.mock('../map/create-map-scene', () => ({
  createMapScene: vi.fn().mockResolvedValue({ destroy: vi.fn() }),
}));

describe('MapScreen', () => {
  it('previews and confirms a voyage without drag-only interaction', async () => {
    const user = userEvent.setup();
    const quoteVoyage = vi.fn().mockResolvedValue({
      routeId: 'azurehaven-coral-reach',
      from: 'azurehaven',
      to: 'coral-reach',
      hours: 12,
      cost: 3,
      risk: 'low',
      discoversPort: true,
    });
    const command = vi.fn().mockResolvedValue(undefined);

    render(
      <MapScreen
        view={toGameView(createWorld(42))}
        actions={{
          command,
          quoteTrade: vi.fn(),
          quoteVoyage,
          exportBackup: vi.fn(),
          importBackup: vi.fn(),
          startNewGame: vi.fn(),
        }}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Plot route to Coral Reach' }),
    );
    expect(
      await screen.findByText('12 hours · 3 crowns · low risk'),
    ).toBeVisible();
    expect(screen.getByText('This voyage discovers a new port.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Depart' }));
    expect(command).toHaveBeenCalledWith({
      type: 'DEPART',
      destination: 'coral-reach',
    });
  });
});
