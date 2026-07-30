import { PORTS_BY_ID } from '@archipelago/content';
import type { GameView, VoyageQuote } from '@archipelago/simulation';
import type { GameActions } from '../game/game-context';
import { useGameCommand } from '../game/use-game-command';
import { ScreenLink } from './ScreenLink';
import type { ScreenState } from './screen-state';

interface CommandDeckProps {
  view: GameView;
  actions: GameActions;
  screenState: ScreenState;
  quote: VoyageQuote | null;
  onOpenPrices: () => void;
}

const linkClassName = 'ledger-btn';

function LinkLabel({ children }: { children: string }) {
  return <span className="ledger-btn-text">{children}</span>;
}

export function CommandDeck({
  view,
  actions,
  screenState,
  quote,
  onOpenPrices,
}: CommandDeckProps) {
  const { actionError, runCommand } = useGameCommand(actions, 'Command failed');
  let commands;

  if (view.location.kind === 'at-sea') {
    commands = (
      <>
        <button
          type="button"
          className={linkClassName}
          onClick={() => void runCommand({ type: 'ADVANCE_TO_EVENT' })}
        >
          <LinkLabel>Advance to arrival</LinkLabel>
        </button>
        <ScreenLink screen="fleet" className={linkClassName}>
          <LinkLabel>Fleet</LinkLabel>
        </ScreenLink>
        <ScreenLink screen="contracts" className={linkClassName}>
          <LinkLabel>Contracts</LinkLabel>
        </ScreenLink>
      </>
    );
  } else {
    switch (screenState.screen) {
      case 'port':
        commands = (
          <>
            <ScreenLink screen="port" hash="#market" className={linkClassName}>
              <LinkLabel>Trade</LinkLabel>
            </ScreenLink>
            <ScreenLink screen="map" className={linkClassName}>
              <LinkLabel>Plot route</LinkLabel>
            </ScreenLink>
            <ScreenLink screen="contracts" className={linkClassName}>
              <LinkLabel>Contracts</LinkLabel>
            </ScreenLink>
            <ScreenLink screen="shipyard" className={linkClassName}>
              <LinkLabel>Shipyard</LinkLabel>
            </ScreenLink>
          </>
        );
        break;
      case 'map': {
        const destination = screenState.selectedPortId;
        const hasQuotedRemotePort =
          destination !== null &&
          destination !== view.location.portId &&
          quote?.to === destination;

        commands = hasQuotedRemotePort ? (
          <>
            <button
              type="button"
              className={linkClassName}
              onClick={() => void runCommand({ type: 'DEPART', destination })}
            >
              <LinkLabel>
                {`Sail to ${PORTS_BY_ID[destination].name}`}
              </LinkLabel>
            </button>
            <button
              type="button"
              className={linkClassName}
              onClick={onOpenPrices}
            >
              <LinkLabel>Compare prices</LinkLabel>
            </button>
            <ScreenLink screen="contracts" className={linkClassName}>
              <LinkLabel>Contracts</LinkLabel>
            </ScreenLink>
          </>
        ) : (
          <>
            <ScreenLink screen="port" className={linkClassName}>
              <LinkLabel>Current port</LinkLabel>
            </ScreenLink>
            <ScreenLink screen="contracts" className={linkClassName}>
              <LinkLabel>Contracts</LinkLabel>
            </ScreenLink>
            <ScreenLink screen="fleet" className={linkClassName}>
              <LinkLabel>Fleet</LinkLabel>
            </ScreenLink>
          </>
        );
        break;
      }
      case 'fleet':
        commands = (
          <>
            <ScreenLink screen="fleet" hash="#cargo" className={linkClassName}>
              <LinkLabel>Cargo</LinkLabel>
            </ScreenLink>
            <ScreenLink screen="map" className={linkClassName}>
              <LinkLabel>Plot route</LinkLabel>
            </ScreenLink>
            <ScreenLink screen="shipyard" className={linkClassName}>
              <LinkLabel>Shipyard</LinkLabel>
            </ScreenLink>
            <ScreenLink screen="ledger" className={linkClassName}>
              <LinkLabel>Ledger</LinkLabel>
            </ScreenLink>
          </>
        );
        break;
      case 'contracts':
        commands = (
          <>
            <ScreenLink screen="port" className={linkClassName}>
              <LinkLabel>Port</LinkLabel>
            </ScreenLink>
            <ScreenLink screen="map" className={linkClassName}>
              <LinkLabel>Plot route</LinkLabel>
            </ScreenLink>
            <ScreenLink screen="fleet" className={linkClassName}>
              <LinkLabel>Fleet</LinkLabel>
            </ScreenLink>
          </>
        );
        break;
      case 'ledger':
        commands = (
          <>
            <ScreenLink screen="port" className={linkClassName}>
              <LinkLabel>Port</LinkLabel>
            </ScreenLink>
            <ScreenLink screen="fleet" className={linkClassName}>
              <LinkLabel>Fleet</LinkLabel>
            </ScreenLink>
            <button
              type="button"
              className={linkClassName}
              onClick={onOpenPrices}
            >
              <LinkLabel>Prices</LinkLabel>
            </button>
          </>
        );
        break;
      case 'shipyard':
        commands = null;
        break;
    }
  }

  return (
    <>
      <nav className="command-deck" aria-label="Context commands">
        {commands}
      </nav>
      {actionError ? <p role="alert">{actionError}</p> : null}
    </>
  );
}
