// @vitest-environment jsdom
import '../test/setup';
import { createWorld, depart, toGameView } from '@archipelago/simulation';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameActions } from '../game/game-context';
import { MoreDrawer } from './MoreDrawer';

const actions: GameActions = {
  command: vi.fn(),
  quoteTrade: vi.fn(),
  quoteVoyage: vi.fn(),
  exportBackup: vi.fn().mockResolvedValue(new Blob()),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};

describe('MoreDrawer', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/?seed=42');
  });

  it('shows secondary navigation, captain tools, and save recovery', () => {
    render(
      <MoreDrawer
        open
        view={toGameView(createWorld(42))}
        actions={actions}
        onClose={vi.fn()}
        onOpenCaptainsLog={vi.fn()}
        onOpenPrices={vi.fn()}
        onOpenShortcuts={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'More commands' }),
    ).toBeVisible();
    expect(screen.getByText('Captain profile: Guest')).toBeVisible();
    for (const label of ['Contracts', 'Ledger', 'Shipyard']) {
      expect(screen.getByRole('link', { name: label })).toBeVisible();
    }
    expect(screen.getByRole('button', { name: "Captain's Log" })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Export latest save' }),
    ).toBeVisible();
  });

  it('closes before opening each target modal', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    render(
      <MoreDrawer
        open
        view={toGameView(createWorld(42))}
        actions={actions}
        onClose={() => calls.push('close')}
        onOpenCaptainsLog={() => calls.push('captains-log')}
        onOpenPrices={() => calls.push('prices')}
        onOpenShortcuts={() => calls.push('shortcuts')}
      />,
    );

    await user.click(screen.getByRole('button', { name: "Captain's Log" }));
    expect(calls).toEqual(['close', 'captains-log']);

    calls.length = 0;
    await user.click(screen.getByRole('button', { name: 'Prices' }));
    expect(calls).toEqual(['close', 'prices']);

    calls.length = 0;
    await user.click(
      screen.getByRole('button', { name: 'Keyboard shortcuts' }),
    );
    expect(calls).toEqual(['close', 'shortcuts']);
  });

  it('closes before secondary navigation changes the URL', async () => {
    const user = userEvent.setup();
    const screensSeenOnClose: (string | null)[] = [];
    render(
      <MoreDrawer
        open
        view={toGameView(createWorld(42))}
        actions={actions}
        onClose={() => {
          screensSeenOnClose.push(
            new URLSearchParams(window.location.search).get('screen'),
          );
        }}
        onOpenCaptainsLog={vi.fn()}
        onOpenPrices={vi.fn()}
        onOpenShortcuts={vi.fn()}
      />,
    );

    for (const [label, destination] of [
      ['Contracts', 'contracts'],
      ['Ledger', 'ledger'],
      ['Shipyard', 'shipyard'],
    ] as const) {
      window.history.replaceState(null, '', '/?seed=42');

      await user.click(screen.getByRole('link', { name: label }));

      expect(screensSeenOnClose.at(-1)).toBeNull();
      expect(new URLSearchParams(window.location.search).get('screen')).toBe(
        destination,
      );
    }
  });

  it('preserves native behavior for modified and non-primary link clicks', () => {
    const onClose = vi.fn();
    const defaultPreventedAtDocument: boolean[] = [];
    const preventDocumentNavigation = (event: Event) => {
      defaultPreventedAtDocument.push(event.defaultPrevented);
      event.preventDefault();
    };
    render(
      <MoreDrawer
        open
        view={toGameView(createWorld(42))}
        actions={actions}
        onClose={onClose}
        onOpenCaptainsLog={vi.fn()}
        onOpenPrices={vi.fn()}
        onOpenShortcuts={vi.fn()}
      />,
    );
    const link = screen.getByRole('link', { name: 'Contracts' });
    const initialLocation = window.location.href;
    document.addEventListener('click', preventDocumentNavigation);

    fireEvent.click(link, { button: 0, ctrlKey: true });
    fireEvent.click(link, { button: 0, metaKey: true });
    fireEvent.click(link, { button: 1 });

    document.removeEventListener('click', preventDocumentNavigation);
    expect(defaultPreventedAtDocument).toEqual([false, false, false]);
    expect(onClose).not.toHaveBeenCalled();
    expect(window.location.href).toBe(initialLocation);
  });

  it('hides Shipyard at sea', () => {
    render(
      <MoreDrawer
        open
        view={toGameView(depart(createWorld(42), 'coral-reach'))}
        actions={actions}
        onClose={vi.fn()}
        onOpenCaptainsLog={vi.fn()}
        onOpenPrices={vi.fn()}
        onOpenShortcuts={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('link', { name: 'Shipyard' }),
    ).not.toBeInTheDocument();
  });

  it('renders nothing while closed', () => {
    render(
      <MoreDrawer
        open={false}
        view={toGameView(createWorld(42))}
        actions={actions}
        onClose={vi.fn()}
        onOpenCaptainsLog={vi.fn()}
        onOpenPrices={vi.fn()}
        onOpenShortcuts={vi.fn()}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
