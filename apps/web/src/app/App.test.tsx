// @vitest-environment jsdom
import '../test/setup';
import { createWorld, quoteVoyage, toGameView } from '@archipelago/simulation';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameActions } from '../game/game-context';
import { App } from './App';

vi.mock('../auth/AuthProvider', () => ({
  useAuth: () => ({
    state: { status: 'guest', configured: false },
    requestCode: vi.fn(),
    verifyCode: vi.fn(),
    resetToGuest: vi.fn(),
    signOut: vi.fn(),
  }),
}));

vi.mock('../game/game-context', () => ({
  useGame: () => ({
    status: 'ready' as const,
    error: null,
    view: null,
    actions: null as unknown as GameActions,
    syncState: { status: 'saved-local' as const },
    saveActions: {
      retrySync: vi.fn(),
      resolveSaveConflict: vi.fn(),
      prepareSignOut: vi.fn().mockResolvedValue('ready' as const),
      listRecoveries: vi.fn().mockResolvedValue([]),
      restoreRecovery: vi.fn(),
      deleteRecovery: vi.fn(),
      exportRecovery: vi.fn(),
    },
  }),
  GameProvider: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock('../map/create-map-scene', () => ({
  createMapScene: vi.fn().mockResolvedValue({ destroy: vi.fn() }),
}));

function createActions(): GameActions {
  const world = createWorld(42);

  return {
    command: vi.fn(),
    quoteTrade: vi.fn(),
    quoteVoyage: vi
      .fn<GameActions['quoteVoyage']>()
      .mockResolvedValue(quoteVoyage(world, 'bellwater')),
    exportBackup: vi.fn().mockResolvedValue(new Blob()),
    importBackup: vi.fn(),
    startNewGame: vi.fn(),
  };
}

function renderApp(actions = createActions()) {
  return {
    actions,
    ...render(<App view={toGameView(createWorld(42))} actions={actions} />),
  };
}

function primaryNavigation(): HTMLElement {
  return screen.getByRole('navigation', { name: 'Primary' });
}

describe('App shell', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('starts on the Map with the desktop command HUD landmarks', () => {
    renderApp();

    expect(screen.getByRole('heading', { name: 'Regional map' })).toBeVisible();
    expect(screen.getByRole('banner')).toBeVisible();
    expect(primaryNavigation()).toBeVisible();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'game-workspace');
    expect(
      screen.getByRole('complementary', { name: 'Intelligence' }),
    ).toBeVisible();
    expect(
      screen.getByRole('navigation', { name: 'Context commands' }),
    ).toBeVisible();
  });

  it('starts on Fleet when requested by the URL', () => {
    window.history.replaceState(null, '', '/?screen=fleet');

    renderApp();

    expect(screen.getByRole('heading', { name: 'Fleet' })).toBeVisible();
    expect(
      within(primaryNavigation()).getByRole('link', { name: 'Fleet' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('updates the URL and workspace through a primary Contracts link', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(
      within(primaryNavigation()).getByRole('link', { name: 'Contracts' }),
    );

    expect(new URLSearchParams(window.location.search).get('screen')).toBe(
      'contracts',
    );
    expect(
      screen.getByRole('heading', { name: 'Contract board' }),
    ).toBeVisible();
  });

  it('stores a selected map port and shows its voyage quote', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(
      screen.getByRole('button', { name: 'Plot route to Nassau' }),
    );

    expect(new URLSearchParams(window.location.search).get('port')).toBe(
      'bellwater',
    );
    expect(
      await screen.findByRole('button', { name: 'Sail to Nassau' }),
    ).toBeVisible();
  });

  it.each([
    ['1', 'map', 'Regional map'],
    ['2', 'port', 'Tortuga'],
    ['3', 'fleet', 'Fleet'],
    ['4', 'contracts', 'Contract board'],
    ['5', 'ledger', 'Ledger'],
  ] as const)(
    'uses %s to navigate to %s',
    async (key, destination, heading) => {
      const user = userEvent.setup();
      renderApp();

      await user.keyboard(key);

      expect(new URLSearchParams(window.location.search).get('screen')).toBe(
        destination,
      );
      expect(screen.getByRole('heading', { name: heading })).toBeVisible();
    },
  );

  it.each([
    ['input', () => document.createElement('input')],
    ['textarea', () => document.createElement('textarea')],
    ['select', () => document.createElement('select')],
    [
      'contenteditable',
      () => {
        const element = document.createElement('div');
        element.setAttribute('contenteditable', 'true');
        element.tabIndex = 0;
        return element;
      },
    ],
  ])('ignores shortcuts while %s has focus', async (_label, createElement) => {
    const user = userEvent.setup();
    const { container } = renderApp();
    const control = createElement();
    container.append(control);
    control.focus();

    await user.keyboard('3');

    expect(screen.getByRole('heading', { name: 'Regional map' })).toBeVisible();
    expect(window.location.search).toBe('');
  });

  it('focuses the main workspace after client navigation', async () => {
    const user = userEvent.setup();
    renderApp();
    const workspace = screen.getByRole('main');

    expect(workspace).not.toHaveFocus();
    await user.click(
      within(primaryNavigation()).getByRole('link', { name: 'Contracts' }),
    );

    await waitFor(() => expect(workspace).toHaveFocus());
  });

  it('opens secondary mobile commands from More', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole('button', { name: 'More' }));

    expect(
      screen.getByRole('heading', { name: 'More commands' }),
    ).toBeVisible();
    const drawer = screen.getByRole('dialog');
    expect(
      within(drawer).getByRole('link', { name: 'Contracts' }),
    ).toBeVisible();
    expect(within(drawer).getByRole('link', { name: 'Ledger' })).toBeVisible();
    expect(
      within(drawer).getByRole('link', { name: 'Shipyard' }),
    ).toBeVisible();
  });

  it('returns focus to More after directly closing its drawer', async () => {
    const user = userEvent.setup();
    renderApp();
    const moreButton = screen.getByRole('button', { name: 'More' });

    await user.click(moreButton);
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Close',
      }),
    );

    await waitFor(() => expect(moreButton).toHaveFocus());
  });

  it("preserves the More opener through Captain's Log before restoring focus", async () => {
    const user = userEvent.setup();
    renderApp();
    const moreButton = screen.getByRole('button', { name: 'More' });

    await user.click(moreButton);
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: "Captain's Log",
      }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Close',
      }),
    );

    await waitFor(() => expect(moreButton).toHaveFocus());
  });

  it("opens and closes the Captain's Log drawer", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(
      screen.getByRole('button', { name: 'Captain profile: Guest' }),
    );
    await user.click(screen.getByRole('button', { name: "Captain's Log" }));
    expect(
      screen.getByRole('heading', { level: 2, name: "Captain's Log" }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(
      screen.queryByRole('heading', { level: 2, name: "Captain's Log" }),
    ).not.toBeInTheDocument();
  });

  it('opens the sixth Shipyard workspace from More', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole('button', { name: 'More' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('link', {
        name: 'Shipyard',
      }),
    );

    expect(new URLSearchParams(window.location.search).get('screen')).toBe(
      'shipyard',
    );
    expect(screen.getByRole('heading', { name: 'Shipyard' })).toBeVisible();
  });

  it('focuses the workspace when More navigation changes the screen', async () => {
    const user = userEvent.setup();
    renderApp();
    const workspace = screen.getByRole('main');

    await user.click(screen.getByRole('button', { name: 'More' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('link', {
        name: 'Shipyard',
      }),
    );

    await waitFor(() => expect(workspace).toHaveFocus());
  });

  it('restores the browser-selected workspace on popstate', () => {
    window.history.replaceState(null, '', '/?screen=fleet');
    renderApp();
    expect(screen.getByRole('heading', { name: 'Fleet' })).toBeVisible();

    act(() => {
      window.history.replaceState(null, '', '/?screen=map');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(screen.getByRole('heading', { name: 'Regional map' })).toBeVisible();
  });

  it('opens and closes market Prices', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole('button', { name: 'Prices' }));
    expect(
      screen.getByRole('heading', { name: 'Market prices' }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Close prices' }));
    expect(
      screen.queryByRole('heading', { name: 'Market prices' }),
    ).not.toBeInTheDocument();
  });

  it('opens keyboard shortcuts through the shell event', () => {
    renderApp();

    act(() => {
      window.dispatchEvent(new Event('archipelago:shortcuts'));
    });

    expect(
      screen.getByRole('heading', { name: 'Keyboard shortcuts' }),
    ).toBeVisible();
  });

  it('links the skip control to the workspace', () => {
    renderApp();

    expect(
      screen.getByRole('link', { name: 'Skip to workspace' }),
    ).toHaveAttribute('href', '#game-workspace');
  });
});
