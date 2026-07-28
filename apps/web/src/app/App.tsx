import type { GameView } from '@archipelago/simulation';
import { useState, type ReactNode } from 'react';
import type { GameActions } from '../game/game-context';
import { ContractsScreen } from '../screens/ContractsScreen';
import { FleetScreen } from '../screens/FleetScreen';
import { JournalScreen } from '../screens/JournalScreen';
import { LedgerScreen } from '../screens/LedgerScreen';
import { MapScreen } from '../screens/MapScreen';
import { PortScreen } from '../screens/PortScreen';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Navigation, type ScreenId } from './Navigation';
import { StatusBar } from './StatusBar';

export function App({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
  const [screen, setScreen] = useState<ScreenId>('map');
  const content = {
    map: <MapScreen view={view} actions={actions} />,
    port: <PortScreen view={view} actions={actions} />,
    contracts: <ContractsScreen view={view} actions={actions} />,
    fleet: <FleetScreen view={view} />,
    ledger: <LedgerScreen view={view} />,
    journal: <JournalScreen view={view} actions={actions} />,
  } satisfies Record<ScreenId, ReactNode>;

  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr_auto] pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:grid-cols-[11rem_1fr] lg:grid-rows-[auto_1fr] lg:pb-0">
      <StatusBar view={view} />
      <main className="mx-auto w-full max-w-6xl overflow-auto p-4">
        <ErrorBoundary>{content[screen]}</ErrorBoundary>
      </main>
      <Navigation active={screen} onChange={setScreen} />
      <span className="sr-only" data-actions-ready={Boolean(actions)}>
        Game actions ready
      </span>
    </div>
  );
}
