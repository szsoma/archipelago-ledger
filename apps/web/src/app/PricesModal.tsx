import { GOODS, PORTS_BY_ID } from '@archipelago/content';
import { priceAtStock, type GameView } from '@archipelago/simulation';
import { useId } from 'react';
import { Modal } from '../components/Modal';

export function PricesModal({
  view,
  onClose,
}: {
  view: GameView;
  onClose: () => void;
}) {
  const headingId = useId();
  const currentPortId =
    view.location.kind === 'docked' ? view.location.portId : null;
  const portIds = view.discoveredPortIds
    .slice()
    .sort((a, b) => PORTS_BY_ID[a].name.localeCompare(PORTS_BY_ID[b].name));

  return (
    <Modal
      labelledBy={headingId}
      onClose={onClose}
      className="fixed inset-x-0 top-0 bottom-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[min(100%-2rem,72rem)] overflow-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-700 p-1 text-foam shadow-[inset_0_0_0_2px_var(--color-wood-900),0_6px_0_rgb(0_0_0_/_0.4)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]"
    >
      <div className="flex items-center justify-between gap-4 border-b-(--spacing-frame-border) border-brass p-3 px-4">
        <h2
          id={headingId}
          className="m-0 text-parchment tracking-wide [text-shadow:0_2px_0_rgb(0_0_0_/_0.45)]"
        >
          Market prices
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close prices"
          className="ledger-btn px-5 py-3"
        >
          <span className="ledger-btn-text text-lg leading-none">✕</span>
        </button>
      </div>

      <div className="parchment-texture m-3 overflow-x-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-parchment to-[#e6c88f] p-1 shadow-[inset_0_0_0_2px_var(--color-wood-500),0_4px_0_rgb(0_0_0_/_0.35)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]">
        <table className="w-full border-collapse text-ink">
          <caption className="p-2 text-left font-bold tracking-wide">
            Buy and sell prices in discovered ports
          </caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="border-b-(--spacing-frame-border) border-wood-500 p-2 text-left"
              >
                Port
              </th>
              {GOODS.map((good) => (
                <th
                  key={good.id}
                  scope="col"
                  className="border-b-(--spacing-frame-border) border-wood-500 p-2 text-center whitespace-nowrap"
                >
                  {good.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {portIds.map((portId) => {
              const market = view.markets[portId];
              if (!market) return null;
              const isCurrent = portId === currentPortId;
              return (
                <tr
                  key={portId}
                  className={isCurrent ? 'bg-parchment-deep/40' : undefined}
                >
                  <th
                    scope="row"
                    className="border-b-2 border-parchment-deep p-2 text-left"
                  >
                    {PORTS_BY_ID[portId].name}
                    {isCurrent ? (
                      <span className="sr-only"> (current port)</span>
                    ) : null}
                  </th>
                  {GOODS.map((good) => {
                    const buy = priceAtStock(
                      good.id,
                      market.stock[good.id],
                      'buy',
                    );
                    const sell = priceAtStock(
                      good.id,
                      market.stock[good.id],
                      'sell',
                    );
                    return (
                      <td
                        key={good.id}
                        className="border-b-2 border-parchment-deep p-2 text-center whitespace-nowrap"
                      >
                        <span className="sr-only">Buy </span>
                        <span className="font-bold text-green-800">{buy}</span>
                        <span aria-hidden="true"> / </span>
                        <span className="sr-only">Sell </span>
                        <span className="font-bold text-red-800">{sell}</span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
