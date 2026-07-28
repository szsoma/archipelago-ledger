import { GOODS_BY_ID, type GoodId } from '@archipelago/content';
import type { TradeQuote } from '@archipelago/simulation';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { Modal } from '../components/Modal';
import type { GameActions } from '../game/game-context';

export function TradeSheet({
  goodId,
  side,
  money,
  maxByCapacity,
  actions,
  onClose,
}: {
  goodId: GoodId;
  side: 'buy' | 'sell';
  money: number;
  maxByCapacity: number;
  actions: GameActions;
  onClose: () => void;
}) {
  const headingId = useId();
  const [quantityInput, setQuantityInput] = useState('1');
  const [quote, setQuote] = useState<TradeQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [maxAffordable, setMaxAffordable] = useState<number | null>(null);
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

  useEffect(() => {
    let active = true;
    setMaxAffordable(null);

    async function computeMaxAffordable(): Promise<number> {
      if (side === 'sell') return maxByCapacity;
      let low = 0;
      let high = maxByCapacity;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        try {
          // quoteTrade rejects unaffordable buys with INSUFFICIENT_MONEY;
          // both the rejection and an over-budget total lower the ceiling.
          const next = await actions.quoteTrade({
            goodId,
            side,
            quantity: mid,
          });
          if (next.total <= money) low = mid;
          else high = mid - 1;
        } catch {
          high = mid - 1;
        }
        if (!active) return 0;
      }
      return low;
    }

    void computeMaxAffordable().then((max) => {
      if (active) setMaxAffordable(max);
    });
    return () => {
      active = false;
    };
  }, [actions, goodId, maxByCapacity, money, side]);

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
    <Modal
      labelledBy={headingId}
      onClose={onClose}
      className="fixed inset-x-0 top-auto bottom-0 mx-auto w-[min(100%-1rem,32rem)] max-h-[calc(100dvh-1rem)] overflow-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-700 p-4 text-foam shadow-[inset_0_0_0_2px_var(--color-wood-900)] lg:top-0 lg:my-auto lg:h-fit lg:max-h-[calc(100dvh-2rem)]"
    >
      <form onSubmit={(event) => void submit(event)}>
        <h2 id={headingId}>
          {side === 'buy' ? 'Buy' : 'Sell'} {GOODS_BY_ID[goodId].name}
        </h2>
        <div className="flex items-end gap-2">
          <label className="grid flex-1 gap-2">
            Quantity
            <input
              type="number"
              min="1"
              step="1"
              value={quantityInput}
              onChange={(event) => setQuantityInput(event.currentTarget.value)}
              className="w-full border-2 border-brass bg-sea-950 px-2 py-2 text-foam rounded-frame"
            />
          </label>
          <button
            type="button"
            className="ledger-btn px-3 py-2"
            disabled={!maxAffordable}
            onClick={() => setQuantityInput(String(maxAffordable))}
          >
            <span className="ledger-btn-text text-xs">Max</span>
          </button>
        </div>
        {error ? <p role="alert">{error}</p> : null}
        {!error && !quote ? <p aria-live="polite">Calculating quote…</p> : null}
        {quote ? (
          <div
            aria-live="polite"
            className="parchment-texture border-b-wood-900 border-r-wood-900 border-2 border-wood-300 p-3 text-foam shadow-[inset_0_0_0_1px_rgb(247_227_161_/_0.15)] rounded-frame bg-gradient-to-b from-wood-700 to-wood-900"
          >
            <p>Total: {quote.total} crowns</p>
            <p>
              Money after trade:{' '}
              {side === 'buy' ? money - quote.total : money + quote.total}{' '}
              crowns
            </p>
            <p>
              First unit {quote.firstUnitPrice}; last unit {quote.lastUnitPrice}
            </p>
            <p>Cargo used after trade: {quote.capacityAfter}</p>
            <p>Average held cost after trade: {quote.averageCostAfter}</p>
            {quote.warning ? (
              <p className="border-l-4 border-coral pl-2 text-parchment">
                {quote.warning}
              </p>
            ) : null}
          </div>
        ) : null}
        <div className="sticky bottom-0 grid grid-cols-2 gap-3 bg-wood-700 pt-3">
          <button type="button" className="ledger-btn" onClick={onClose}>
            <span className="ledger-btn-text">Cancel</span>
          </button>
          <button
            type="submit"
            className="ledger-btn"
            disabled={!quote || submitting}
          >
            <span className="ledger-btn-text">
              {side === 'buy' ? 'Confirm purchase' : 'Confirm sale'}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
