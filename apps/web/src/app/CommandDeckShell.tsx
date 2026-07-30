import type { GameView, VoyageQuote } from '@archipelago/simulation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { KeyboardShortcutsModal } from '../components/KeyboardShortcutsModal';
import type { GameActions } from '../game/game-context';
import { CaptainsLogDrawer } from './CaptainsLogDrawer';
import { CommandDeck } from './CommandDeck';
import { IntelligencePanel } from './IntelligencePanel';
import { MoreDrawer } from './MoreDrawer';
import { MobileNavigation, NavigationRail } from './Navigation';
import { PricesModal } from './PricesModal';
import { ResourceBar } from './ResourceBar';
import type { CommandIntelligence } from './intelligence';
import type { ScreenState } from './screen-state';

type Overlay = 'more' | 'captains-log' | 'prices' | 'shortcuts' | null;

export function CommandDeckShell({
  view,
  actions,
  screenState,
  intelligence,
  quote,
  children,
}: {
  view: GameView;
  actions: GameActions;
  screenState: ScreenState;
  intelligence: CommandIntelligence;
  quote: VoyageQuote | null;
  children: ReactNode;
}) {
  const [overlay, setOverlay] = useState<Overlay>(null);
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
    setOverlay(nextOverlay);
  }

  function closeOverlay(): void {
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
    <div className="command-shell grid min-h-dvh grid-cols-1 grid-rows-[auto_1fr_auto] pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:grid-cols-[11rem_minmax(0,1fr)_20rem] lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:pb-0">
      <a
        href="#game-workspace"
        className="sr-only z-100 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:bg-parchment focus:p-3 focus:text-ink"
      >
        Skip to workspace
      </a>
      <ResourceBar view={view} onOpenProfile={() => openOverlay('more')} />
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
          onClose={closeOverlay}
          onOpenCaptainsLog={() => openOverlay('captains-log')}
          onOpenPrices={() => openOverlay('prices')}
          onOpenShortcuts={() => openOverlay('shortcuts')}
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
    </div>
  );
}
