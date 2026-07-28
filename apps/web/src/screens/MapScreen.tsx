import { PORTS_BY_ID, ROUTES, type PortId } from '@archipelago/content';
import type { GameView, VoyageQuote } from '@archipelago/simulation';
import { useEffect, useRef, useState } from 'react';
import type { GameActions } from '../game/game-context';
import { useGameCommand } from '../game/use-game-command';
import { formatHour } from '../lib/format-hour';
import { formatArrivalETA, formatVoyageDuration } from '../lib/format-time';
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
  const { actionError, runCommand } = useGameCommand(actions, 'Voyage failed');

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
    setQuote(null);
    if (!selected || view.location.kind !== 'docked') {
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
          {PORTS_BY_ID[voyage.to].name}; arrival{' '}
          {formatHour(voyage.arrivalHour)}.
        </p>
        <button
          type="button"
          className="ledger-btn"
          onClick={() => void runCommand({ type: 'ADVANCE_TO_EVENT' })}
        >
          <span className="ledger-btn-text">Advance to arrival</span>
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
      <div
        ref={hostRef}
        className="map-canvas relative min-h-72 w-full overflow-hidden border-(--spacing-frame-border) border-brass bg-sea-950 shadow-[inset_0_0_0_2px_var(--color-wood-900),0_4px_0_rgb(0_0_0_/_0.35)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]"
        style={{
          aspectRatio: '8 / 5',
          backgroundImage:
            "linear-gradient(rgb(11 37 71 / 0.28), rgb(11 37 71 / 0.28)), url('/art/caribbean.gif')",
          backgroundPosition: 'center',
          backgroundSize: 'cover',
          imageRendering: 'pixelated',
        }}
      />
      <div className="mt-4">
        <h3>Direct routes from {PORTS_BY_ID[currentPortId].name}</h3>
        <ul className="grid list-none gap-3 p-0">
          {destinations.map((portId) => (
            <li
              key={portId}
              className="border-b-wood-900 border-r-wood-900 border-2 border-wood-300 bg-gradient-to-b from-wood-700 to-wood-900 p-3 text-foam shadow-[inset_0_0_0_1px_rgb(247_227_161_/_0.15)] rounded-frame"
            >
              <button
                type="button"
                className="ledger-btn"
                onClick={() => setSelected(portId)}
                aria-pressed={selected === portId}
              >
                <span className="ledger-btn-text">
                  Plot route to {PORTS_BY_ID[portId].name}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {error ? <p role="alert">{error}</p> : null}
        {actionError ? <p role="alert">{actionError}</p> : null}
        {quote ? (
          <div className="mt-4 border-l-[0.375rem] border-coral bg-parchment p-3 font-semibold text-ink shadow-[0_4px_0_rgb(0_0_0_/_0.35)]">
            <p>
              {formatVoyageDuration(quote.hours)} · {quote.cost} crowns ·{' '}
              {quote.risk} risk
            </p>
            {quote.discoversPort ? (
              <p>This voyage discovers a new port.</p>
            ) : null}
            <button
              type="button"
              className="ledger-btn"
              onClick={() =>
                void runCommand({
                  type: 'DEPART',
                  destination: quote.to,
                })
              }
            >
              <span className="ledger-btn-text">Depart</span>
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
