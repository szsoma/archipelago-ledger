// @vitest-environment jsdom
import '../test/setup';
import type { PortId } from '@archipelago/content';
import {
  createWorld,
  toGameView,
  type GameView,
  type VoyageQuote,
} from '@archipelago/simulation';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { GameActions } from '../game/game-context';
import { useVoyageQuote } from './use-voyage-quote';

const nassauQuote: VoyageQuote = {
  routeId: 'azurehaven-bellwater',
  from: 'azurehaven',
  to: 'bellwater',
  hours: 18,
  cost: 3,
  risk: 'low',
  discoversPort: true,
};

const portRoyalQuote: VoyageQuote = {
  routeId: 'azurehaven-coral-reach',
  from: 'azurehaven',
  to: 'coral-reach',
  hours: 12,
  cost: 3,
  risk: 'low',
  discoversPort: true,
};

function createActions(
  quoteVoyage: GameActions['quoteVoyage'] = vi.fn(),
): GameActions {
  return {
    command: vi.fn(),
    quoteTrade: vi.fn(),
    quoteVoyage,
    exportBackup: vi.fn(),
    importBackup: vi.fn(),
    startNewGame: vi.fn(),
  };
}

describe('useVoyageQuote', () => {
  it('requests a quote for a remote port while docked', async () => {
    const quoteVoyage = vi.fn().mockResolvedValue(nassauQuote);
    const actions = createActions(quoteVoyage);
    const view = toGameView(createWorld(42));

    const { result } = renderHook(() =>
      useVoyageQuote(view, actions, 'bellwater'),
    );

    await waitFor(() => expect(result.current.quote).toEqual(nassauQuote));
    expect(quoteVoyage).toHaveBeenCalledWith('bellwater');
    expect(result.current.quoteError).toBeNull();
  });

  it('immediately clears the previous quote when the selected port changes', async () => {
    const quoteVoyage = vi
      .fn()
      .mockResolvedValueOnce(nassauQuote)
      .mockImplementationOnce(() => new Promise<VoyageQuote>(() => {}));
    const actions = createActions(quoteVoyage);
    const view = toGameView(createWorld(42));
    const selectionRenders: {
      selectedPortId: PortId | null;
      quote: VoyageQuote | null;
      quoteError: string | null;
    }[] = [];
    const { result, rerender } = renderHook(
      ({ selectedPortId }: { selectedPortId: PortId | null }) => {
        const current = useVoyageQuote(view, actions, selectedPortId);
        selectionRenders.push({ selectedPortId, ...current });
        return current;
      },
      { initialProps: { selectedPortId: 'bellwater' as PortId | null } },
    );
    await waitFor(() => expect(result.current.quote).toEqual(nassauQuote));

    const selectionChangeRenderStart = selectionRenders.length;
    rerender({ selectedPortId: 'coral-reach' });

    expect(
      selectionRenders.slice(selectionChangeRenderStart),
    ).not.toContainEqual({
      selectedPortId: 'coral-reach',
      quote: nassauQuote,
      quoteError: null,
    });
    expect(result.current.quote).toBeNull();
    expect(result.current.quoteError).toBeNull();
  });

  it('ignores a stale response and accepts the current selection response', async () => {
    let resolveStale: ((quote: VoyageQuote) => void) | undefined;
    let resolveCurrent: ((quote: VoyageQuote) => void) | undefined;
    const quoteVoyage = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<VoyageQuote>((resolve) => {
            resolveStale = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<VoyageQuote>((resolve) => {
            resolveCurrent = resolve;
          }),
      );
    const actions = createActions(quoteVoyage);
    const view = toGameView(createWorld(42));
    const { result, rerender } = renderHook(
      ({ selectedPortId }: { selectedPortId: PortId }) =>
        useVoyageQuote(view, actions, selectedPortId),
      { initialProps: { selectedPortId: 'bellwater' as PortId } },
    );

    expect(quoteVoyage).toHaveBeenCalledWith('bellwater');
    rerender({ selectedPortId: 'coral-reach' });
    expect(quoteVoyage).toHaveBeenLastCalledWith('coral-reach');

    const settleStale = resolveStale;
    if (!settleStale) throw new Error('Stale quote request was not started');
    await act(async () => {
      settleStale(nassauQuote);
      await Promise.resolve();
    });
    expect(result.current.quote).toBeNull();

    const settleCurrent = resolveCurrent;
    if (!settleCurrent)
      throw new Error('Current quote request was not started');
    await act(async () => {
      settleCurrent(portRoyalQuote);
      await Promise.resolve();
    });
    expect(result.current.quote).toEqual(portRoyalQuote);
  });

  it('exposes the rejection message', async () => {
    const actions = createActions(
      vi.fn().mockRejectedValue(new Error('No safe route')),
    );
    const view = toGameView(createWorld(42));

    const { result } = renderHook(() =>
      useVoyageQuote(view, actions, 'bellwater'),
    );

    await waitFor(() =>
      expect(result.current.quoteError).toBe('No safe route'),
    );
    expect(result.current.quote).toBeNull();
  });

  it('does not request a quote while at sea', () => {
    const quoteVoyage = vi.fn();
    const actions = createActions(quoteVoyage);
    const view: GameView = {
      ...toGameView(createWorld(42)),
      location: {
        kind: 'at-sea',
        voyage: {
          from: 'azurehaven',
          to: 'bellwater',
          routeId: 'azurehaven-bellwater',
          departureHour: 0,
          arrivalHour: 18,
          cost: 3,
        },
      },
    };

    const { result } = renderHook(() =>
      useVoyageQuote(view, actions, 'bellwater'),
    );

    expect(quoteVoyage).not.toHaveBeenCalled();
    expect(result.current).toEqual({ quote: null, quoteError: null });
  });

  it('does not request a quote for the current docked port', () => {
    const quoteVoyage = vi.fn();
    const actions = createActions(quoteVoyage);
    const view = toGameView(createWorld(42));

    const { result } = renderHook(() =>
      useVoyageQuote(view, actions, 'azurehaven'),
    );

    expect(quoteVoyage).not.toHaveBeenCalled();
    expect(result.current).toEqual({ quote: null, quoteError: null });
  });
});
