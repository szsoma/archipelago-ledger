import { GOODS, PORTS_BY_ID, type PortId } from '@archipelago/content';
import { priceAtStock, type GameView } from '@archipelago/simulation';
import { useEffect, useId, useRef } from 'react';

export function PricesModal({
  view,
  onClose,
}: {
  view: GameView;
  onClose: () => void;
}) {
  const headingId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const portIds = view.discoveredPortIds.slice().sort((a, b) =>
    PORTS_BY_ID[a].name.localeCompare(PORTS_BY_ID[b].name),
  );

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    headingRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab') return;
      const modal = headingRef.current?.closest('.prices-modal');
      if (!(modal instanceof HTMLElement)) return;
      const focusable = Array.from(
        modal.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      const current = document.activeElement;

      if (event.shiftKey && current === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  return (
    <div className="prices-modal" role="dialog" aria-modal="true" aria-labelledby={headingId}>
      <div className="prices-modal-panel">
        <div className="prices-modal-header">
          <h2 id={headingId} tabIndex={-1} ref={headingRef}>
            Market prices
          </h2>
          <button type="button" ref={closeRef} onClick={onClose} aria-label="Close prices">
            ✕
          </button>
        </div>

        <div className="table-scroll prices-modal-table">
          <table>
            <caption>Buy and sell prices in discovered ports</caption>
            <thead>
              <tr>
                <th scope="col">Port</th>
                {GOODS.map((good) => (
                  <th key={good.id} scope="col" title={good.name}>
                    {good.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {portIds.map((portId: PortId) => {
                const market = view.markets[portId];
                if (!market) return null;
                return (
                  <tr key={portId}>
                    <th scope="row">{PORTS_BY_ID[portId].name}</th>
                    {GOODS.map((good) => {
                      const buy = priceAtStock(good.id, market.stock[good.id], 'buy');
                      const sell = priceAtStock(good.id, market.stock[good.id], 'sell');
                      return (
                        <td key={good.id} title={`Buy ${buy} · Sell ${sell}`}>
                          <span className="price-buy">{buy}</span>
                          <span aria-hidden="true"> / </span>
                          <span className="price-sell">{sell}</span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
