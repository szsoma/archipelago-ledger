import { PORTS_BY_ID, ROUTES, type PortId } from '@archipelago/content';
import type {
  GameCommand,
  GameView,
  VoyageQuote,
} from '@archipelago/simulation';
import { useEffect, useRef, useState } from 'react';
import type { GameActions } from '../game/game-context';
import type { MapScene } from '../map/create-map-scene';

export function MapScreen({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<PortId | null>(null);
  const [quote, setQuote] = useState<VoyageQuote | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runCommand(command: GameCommand): Promise<void> {
    setError(null);
    try {
      await actions.command(command);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Voyage failed');
    }
  }

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let scene: MapScene | null = null;
    host.dataset.mapReady = 'false';
    void import('../map/create-map-scene')
      .then(({ createMapScene }) =>
        createMapScene(host, view.discoveredPortIds, setSelected),
      )
      .then((created) => {
        if (disposed) {
          created.destroy();
          return;
        }
        scene = created;
        host.dataset.mapReady = 'true';
      })
      .catch((reason: unknown) => {
        if (!disposed) {
          setError(
            reason instanceof Error ? reason.message : 'Map rendering failed',
          );
        }
      });
    return () => {
      disposed = true;
      delete host.dataset.mapReady;
      scene?.destroy();
    };
  }, [view.discoveredPortIds]);

  useEffect(() => {
    if (!selected || view.location.kind !== 'docked') {
      setQuote(null);
      return;
    }
    let active = true;
    setError(null);
    void actions
      .quoteVoyage(selected)
      .then((nextQuote) => {
        if (active) setQuote(nextQuote);
      })
      .catch((reason: unknown) => {
        if (active) {
          setQuote(null);
          setError(reason instanceof Error ? reason.message : 'Route failed');
        }
      });
    return () => {
      active = false;
    };
  }, [actions, selected, view.location.kind]);

  if (view.location.kind === 'at-sea') {
    const voyage = view.location.voyage;
    return (
      <section aria-labelledby="map-heading">
        <h2 id="map-heading">Regional map</h2>
        <p>
          Sailing from {PORTS_BY_ID[voyage.from].name} to{' '}
          {PORTS_BY_ID[voyage.to].name}; arrival at hour {voyage.arrivalHour}.
        </p>
        <button
          type="button"
          onClick={() => void runCommand({ type: 'ADVANCE_TO_EVENT' })}
        >
          Advance to arrival
        </button>
      </section>
    );
  }

  const currentPortId = view.location.portId;
  const destinations = ROUTES.flatMap((route) => {
    if (route.from === currentPortId) return [route.to];
    if (route.to === currentPortId) return [route.from];
    return [];
  });

  return (
    <section aria-labelledby="map-heading">
      <h2 id="map-heading">Regional map</h2>
      <div ref={hostRef} className="map-canvas" />
      <div className="map-controls">
        <h3>Direct routes from {PORTS_BY_ID[currentPortId].name}</h3>
        <ul className="cards">
          {destinations.map((portId) => (
            <li key={portId}>
              <button
                type="button"
                onClick={() => setSelected(portId)}
                aria-pressed={selected === portId}
              >
                Plot route to {PORTS_BY_ID[portId].name}
              </button>
            </li>
          ))}
        </ul>
        {error ? <p role="alert">{error}</p> : null}
        {quote ? (
          <div className="route-preview">
            <p>
              {quote.hours} hours · {quote.cost} crowns · {quote.risk} risk
            </p>
            {quote.discoversPort ? (
              <p>This voyage discovers a new port.</p>
            ) : null}
            <button
              type="button"
              onClick={() =>
                void runCommand({
                  type: 'DEPART',
                  destination: quote.to,
                })
              }
            >
              Depart
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
