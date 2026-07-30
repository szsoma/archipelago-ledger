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
    const quote = {
      routeId: 'azurehaven-coral-reach',
      from: 'azurehaven',
      to: 'coral-reach',
      hours: 12,
      cost: 3,
      risk: 'low',
      discoversPort: true,
    } as const;
    const command = vi.fn().mockResolvedValue(undefined);

    render(
      <MapScreen
        view={toGameView(createWorld(42))}
        selectedPortId="coral-reach"
        quote={quote}
        quoteError={null}
        onSelectPort={vi.fn()}
        actions={{
          command,
          quoteTrade: vi.fn(),
          quoteVoyage: vi.fn(),
          exportBackup: vi.fn(),
          importBackup: vi.fn(),
          startNewGame: vi.fn(),
        }}
      />,
    );

    expect(screen.getByText('under a day · 3 Réal · low risk')).toBeVisible();
    expect(screen.getByText('This voyage discovers a new port.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Depart' }));
    expect(command).toHaveBeenCalledWith({
      type: 'DEPART',
      destination: 'coral-reach',
    });
  });

  it('reports route selection to the shell without requesting a quote', async () => {
    const user = userEvent.setup();
    const quoteVoyage = vi.fn();
    const onSelectPort = vi.fn();

    render(
      <MapScreen
        view={toGameView(createWorld(42))}
        selectedPortId={null}
        quote={null}
        quoteError={null}
        onSelectPort={onSelectPort}
        actions={{
          command: vi.fn(),
          quoteTrade: vi.fn(),
          quoteVoyage,
          exportBackup: vi.fn(),
          importBackup: vi.fn(),
          startNewGame: vi.fn(),
        }}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Plot route to Nassau' }),
    );

    expect(onSelectPort).toHaveBeenCalledWith('bellwater');
    expect(quoteVoyage).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'selected destination',
      quote: {
        routeId: 'azurehaven-coral-reach',
        from: 'azurehaven',
        to: 'coral-reach',
        hours: 12,
        cost: 3,
        risk: 'low',
        discoversPort: true,
      } as const,
    },
    {
      name: 'current docked origin',
      quote: {
        routeId: 'bellwater-azurehaven',
        from: 'bellwater',
        to: 'bellwater',
        hours: 18,
        cost: 3,
        risk: 'low',
        discoversPort: false,
      } as const,
    },
  ])('hides a controlled quote stale for the $name', ({ quote }) => {
    const command = vi.fn();

    render(
      <MapScreen
        view={toGameView(createWorld(42))}
        selectedPortId="bellwater"
        quote={quote}
        quoteError={null}
        onSelectPort={vi.fn()}
        actions={{
          command,
          quoteTrade: vi.fn(),
          quoteVoyage: vi.fn(),
          exportBackup: vi.fn(),
          importBackup: vi.fn(),
          startNewGame: vi.fn(),
        }}
      />,
    );

    expect(
      screen.queryByRole('button', { name: 'Depart' }),
    ).not.toBeInTheDocument();
    expect(command).not.toHaveBeenCalled();
  });
});
