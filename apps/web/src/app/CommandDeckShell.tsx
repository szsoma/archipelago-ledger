import type { GameView, VoyageQuote } from '@archipelago/simulation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { KeyboardShortcutsModal } from '../components/KeyboardShortcutsModal';
import type { AuthState } from '../auth/auth-types';
import { AccountDialog } from '../auth/AccountDialog';
import type { GameActions, SaveActions } from '../game/game-context';
import type { SyncState } from '../persistence/save-sync-coordinator';
import { CaptainsLogDrawer } from './CaptainsLogDrawer';
import { CommandDeck } from './CommandDeck';
import { ConflictResolver } from './ConflictResolver';
import { IntelligencePanel } from './IntelligencePanel';
import { MoreDrawer } from './MoreDrawer';
import { MobileNavigation, NavigationRail } from './Navigation';
import { PricesModal } from './PricesModal';
import { RecoveryPanel } from './RecoveryPanel';
import { ResourceBar } from './ResourceBar';
import { SignOutGuard } from './SignOutGuard';
import type { CommandIntelligence } from './intelligence';
import type { ScreenState } from './screen-state';

type Overlay = 'more' | 'captains-log' | 'prices' | 'shortcuts' | 'account' | 'recoveries' | 'sign-out' | null;

export function CommandDeckShell({
  view,
  actions,
  saveActions,
  screenState,
  intelligence,
  quote,
  authState,
  syncState,
  requestCode,
  verifyCode,
  resetToGuest,
  signOut,
  children,
}: {
  view: GameView;
  actions: GameActions;
  saveActions: SaveActions;
  screenState: ScreenState;
  intelligence: CommandIntelligence;
  quote: VoyageQuote | null;
  authState: AuthState;
  syncState: SyncState;
  requestCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  resetToGuest: () => void;
  signOut: () => Promise<void>;
  children: ReactNode;
}) {
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [recoveries, setRecoveries] = useState<
    Array<{
      id: string;
      ownerId: string;
      saveId: string;
      source: 'local' | 'cloud';
      revision: number;
      createdAt: number;
      checksum: string;
      snapshot: import('@archipelago/simulation').WorldState;
    }>
  >([]);
  const workspaceRef = useRef<HTMLElement>(null);
  const previousScreen = useRef(screenState.screen);
  const currentScreen = useRef(screenState.screen);
  const previousOverlay = useRef<Overlay>(null);
  const overlayOpener = useRef<{
    element: HTMLElement;
    screen: ScreenState['screen'];
  } | null>(null);

  function openOverlay(nextOverlay: Exclude<Overlay, null>): void {
    if (overlay === null) {
      const activeElement = document.activeElement;
      overlayOpener.current =
        activeElement instanceof HTMLElement
          ? { element: activeElement, screen: screenState.screen }
          : null;
    }
    if (nextOverlay === 'recoveries') {
      void saveActions.listRecoveries().then(setRecoveries);
    }
    setOverlay(nextOverlay);
  }

  function closeOverlay(): void {
    setOverlay(null);
  }

  async function handleSignOut() {
    const result = await saveActions.prepareSignOut();
    if (result === 'unsynced') {
      setOverlay('sign-out');
      return;
    }
    await signOut();
    setOverlay(null);
  }

  currentScreen.current = screenState.screen;

  useEffect(() => {
    if (previousScreen.current === screenState.screen) return;

    previousScreen.current = screenState.screen;
    const focusFrame = window.requestAnimationFrame(() => {
      workspaceRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(focusFrame);
  }, [screenState.screen]);

  useEffect(() => {
    const wasOpen = previousOverlay.current !== null;
    previousOverlay.current = overlay;

    if (wasOpen && overlay === null) {
      const opener = overlayOpener.current;
      overlayOpener.current = null;
      const focusFrame = window.requestAnimationFrame(() => {
        if (opener?.screen === currentScreen.current) {
          opener.element.focus({ preventScroll: true });
        }
      });
      return () => window.cancelAnimationFrame(focusFrame);
    }
  }, [overlay]);

  useEffect(() => {
    const openShortcuts = () => openOverlay('shortcuts');
    window.addEventListener('archipelago:shortcuts', openShortcuts);
    return () =>
      window.removeEventListener('archipelago:shortcuts', openShortcuts);
  }, [overlay]);

  return (
    <div className="command-shell grid min-h-dvh grid-cols-1 grid-rows-[auto_1fr_auto] lg:grid-cols-[11rem_minmax(0,1fr)_20rem] lg:grid-rows-[auto_minmax(0,1fr)_auto]">
      <a
        href="#game-workspace"
        className="sr-only z-100 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:bg-parchment focus:p-3 focus:text-ink"
      >
        Skip to workspace
      </a>

      {syncState.status === 'conflict' ? (
        <ConflictResolver
          conflict={syncState.conflict}
          onResolve={async (choice) => {
            await saveActions.resolveSaveConflict(choice);
          }}
          onExport={async (branch) => {
            const candidate =
              branch === 'local' ? syncState.conflict.local : syncState.conflict.remote;
            const blob = new Blob(
              [
                JSON.stringify({
                  format: 'archipelago-ledger-backup',
                  version: 1,
                  checksum: candidate.checksum,
                  snapshot: candidate.snapshot,
                }),
              ],
              { type: 'application/json' },
            );
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `conflict-${branch}-r${candidate.revision}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
        />
      ) : null}

      <ResourceBar
        view={view}
        authState={authState}
        syncState={syncState}
        onOpenProfile={() => openOverlay('more')}
      />
      <NavigationRail active={screenState.screen} />
      <main
        id="game-workspace"
        ref={workspaceRef}
        tabIndex={-1}
        className="command-workspace min-w-0 overflow-auto p-4 focus:outline-none"
      >
        <ErrorBoundary key={screenState.screen}>{children}</ErrorBoundary>
      </main>
      <IntelligencePanel
        intelligence={intelligence}
        onOpenPrices={() => openOverlay('prices')}
      />
      <CommandDeck
        view={view}
        actions={actions}
        screenState={screenState}
        quote={quote}
        onOpenPrices={() => openOverlay('prices')}
      />
      <MobileNavigation
        active={screenState.screen}
        onOpenMore={() => openOverlay('more')}
      />
      {overlay === 'more' ? (
        <MoreDrawer
          open
          view={view}
          actions={actions}
          authState={authState}
          syncState={syncState}
          onClose={closeOverlay}
          onOpenCaptainsLog={() => openOverlay('captains-log')}
          onOpenPrices={() => openOverlay('prices')}
          onOpenShortcuts={() => openOverlay('shortcuts')}
          onOpenAccount={() => openOverlay('account')}
          onOpenRecoveries={() => openOverlay('recoveries')}
          onSignOut={() => {
            void handleSignOut();
          }}
        />
      ) : null}
      {overlay === 'captains-log' ? (
        <CaptainsLogDrawer
          intelligence={intelligence}
          onClose={closeOverlay}
          onOpenPrices={() => openOverlay('prices')}
        />
      ) : null}
      {overlay === 'prices' ? (
        <PricesModal view={view} onClose={closeOverlay} />
      ) : null}
      {overlay === 'shortcuts' ? (
        <KeyboardShortcutsModal onClose={closeOverlay} />
      ) : null}
      {overlay === 'account' ? (
        <AccountDialog
          state={authState}
          requestCode={requestCode}
          verifyCode={verifyCode}
          resetToGuest={resetToGuest}
          onClose={closeOverlay}
        />
      ) : null}
      {overlay === 'recoveries' ? (
        <RecoveryPanel
          recoveries={recoveries}
          onRestore={async (id) => {
            await saveActions.restoreRecovery(id);
            closeOverlay();
          }}
          onDelete={async (id) => {
            await saveActions.deleteRecovery(id);
            setRecoveries((prev) => prev.filter((r) => r.id !== id));
          }}
          onExport={saveActions.exportRecovery}
          onClose={closeOverlay}
        />
      ) : null}
      {overlay === 'sign-out' ? (
        <SignOutGuard
          onRetry={async () => {
            await saveActions.retrySync();
            const result = await saveActions.prepareSignOut();
            if (result === 'ready') {
              await signOut();
              closeOverlay();
            }
          }}
          onExport={async () => {
            const blob = await actions.exportBackup();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `archipelago-ledger-backup.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          onCancel={closeOverlay}
          busy={false}
        />
      ) : null}
    </div>
  );
}
