import {
  GOODS_BY_ID,
  PORTS_BY_ID,
  SHIP_CLASSES_BY_ID,
} from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';
import type { GameActions } from '../game/game-context';
import { useGameCommand } from '../game/use-game-command';
import { formatHour, formatHoursRemaining } from '../lib/format-hour';

const cardClass =
  'parchment-texture border-b-wood-900 border-r-wood-900 border-2 border-wood-300 bg-gradient-to-b from-wood-700 to-wood-900 p-3 text-foam shadow-[inset_0_0_0_1px_rgb(247_227_161_/_0.15)] rounded-frame';

export function ContractsScreen({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
  const { actionError, runCommand } = useGameCommand(
    actions,
    'Contract action failed',
  );

  if (view.location.kind === 'at-sea') {
    return (
      <section aria-labelledby="contracts-heading">
        <h2 id="contracts-heading">Contracts</h2>
        <p>Contracts can only be managed while docked in port.</p>
      </section>
    );
  }

  const portId = view.location.portId;
  const offeredHere = view.contracts.filter(
    (contract) =>
      contract.status === 'offered' && contract.sourcePortId === portId,
  );
  const activeContracts = view.contracts.filter(
    (contract) => contract.status === 'accepted',
  );

  return (
    <section aria-labelledby="contracts-heading">
      <h2 id="contracts-heading">Contract board</h2>
      <p>Current port: {PORTS_BY_ID[portId].name}</p>

      {actionError ? <p role="alert">{actionError}</p> : null}

      {offeredHere.length === 0 && activeContracts.length === 0 ? (
        <p>No actionable contracts at this port.</p>
      ) : null}

      {offeredHere.length > 0 ? (
        <>
          <h3>Offered at this port</h3>
          <ul className="grid list-none gap-3 p-0 lg:grid-cols-2">
            {offeredHere.map((contract) => (
              <li key={contract.id} className={cardClass}>
                <p>
                  Deliver {contract.quantity}{' '}
                  {GOODS_BY_ID[contract.goodId].name} to{' '}
                  {PORTS_BY_ID[contract.destinationPortId].name} by{' '}
                  {formatHour(contract.deadlineHour)} (
                  {formatHoursRemaining(contract.deadlineHour - view.nowHour)}
                  ).
                </p>
                <p>Reward: {contract.reward} crowns</p>
                <button
                  type="button"
                  className="ledger-btn"
                  onClick={() =>
                    void runCommand({
                      type: 'ACCEPT_CONTRACT',
                      contractId: contract.id,
                    })
                  }
                >
                  <span className="ledger-btn-text">Accept contract</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {activeContracts.length > 0 ? (
        <>
          <h3>Active contracts</h3>
          <ul className="grid list-none gap-3 p-0 lg:grid-cols-2">
            {activeContracts.map((contract) => {
              const atDestination = contract.destinationPortId === portId;
              const aboard = view.player.cargo[contract.goodId].quantity;
              return (
                <li key={contract.id} className={cardClass}>
                  <p>
                    Deliver {contract.quantity}{' '}
                    {GOODS_BY_ID[contract.goodId].name} to{' '}
                    {PORTS_BY_ID[contract.destinationPortId].name} by{' '}
                    {formatHour(contract.deadlineHour)} (
                    {formatHoursRemaining(
                      contract.deadlineHour - view.nowHour,
                    )}
                    ).
                  </p>
                  <p>
                    Reward: {contract.reward} crowns · Aboard: {aboard}/
                    {contract.quantity}
                  </p>
                  {atDestination ? (
                    <button
                      type="button"
                      className="ledger-btn"
                      disabled={aboard < contract.quantity}
                      onClick={() =>
                        void runCommand({
                          type: 'COMPLETE_CONTRACT',
                          contractId: contract.id,
                        })
                      }
                    >
                      <span className="ledger-btn-text">Complete contract</span>
                    </button>
                  ) : (
                    <p>
                      Sail to {PORTS_BY_ID[contract.destinationPortId].name} to
                      complete.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      <section aria-labelledby="fleet-status-heading" className="mt-4">
        <h3 id="fleet-status-heading">Fleet status</h3>
        <p>
          Current vessel: {view.player.ship.name} (
          {SHIP_CLASSES_BY_ID[view.player.ship.classId].name})
        </p>
      </section>
    </section>
  );
}
