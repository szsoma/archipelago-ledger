// @vitest-environment jsdom
import '../test/setup';
import { createWorld, depart, toGameView } from '@archipelago/simulation';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeyboardShortcutsModal } from '../components/KeyboardShortcutsModal';
import type { GameActions } from '../game/game-context';
import { BackupControls } from './BackupControls';
import { MoreDrawer } from './MoreDrawer';

const actions: GameActions = {
  command: vi.fn(),
  quoteTrade: vi.fn(),
  quoteVoyage: vi.fn(),
  exportBackup: vi.fn().mockResolvedValue(new Blob()),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};

afterEach(() => {
  vi.restoreAllMocks();
});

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

describe('BackupControls', () => {
  it('names the latest revision and revokes its URL if download fails', async () => {
    const user = userEvent.setup();
    const view = toGameView(createWorld(42));
    view.revision = 17;
    const backup = new Blob(['backup'], { type: 'application/json' });
    const exportBackup = vi.fn().mockResolvedValue(backup);
    const backupActions: GameActions = { ...actions, exportBackup };
    const createObjectURL = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:backup');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL');
    const clickAnchor = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {
        throw new Error('Browser download failed');
      });

    render(<BackupControls view={view} actions={backupActions} />);
    await user.click(
      screen.getByRole('button', { name: 'Export latest save' }),
    );

    await waitFor(() => {
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:backup');
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Browser download failed',
    );
    expect(exportBackup).toHaveBeenCalledOnce();
    expect(createObjectURL).toHaveBeenCalledWith(backup);
    expect((clickAnchor.mock.contexts[0] as HTMLAnchorElement).download).toBe(
      'archipelago-ledger-r17.json',
    );
    expect(
      screen.getByRole('heading', { level: 4, name: 'Save safety' }),
    ).toBeVisible();
  });

  it('forwards an imported backup file', async () => {
    const user = userEvent.setup();
    const importBackup = vi.fn();
    const backupActions: GameActions = { ...actions, importBackup };
    const file = new File(['backup'], 'backup.json', {
      type: 'application/json',
    });

    render(
      <BackupControls
        view={toGameView(createWorld(42))}
        actions={backupActions}
      />,
    );
    await user.upload(screen.getByLabelText('Import a backup'), file);

    expect(importBackup).toHaveBeenCalledWith(file);
  });

  it('disables export and reports rejected backups accessibly', async () => {
    const user = userEvent.setup();
    let rejectExport: (reason?: unknown) => void = () => undefined;
    const exportBackup = vi.fn(
      () =>
        new Promise<Blob>((_resolve, reject) => {
          rejectExport = reject;
        }),
    );
    const backupActions: GameActions = { ...actions, exportBackup };

    render(
      <BackupControls
        view={toGameView(createWorld(42))}
        actions={backupActions}
      />,
    );
    const exportButton = screen.getByRole('button', {
      name: 'Export latest save',
    });
    await user.click(exportButton);
    expect(exportButton).toBeDisabled();

    await act(async () => {
      rejectExport(new Error('Backup export failed'));
      await Promise.resolve();
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Backup export failed',
    );
    expect(exportButton).toBeEnabled();
  });
});

it('shows the exact keyboard shortcut copy', () => {
  render(<KeyboardShortcutsModal onClose={vi.fn()} />);

  const rows = within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    );

  expect(rows).toEqual([
    ['1', 'Open Map'],
    ['2', 'Open Port'],
    ['3', 'Open Fleet'],
    ['4', 'Open Contracts'],
    ['5', 'Open Ledger'],
    ['?', 'Show this help'],
    ['Esc', 'Close dialogs and drawers'],
  ]);
});
