import type { GameView } from '@archipelago/simulation';
import { useId, type ReactNode } from 'react';
import { Modal } from '../components/Modal';
import type { AuthState } from '../auth/auth-types';
import type { GameActions } from '../game/game-context';
import type { SyncState } from '../persistence/save-sync-coordinator';
import { BackupControls } from './BackupControls';
import { ScreenLink } from './ScreenLink';
import type { ScreenId } from './screen-state';

function ClosingScreenLink({
  screen,
  children,
  onClose,
}: {
  screen: ScreenId;
  children: ReactNode;
  onClose: () => void;
}): ReactNode {
  return (
    <li>
      <ScreenLink
        screen={screen}
        className="ledger-btn w-full justify-start"
        onNavigate={onClose}
      >
        <span className="ledger-btn-text">{children}</span>
      </ScreenLink>
    </li>
  );
}

export function MoreDrawer({
  open,
  view,
  actions,
  authState,
  syncState,
  onClose,
  onOpenCaptainsLog,
  onOpenPrices,
  onOpenShortcuts,
  onOpenAccount,
  onOpenRecoveries,
  onSignOut,
}: {
  open: boolean;
  view: GameView;
  actions: GameActions;
  authState?: AuthState;
  syncState?: SyncState;
  onClose: () => void;
  onOpenCaptainsLog: () => void;
  onOpenPrices: () => void;
  onOpenShortcuts: () => void;
  onOpenAccount?: () => void;
  onOpenRecoveries?: () => void;
  onSignOut?: () => void;
}): ReactNode {
  const headingId = useId();

  if (!open) return null;

  function closeThen(openTarget: () => void): void {
    onClose();
    openTarget();
  }

  const profileLabel =
    authState?.status === 'authenticated'
      ? `Captain profile: ${authState.identity.email}`
      : 'Captain profile: Guest';

  const isGuest =
    !authState || authState.status === 'guest' || authState.status === 'initializing';
  const configured =
    authState?.status === 'guest'
      ? authState.configured
      : authState?.status === 'authenticated' ||
          authState?.status === 'code-sent' ||
          authState?.status === 'verifying' ||
          authState?.status === 'error';
  const resolved = authState?.status !== 'initializing';

  const syncLabel = syncState
    ? {
        'saved-local': 'Saved locally',
        syncing: 'Syncing',
        synced: 'Synced',
        offline: 'Offline',
        conflict: 'Conflict',
        'sync-failed': 'Sync failed',
      }[syncState.status]
    : null;

  return (
    <Modal
      labelledBy={headingId}
      onClose={onClose}
      className="fixed inset-x-0 bottom-0 m-0 ml-auto max-h-[calc(100dvh-1rem)] w-[min(100%,28rem)] overflow-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-800 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-foam shadow-[inset_0_0_0_2px_var(--color-wood-900),-6px_0_0_rgb(0_0_0_/_0.4)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id={headingId} className="text-parchment">
            More commands
          </h2>
          <p>{profileLabel}</p>
          {syncLabel && <p className="text-xs">Sync: {syncLabel}</p>}
        </div>
        <button type="button" className="ledger-btn" onClick={onClose}>
          <span className="ledger-btn-text">Close</span>
        </button>
      </div>

      <nav aria-label="More workspaces" className="mt-4">
        <ul className="grid gap-2">
          <ClosingScreenLink screen="contracts" onClose={onClose}>
            Contracts
          </ClosingScreenLink>
          <ClosingScreenLink screen="ledger" onClose={onClose}>
            Ledger
          </ClosingScreenLink>
          {view.location.kind === 'docked' ? (
            <ClosingScreenLink screen="shipyard" onClose={onClose}>
              Shipyard
            </ClosingScreenLink>
          ) : null}
        </ul>
      </nav>

      <div className="mt-4 grid gap-2">
        {isGuest && configured && onOpenAccount && (
          <button
            type="button"
            className="ledger-btn justify-start"
            onClick={() => closeThen(onOpenAccount)}
          >
            <span className="ledger-btn-text">Sync this game</span>
          </button>
        )}
        {isGuest && resolved && !configured && (
          <p className="text-xs text-gray-400">
            Cloud sync unavailable. Set VITE_SUPABASE_URL and
            VITE_SUPABASE_PUBLISHABLE_KEY to enable.
          </p>
        )}
        {!isGuest && onOpenAccount && (
          <button
            type="button"
            className="ledger-btn justify-start"
            onClick={() => closeThen(onOpenAccount)}
          >
            <span className="ledger-btn-text">Account</span>
          </button>
        )}
        {!isGuest && onOpenRecoveries && (
          <button
            type="button"
            className="ledger-btn justify-start"
            onClick={() => closeThen(onOpenRecoveries)}
          >
            <span className="ledger-btn-text">Recovery saves</span>
          </button>
        )}
        {!isGuest && onSignOut && (
          <button
            type="button"
            className="ledger-btn justify-start"
            onClick={() => {
              onClose();
              onSignOut();
            }}
          >
            <span className="ledger-btn-text">Sign out</span>
          </button>
        )}
        <button
          type="button"
          className="ledger-btn justify-start"
          onClick={() => closeThen(onOpenCaptainsLog)}
        >
          <span className="ledger-btn-text">Captain&apos;s Log</span>
        </button>
        <button
          type="button"
          className="ledger-btn justify-start"
          onClick={() => closeThen(onOpenPrices)}
        >
          <span className="ledger-btn-text">Prices</span>
        </button>
        <button
          type="button"
          className="ledger-btn justify-start"
          onClick={() => closeThen(onOpenShortcuts)}
        >
          <span className="ledger-btn-text">Keyboard shortcuts</span>
        </button>
      </div>

      <BackupControls view={view} actions={actions} />
    </Modal>
  );
}
