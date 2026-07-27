import {
  GOODS,
  PORTS_BY_ID,
  SHIP_CLASSES,
  SHIP_CLASSES_BY_ID,
  type GoodId,
} from '@archipelago/content';
import {
  priceAtStock,
  type GameCommand,
  type GameView,
} from '@archipelago/simulation';
import { useState } from 'react';
import type { GameActions } from '../game/game-context';
import { TradeSheet } from '../trade/TradeSheet';

interface SelectedTrade {
  goodId: GoodId;
  side: 'buy' | 'sell';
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
  const [actionError, setActionError] = useState<string | null>(null);

  async function runCommand(command: GameCommand): Promise<void> {
    setActionError(null);
    try {
      await actions.command(command);
    } catch (reason) {
      setActionError(
        reason instanceof Error ? reason.message : 'Port action failed',
      );
    }
  }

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
  const localContracts = view.contracts.filter(
    (contract) =>
      (contract.status === 'offered' && contract.sourcePortId === portId) ||
      (contract.status === 'accepted' && contract.destinationPortId === portId),
  );
  const currentShip = SHIP_CLASSES_BY_ID[view.player.ship.classId];

  return (
    <section aria-labelledby="port-heading">
      <h2 id="port-heading">{PORTS_BY_ID[portId].name}</h2>
      <figure className="port-hero">
        <img
          src="/art/town.jpg"
          alt={`Harbor view over ${PORTS_BY_ID[portId].name}`}
          loading="lazy"
        />
      </figure>
      {actionError ? <p role="alert">{actionError}</p> : null}

      <div className="table-scroll">
        <table>
          <caption>Current market</caption>
          <thead>
            <tr>
              <th scope="col">Good</th>
              <th scope="col">Stock</th>
              <th scope="col">Buy</th>
              <th scope="col">Sell</th>
              <th scope="col">Trade</th>
            </tr>
          </thead>
          <tbody>
            {GOODS.map((good) => (
              <tr key={good.id}>
                <th scope="row">{good.name}</th>
                <td>{market.stock[good.id]}</td>
                <td>{priceAtStock(good.id, market.stock[good.id], 'buy')}</td>
                <td>{priceAtStock(good.id, market.stock[good.id], 'sell')}</td>
                <td className="button-pair">
                  <button
                    type="button"
                    aria-label={`Buy ${good.name}`}
                    onClick={() =>
                      setSelectedTrade({ goodId: good.id, side: 'buy' })
                    }
                  >
                    Buy
                  </button>
                  <button
                    type="button"
                    aria-label={`Sell ${good.name}`}
                    disabled={view.player.cargo[good.id].quantity === 0}
                    onClick={() =>
                      setSelectedTrade({ goodId: good.id, side: 'sell' })
                    }
                  >
                    Sell
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section aria-labelledby="contracts-heading">
        <h3 id="contracts-heading">Contract board</h3>
        {localContracts.length === 0 ? (
          <p>No actionable contracts at this port.</p>
        ) : (
          <ul className="cards">
            {localContracts.map((contract) => (
              <li key={contract.id}>
                <p>
                  Deliver {contract.quantity} {contract.goodId} from{' '}
                  {PORTS_BY_ID[contract.sourcePortId].name} to{' '}
                  {PORTS_BY_ID[contract.destinationPortId].name} by hour{' '}
                  {contract.deadlineHour}.
                </p>
                <p>Reward: {contract.reward} crowns</p>
                <button
                  type="button"
                  disabled={
                    contract.status === 'accepted' &&
                    view.player.cargo[contract.goodId].quantity <
                      contract.quantity
                  }
                  onClick={() =>
                    void runCommand(
                      contract.status === 'offered'
                        ? {
                            type: 'ACCEPT_CONTRACT',
                            contractId: contract.id,
                          }
                        : {
                            type: 'COMPLETE_CONTRACT',
                            contractId: contract.id,
                          },
                    )
                  }
                >
                  {contract.status === 'offered'
                    ? 'Accept contract'
                    : 'Complete contract'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="shipyard-heading">
        <h3 id="shipyard-heading">Shipyard</h3>
        <p>
          Current vessel: {currentShip.name}, capacity{' '}
          {currentShip.cargoCapacity}.
        </p>
        <ul className="cards">
          {SHIP_CLASSES.filter(
            (shipClass) => shipClass.id !== currentShip.id,
          ).map((shipClass) => {
            const tradeIn = Math.floor(currentShip.purchasePrice / 2);
            const total = Math.max(0, shipClass.purchasePrice - tradeIn);
            return (
              <li key={shipClass.id}>
                <p>
                  {shipClass.name}: {shipClass.cargoCapacity} cargo,{' '}
                  {shipClass.speedRating} speed.
                </p>
                <button
                  type="button"
                  disabled={view.player.money < total}
                  onClick={() =>
                    void runCommand({
                      type: 'BUY_SHIP',
                      classId: shipClass.id,
                    })
                  }
                >
                  Buy {shipClass.name} for {total}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {selectedTrade ? (
        <TradeSheet
          {...selectedTrade}
          actions={actions}
          onClose={() => setSelectedTrade(null)}
        />
      ) : null}
    </section>
  );
}
