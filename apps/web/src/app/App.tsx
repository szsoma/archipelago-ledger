import type { GameView } from '@archipelago/simulation';
import { useState, type ReactNode } from 'react';
import type { GameActions } from '../game/game-context';
import { ContractsScreen } from '../screens/ContractsScreen';
import { FleetScreen } from '../screens/FleetScreen';
import { JournalScreen } from '../screens/JournalScreen';
import { LedgerScreen } from '../screens/LedgerScreen';
import { MapScreen } from '../screens/MapScreen';
import { PortScreen } from '../screens/PortScreen';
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
    <div className="app-shell">
      <StatusBar view={view} />
      <main className="screen">{content[screen]}</main>
      <Navigation active={screen} onChange={setScreen} />
      <span className="visually-hidden" data-actions-ready={Boolean(actions)}>
        Game actions ready
      </span>
    </div>
  );
}
