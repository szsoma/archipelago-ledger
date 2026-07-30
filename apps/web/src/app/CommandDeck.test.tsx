// @vitest-environment jsdom
import '../test/setup';
import {
  createWorld,
  depart,
  quoteVoyage,
  toGameView,
} from '@archipelago/simulation';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameActions } from '../game/game-context';
import { CommandDeck } from './CommandDeck';
import type { ScreenState } from './screen-state';

const command = vi.fn();
const actions: GameActions = {
  command,
  quoteTrade: vi.fn(),
  quoteVoyage: vi.fn(),
  exportBackup: vi.fn(),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};

const onOpenPrices = vi.fn();
const dockedWorld = createWorld(42);
const dockedView = toGameView(dockedWorld);
const nassauQuote = quoteVoyage(dockedWorld, 'bellwater');

function renderDeck(
  screenState: ScreenState,
  {
    view = dockedView,
    quote = null,
  }: {
    view?: typeof dockedView;
    quote?: typeof nassauQuote | null;
  } = {},
) {
  return render(
    <CommandDeck
      view={view}
      actions={actions}
      screenState={screenState}
      quote={quote}
      onOpenPrices={onOpenPrices}
    />,
  );
}

function commandNames(): string[] {
  const deck = screen.getByRole('navigation', { name: 'Context commands' });
  return Array.from(deck.querySelectorAll('a, button')).map(
    (control) => control.textContent?.trim() ?? '',
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('CommandDeck', () => {
  it('shows the docked port workspace commands', () => {
    renderDeck({ screen: 'port', selectedPortId: null });

    expect(commandNames()).toEqual([
      'Trade',
      'Plot route',
      'Contracts',
      'Shipyard',
    ]);
    expect(screen.getByRole('link', { name: 'Trade' })).toHaveAttribute(
      'href',
      '/?screen=port#market',
    );
  });

  it('shows current-port commands on the map without a remote selection', () => {
    renderDeck({ screen: 'map', selectedPortId: null });

    expect(commandNames()).toEqual(['Current port', 'Contracts', 'Fleet']);
  });

  it('sails to the selected quoted port from the map', async () => {
    const user = userEvent.setup();
    renderDeck(
      { screen: 'map', selectedPortId: 'bellwater' },
      { quote: nassauQuote },
    );

    expect(commandNames()).toEqual([
      'Sail to Nassau',
      'Compare prices',
      'Contracts',
    ]);
    await user.click(screen.getByRole('button', { name: 'Sail to Nassau' }));
    expect(command).toHaveBeenCalledWith({
      type: 'DEPART',
      destination: 'bellwater',
    });
  });

  it('opens prices from the quoted map commands', async () => {
    const user = userEvent.setup();
    renderDeck(
      { screen: 'map', selectedPortId: 'bellwater' },
      { quote: nassauQuote },
    );

    await user.click(screen.getByRole('button', { name: 'Compare prices' }));
    expect(onOpenPrices).toHaveBeenCalledOnce();
  });

  it('shows the fleet commands and cargo anchor', () => {
    renderDeck({ screen: 'fleet', selectedPortId: null });

    expect(commandNames()).toEqual([
      'Cargo',
      'Plot route',
      'Shipyard',
      'Ledger',
    ]);
    expect(screen.getByRole('link', { name: 'Cargo' })).toHaveAttribute(
      'href',
      '/?screen=fleet#cargo',
    );
  });

  it('shows the contracts commands', () => {
    renderDeck({ screen: 'contracts', selectedPortId: null });

    expect(commandNames()).toEqual(['Port', 'Plot route', 'Fleet']);
  });

  it('shows the ledger commands and opens prices', async () => {
    const user = userEvent.setup();
    renderDeck({ screen: 'ledger', selectedPortId: null });

    expect(commandNames()).toEqual(['Port', 'Fleet', 'Prices']);
    await user.click(screen.getByRole('button', { name: 'Prices' }));
    expect(onOpenPrices).toHaveBeenCalledOnce();
  });

  it('advances an active voyage and links to the fleet', async () => {
    const user = userEvent.setup();
    const atSeaView = toGameView(depart(createWorld(42), 'bellwater'));
    renderDeck(
      { screen: 'map', selectedPortId: 'bellwater' },
      { view: atSeaView },
    );

    expect(commandNames()).toEqual([
      'Advance to arrival',
      'Fleet',
      'Contracts',
    ]);
    await user.click(
      screen.getByRole('button', { name: 'Advance to arrival' }),
    );
    expect(command).toHaveBeenCalledWith({
      type: 'ADVANCE_TO_EVENT',
    });
    expect(screen.getByRole('link', { name: 'Fleet' })).toHaveAttribute(
      'href',
      '/?screen=fleet',
    );
  });

  it('reports command failures and keeps all controls at the touch target size', async () => {
    const user = userEvent.setup();
    command.mockRejectedValueOnce(new Error('Harbor master refused departure'));
    renderDeck(
      { screen: 'map', selectedPortId: 'bellwater' },
      { quote: nassauQuote },
    );

    const deck = screen.getByRole('navigation', { name: 'Context commands' });
    expect(deck).toHaveClass('command-deck');
    const controls = [
      ...within(deck).getAllByRole('button'),
      ...within(deck).getAllByRole('link'),
    ];
    for (const control of controls) {
      expect(control).toHaveClass('ledger-btn');
    }

    await user.click(screen.getByRole('button', { name: 'Sail to Nassau' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Harbor master refused departure',
      ),
    );
  });
});
