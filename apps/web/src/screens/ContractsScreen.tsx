import {
  GOODS_BY_ID,
  PORTS_BY_ID,
  SHIP_CLASSES_BY_ID,
} from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';
import { useGameCommand } from '../game/use-game-command';
import type { GameActions } from '../game/game-context';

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
  const localContracts = view.contracts.filter(
    (contract) =>
      (contract.status === 'offered' && contract.sourcePortId === portId) ||
      (contract.status === 'accepted' && contract.destinationPortId === portId),
  );

  return (
    <section aria-labelledby="contracts-heading">
      <h2 id="contracts-heading">Contract board</h2>
      <p>Current port: {PORTS_BY_ID[portId].name}</p>

      {actionError ? <p role="alert">{actionError}</p> : null}

      {localContracts.length === 0 ? (
        <p>No actionable contracts at this port.</p>
      ) : (
        <ul className="grid list-none gap-3 p-0 lg:grid-cols-2">
          {localContracts.map((contract) => (
            <li
              key={contract.id}
              className="border-b-wood-900 border-r-wood-900 border-2 border-wood-300 bg-gradient-to-b from-wood-700 to-wood-900 p-3 text-foam shadow-[inset_0_0_0_1px_rgb(247_227_161_/_0.15)] rounded-frame"
            >
              <p>
                Deliver {contract.quantity} {GOODS_BY_ID[contract.goodId].name}{' '}
                from {PORTS_BY_ID[contract.sourcePortId].name} to{' '}
                {PORTS_BY_ID[contract.destinationPortId].name} by hour{' '}
                {contract.deadlineHour}.
              </p>
              <p>Reward: {contract.reward} crowns</p>
              <button
                type="button"
                className="ledger-btn"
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
                <span className="ledger-btn-text">
                  {contract.status === 'offered'
                    ? 'Accept contract'
                    : 'Complete contract'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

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
