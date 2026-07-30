import type { GameView } from '@archipelago/simulation';
import { useId, type MouseEvent, type ReactNode } from 'react';
import { Modal } from '../components/Modal';
import type { GameActions } from '../game/game-context';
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
  function closeBeforeNavigation(event: MouseEvent<HTMLLIElement>): void {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    onClose();
  }

  return (
    <li onClickCapture={closeBeforeNavigation}>
      <ScreenLink screen={screen} className="ledger-btn w-full justify-start">
        <span className="ledger-btn-text">{children}</span>
      </ScreenLink>
    </li>
  );
}

export function MoreDrawer({
  open,
  view,
  actions,
  onClose,
  onOpenCaptainsLog,
  onOpenPrices,
  onOpenShortcuts,
}: {
  open: boolean;
  view: GameView;
  actions: GameActions;
  onClose: () => void;
  onOpenCaptainsLog: () => void;
  onOpenPrices: () => void;
  onOpenShortcuts: () => void;
}): ReactNode {
  const headingId = useId();

  if (!open) return null;

  function closeThen(openTarget: () => void): void {
    onClose();
    openTarget();
  }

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
          <p>Captain profile: Guest</p>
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
