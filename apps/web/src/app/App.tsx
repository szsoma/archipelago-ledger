import type { GameView } from '@archipelago/simulation';
import { useEffect, useMemo, type ReactNode } from 'react';
import { useAuth } from '../auth/AuthProvider';
import type { GameActions } from '../game/game-context';
import { useGame } from '../game/game-context';
import { ContractsScreen } from '../screens/ContractsScreen';
import { FleetScreen } from '../screens/FleetScreen';
import { LedgerScreen } from '../screens/LedgerScreen';
import { MapScreen } from '../screens/MapScreen';
import { PortScreen } from '../screens/PortScreen';
import { ShipyardScreen } from '../screens/ShipyardScreen';
import { CommandDeckShell } from './CommandDeckShell';
import { buildIntelligence } from './intelligence';
import {
  navigateToScreen,
  selectPort,
  useScreenState,
  type PrimaryScreenId,
  type ScreenId,
} from './screen-state';
import { useVoyageQuote } from './use-voyage-quote';

const SCREEN_SHORTCUTS: Record<string, PrimaryScreenId> = {
  '1': 'map',
  '2': 'port',
  '3': 'fleet',
  '4': 'contracts',
  '5': 'ledger',
};

export function App({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
  const screenState = useScreenState();
  const { selectedPortId } = screenState;
  const { quote, quoteError } = useVoyageQuote(view, actions, selectedPortId);
  const intelligence = useMemo(
    () => buildIntelligence(view, selectedPortId),
    [view, selectedPortId],
  );
  const {
    state: authState,
    requestCode,
    verifyCode,
    resetToGuest,
    signOut,
  } = useAuth();
  const { syncState, saveActions } = useGame();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.repeat ||
        (event.target instanceof Element &&
          event.target.matches(
            "input, textarea, select, [contenteditable='true']",
          ))
      ) {
        return;
      }

      if (event.key === '?') {
        event.preventDefault();
        window.dispatchEvent(new Event('archipelago:shortcuts'));
        return;
      }

      const nextScreen = SCREEN_SHORTCUTS[event.key];
      if (nextScreen) {
        event.preventDefault();
        navigateToScreen({ screen: nextScreen });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const content = {
    map: (
      <MapScreen
        view={view}
        actions={actions}
        selectedPortId={selectedPortId}
        quote={quote}
        quoteError={quoteError}
        onSelectPort={selectPort}
      />
    ),
    port: <PortScreen view={view} actions={actions} />,
    shipyard: <ShipyardScreen view={view} actions={actions} />,
    contracts: <ContractsScreen view={view} actions={actions} />,
    fleet: <FleetScreen view={view} />,
    ledger: <LedgerScreen view={view} />,
  } satisfies Record<ScreenId, ReactNode>;

  return (
    <CommandDeckShell
      view={view}
      actions={actions}
      saveActions={saveActions}
      screenState={screenState}
      intelligence={intelligence}
      quote={quote}
      authState={authState}
      syncState={syncState}
      requestCode={requestCode}
      verifyCode={verifyCode}
      resetToGuest={resetToGuest}
      signOut={signOut}
    >
      {content[screenState.screen]}
    </CommandDeckShell>
  );
}
