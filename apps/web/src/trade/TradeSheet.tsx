import { GOODS_BY_ID, type GoodId } from '@archipelago/content';
import type { TradeQuote } from '@archipelago/simulation';
import { useEffect, useId, useState, type FormEvent } from 'react';
import type { GameActions } from '../game/game-context';

export function TradeSheet({
  goodId,
  side,
  actions,
  onClose,
}: {
  goodId: GoodId;
  side: 'buy' | 'sell';
  actions: GameActions;
  onClose: () => void;
}) {
  const headingId = useId();
  const [quantityInput, setQuantityInput] = useState('1');
  const [quote, setQuote] = useState<TradeQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const quantity = Number.parseInt(quantityInput, 10);

  useEffect(() => {
    let active = true;
    setQuote(null);
    setError(null);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError('Quantity must be a positive whole number');
      return;
    }
    void actions
      .quoteTrade({ goodId, side, quantity })
      .then((nextQuote) => {
        if (active) setQuote(nextQuote);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Quote failed');
        }
      });
    return () => {
      active = false;
    };
  }, [actions, goodId, quantity, side]);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!quote) return;
    setSubmitting(true);
    setError(null);
    try {
      await actions.command({
        type: 'TRADE',
        intent: { goodId, side, quantity },
      });
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Trade failed');
      setSubmitting(false);
    }
  }

  return (
    <dialog open aria-labelledby={headingId} className="trade-sheet">
      <form onSubmit={(event) => void submit(event)}>
        <h2 id={headingId}>
          {side === 'buy' ? 'Buy' : 'Sell'} {GOODS_BY_ID[goodId].name}
        </h2>
        <label>
          Quantity
          <input
            type="number"
            min="1"
            step="1"
            value={quantityInput}
            onChange={(event) => setQuantityInput(event.currentTarget.value)}
          />
        </label>
        {error ? <p role="alert">{error}</p> : null}
        {!error && !quote ? <p aria-live="polite">Calculating quote…</p> : null}
        {quote ? (
          <div aria-live="polite" className="quote">
            <p>Total: {quote.total} crowns</p>
            <p>
              First unit {quote.firstUnitPrice}; last unit {quote.lastUnitPrice}
            </p>
            <p>Cargo used after trade: {quote.capacityAfter}</p>
            <p>Average held cost after trade: {quote.averageCostAfter}</p>
            {quote.warning ? <p className="warning">{quote.warning}</p> : null}
          </div>
        ) : null}
        <div className="sticky-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={!quote || submitting}>
            {side === 'buy' ? 'Confirm purchase' : 'Confirm sale'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
