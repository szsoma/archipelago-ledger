import {
  GOODS,
  PORTS_BY_ID,
  SHIP_CLASSES,
  SHIP_CLASSES_BY_ID,
  type GoodId,
  type ShipClassId,
} from '@archipelago/content';
import { priceAtStock, type GameView } from '@archipelago/simulation';
import { useId, useState } from 'react';
import type { GameActions } from '../game/game-context';
import { useGameCommand } from '../game/use-game-command';
import { Modal } from '../components/Modal';
import { TradeSheet } from '../trade/TradeSheet';

interface SelectedTrade {
  goodId: GoodId;
  side: 'buy' | 'sell';
}

interface PendingShip {
  classId: ShipClassId;
  total: number;
}

export function PortScreen({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
  const [selectedTrade, setSelectedTrade] = useState<SelectedTrade | null>(
    null,
  );
  const [pendingShip, setPendingShip] = useState<PendingShip | null>(null);
  const shipConfirmHeadingId = useId();
  const { actionError, runCommand } = useGameCommand(
    actions,
    'Port action failed',
  );

  if (view.location.kind !== 'docked') {
    return (
      <section aria-labelledby="port-heading">
        <h2 id="port-heading">At sea</h2>
        <p>Advance to the next arrival to use port services.</p>
      </section>
    );
  }

  const portId = view.location.portId;
  const market = view.markets[portId];
  if (!market) throw new Error(`Missing known market ${portId}`);
  const currentShip = SHIP_CLASSES_BY_ID[view.player.ship.classId];
  const cargoUsed = Object.values(view.player.cargo).reduce(
    (total, position) => total + position.quantity,
    0,
  );

  return (
    <section aria-labelledby="port-heading">
      <h2 id="port-heading">{PORTS_BY_ID[portId].name}</h2>
      <figure className="mb-4 overflow-hidden border-(--spacing-frame-border) border-brass shadow-[inset_0_0_0_2px_var(--color-wood-900),0_4px_0_rgb(0_0_0_/_0.35)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]">
        <img
          src="/art/town.jpg"
          alt={`Harbor view over ${PORTS_BY_ID[portId].name}`}
          loading="lazy"
          className="block aspect-[8/3] w-full object-cover render-pixelated"
        />
      </figure>
      {actionError ? <p role="alert">{actionError}</p> : null}

      <div className="parchment-texture overflow-x-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-parchment to-[#e6c88f] p-1 shadow-[inset_0_0_0_2px_var(--color-wood-500),0_4px_0_rgb(0_0_0_/_0.35)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]">
        <table className="w-full border-collapse text-ink">
          <caption className="p-2 text-left font-bold tracking-wide">
            Current market
          </caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="border-b-(--spacing-frame-border) border-wood-500 p-2 text-left"
              >
                Good
              </th>
              <th
                scope="col"
                className="border-b-(--spacing-frame-border) border-wood-500 p-2 text-left"
              >
                Stock
              </th>
              <th
                scope="col"
                className="border-b-(--spacing-frame-border) border-wood-500 p-2 text-left"
              >
                Buy
              </th>
              <th
                scope="col"
                className="border-b-(--spacing-frame-border) border-wood-500 p-2 text-left"
              >
                Sell
              </th>
              <th
                scope="col"
                className="border-b-(--spacing-frame-border) border-wood-500 p-2 text-left"
              >
                Trade
              </th>
            </tr>
          </thead>
          <tbody>
            {GOODS.map((good) => (
              <tr key={good.id}>
                <th
                  scope="row"
                  className="border-b-2 border-parchment-deep p-2 text-left"
                >
                  <img
                    src={`/icons/${good.id}.png`}
                    alt=""
                    width={20}
                    height={20}
                    loading="lazy"
                    className="mr-1 inline h-5 w-5 align-middle render-pixelated"
                  />
                  {good.name}
                </th>
                <td className="border-b-2 border-parchment-deep p-2">
                  {market.stock[good.id]}
                </td>
                <td className="border-b-2 border-parchment-deep p-2">
                  {priceAtStock(good.id, market.stock[good.id], 'buy')}
                </td>
                <td className="border-b-2 border-parchment-deep p-2">
                  {priceAtStock(good.id, market.stock[good.id], 'sell')}
                </td>
                <td className="border-b-2 border-parchment-deep p-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      aria-label={`Buy ${good.name}`}
                      className="ledger-btn px-3 py-2"
                      disabled={market.stock[good.id] === 0}
                      onClick={() =>
                        setSelectedTrade({ goodId: good.id, side: 'buy' })
                      }
                    >
                      <span className="ledger-btn-text text-xs">Buy</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Sell ${good.name}`}
                      className="ledger-btn px-3 py-2"
                      disabled={view.player.cargo[good.id].quantity === 0}
                      onClick={() =>
                        setSelectedTrade({ goodId: good.id, side: 'sell' })
                      }
                    >
                      <span className="ledger-btn-text text-xs">Sell</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section aria-labelledby="shipyard-heading" className="mt-4">
        <h3 id="shipyard-heading">Shipyard</h3>
        <p>
          Current vessel: {currentShip.name}, capacity{' '}
          {currentShip.cargoCapacity}.
        </p>
        <ul className="grid list-none gap-3 p-0 lg:grid-cols-2">
          {SHIP_CLASSES.filter(
            (shipClass) => shipClass.id !== currentShip.id,
          ).map((shipClass) => {
            const tradeIn = Math.floor(currentShip.purchasePrice * 0.6);
            const total = Math.max(0, shipClass.purchasePrice - tradeIn);
            const fitsCargo = cargoUsed <= shipClass.cargoCapacity;
            return (
              <li
                key={shipClass.id}
                className="border-b-wood-900 border-r-wood-900 border-2 border-wood-300 bg-gradient-to-b from-wood-700 to-wood-900 p-3 text-foam shadow-[inset_0_0_0_1px_rgb(247_227_161_/_0.15)] rounded-frame"
              >
                <p>
                  {shipClass.name}: {shipClass.cargoCapacity} cargo,{' '}
                  {shipClass.speedRating} speed.
                </p>
                <button
                  type="button"
                  className="ledger-btn"
                  disabled={view.player.money < total || !fitsCargo}
                  title={
                    fitsCargo
                      ? undefined
                      : 'Your current cargo does not fit in this vessel'
                  }
                  onClick={() => setPendingShip({ classId: shipClass.id, total })}
                >
                  <span className="ledger-btn-text">
                    Buy {shipClass.name} for {total}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {pendingShip ? (
        <Modal
          labelledBy={shipConfirmHeadingId}
          onClose={() => setPendingShip(null)}
          className="fixed inset-x-0 top-0 bottom-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[min(100%-2rem,32rem)] overflow-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-700 p-4 text-foam shadow-[inset_0_0_0_2px_var(--color-wood-900),0_6px_0_rgb(0_0_0_/_0.4)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]"
        >
          <h2 id={shipConfirmHeadingId} className="text-parchment">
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
                  <li>Daily upkeep: {shipClass.dailyUpkeep} crowns</li>
                </ul>
                <p>Total after trade-in: {pendingShip.total} crowns</p>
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

      {selectedTrade ? (
        <TradeSheet
          {...selectedTrade}
          money={view.player.money}
          maxByCapacity={
            selectedTrade.side === 'buy'
              ? Math.min(
                  market.stock[selectedTrade.goodId],
                  currentShip.cargoCapacity - cargoUsed,
                )
              : view.player.cargo[selectedTrade.goodId].quantity
          }
          actions={actions}
          onClose={() => setSelectedTrade(null)}
        />
      ) : null}
    </section>
  );
}
