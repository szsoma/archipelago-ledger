import {
  SHIP_CLASSES,
  SHIP_CLASSES_BY_ID,
} from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';
import { useId, useState } from 'react';
import type { GameActions } from '../game/game-context';
import { useGameCommand } from '../game/use-game-command';
import { Modal } from '../components/Modal';

interface PendingShip {
  classId: 'cutter' | 'schooner' | 'caravel' | 'brig' | 'barque';
  total: number;
}

export function ShipyardScreen({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
  const [pendingShip, setPendingShip] = useState<PendingShip | null>(null);
  const confirmHeadingId = useId();
  const { actionError, runCommand } = useGameCommand(
    actions,
    'Ship purchase failed',
  );

  if (view.location.kind !== 'docked') {
    return (
      <section aria-labelledby="shipyard-heading">
        <h2 id="shipyard-heading">Shipyard</h2>
        <p>Shipyard services are only available while docked in port.</p>
      </section>
    );
  }

  const currentShip = SHIP_CLASSES_BY_ID[view.player.ship.classId];
  const cargoUsed = Object.values(view.player.cargo).reduce(
    (total, position) => total + position.quantity,
    0,
  );

  return (
    <section aria-labelledby="shipyard-heading">
      <h2 id="shipyard-heading">Shipyard</h2>
      {actionError ? <p role="alert">{actionError}</p> : null}

      <div className="mb-4 border-b-wood-900 border-r-wood-900 border-2 border-wood-300 bg-gradient-to-b from-wood-700 to-wood-900 p-3 text-foam shadow-[inset_0_0_0_1px_rgb(247_227_161_/_0.15)] rounded-frame">
        <h3>Current vessel</h3>
        <img
          src={currentShip.image}
          alt=""
          className="mb-2 aspect-video w-full object-cover render-pixelated"
          loading="lazy"
        />
        <p>
          <strong>{view.player.ship.name}</strong> ({currentShip.name})
        </p>
        <ul className="list-disc pl-5">
          <li>Cargo capacity: {currentShip.cargoCapacity}</li>
          <li>Speed rating: {currentShip.speedRating}</li>
          <li>Daily upkeep: {currentShip.dailyUpkeep} Réal</li>
          <li>Cannons: {currentShip.cannons}</li>
        </ul>
      </div>

      <h3>Available ships</h3>
      <ul className="grid list-none gap-3 p-0 lg:grid-cols-2">
        {SHIP_CLASSES.filter((shipClass) => shipClass.id !== currentShip.id).map(
          (shipClass) => {
            const tradeIn = Math.floor(currentShip.purchasePrice * 0.6);
            const total = Math.max(0, shipClass.purchasePrice - tradeIn);
            const fitsCargo = cargoUsed <= shipClass.cargoCapacity;
            return (
              <li
                key={shipClass.id}
                className="parchment-texture border-b-wood-900 border-r-wood-900 border-2 border-wood-300 bg-gradient-to-b from-wood-700 to-wood-900 p-3 text-foam shadow-[inset_0_0_0_1px_rgb(247_227_161_/_0.15)] rounded-frame"
              >
                <img
                  src={shipClass.image}
                  alt=""
                  className="mb-2 aspect-video w-full object-cover render-pixelated"
                  loading="lazy"
                />
                <h4>{shipClass.name}</h4>
                <ul className="list-disc pl-5">
                  <li>Cargo capacity: {shipClass.cargoCapacity}</li>
                  <li>Speed rating: {shipClass.speedRating}</li>
                  <li>Daily upkeep: {shipClass.dailyUpkeep} Réal</li>
                  <li>Cannons: {shipClass.cannons}</li>
                </ul>
                <button
                  type="button"
                  className="ledger-btn mt-2"
                  disabled={view.player.money < total || !fitsCargo}
                  title={
                    fitsCargo
                      ? undefined
                      : 'Your current cargo does not fit in this vessel'
                  }
                  onClick={() =>
                    setPendingShip({ classId: shipClass.id, total })
                  }
                >
                  <span className="ledger-btn-text">
                    Buy for {total} Réal
                  </span>
                </button>
              </li>
            );
          },
        )}
      </ul>

      {pendingShip ? (
        <Modal
          labelledBy={confirmHeadingId}
          onClose={() => setPendingShip(null)}
          className="fixed inset-x-0 top-0 bottom-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[min(100%-2rem,32rem)] overflow-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-700 p-4 text-foam shadow-[inset_0_0_0_2px_var(--color-wood-900),0_6px_0_rgb(0_0_0_/_0.4)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]"
        >
          <h2 id={confirmHeadingId} className="text-parchment">
            Confirm ship purchase
          </h2>
          {(() => {
            const shipClass = SHIP_CLASSES_BY_ID[pendingShip.classId];
            return (
              <>
                <p>
                  Buy the <strong>{shipClass.name}</strong>?
                </p>
                <ul className="list-disc pl-5">
                  <li>Cargo capacity: {shipClass.cargoCapacity}</li>
                  <li>Speed rating: {shipClass.speedRating}</li>
                  <li>Daily upkeep: {shipClass.dailyUpkeep} Réal</li>
                  <li>Cannons: {shipClass.cannons}</li>
                </ul>
                <p>Total after trade-in: {pendingShip.total} Réal</p>
              </>
            );
          })()}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              className="ledger-btn"
              onClick={() => setPendingShip(null)}
            >
              <span className="ledger-btn-text">Cancel</span>
            </button>
            <button
              type="button"
              className="ledger-btn"
              onClick={() => {
                void runCommand({
                  type: 'BUY_SHIP',
                  classId: pendingShip.classId,
                });
                setPendingShip(null);
              }}
            >
              <span className="ledger-btn-text">Confirm purchase</span>
            </button>
          </div>
        </Modal>
      ) : null}
    </section>
  );
}
