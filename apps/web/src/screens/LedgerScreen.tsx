import { GOODS_BY_ID } from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';
import { formatHour } from '../lib/format-hour';

export function LedgerScreen({ view }: { view: GameView }) {
  return (
    <section aria-labelledby="ledger-heading">
      <h2 id="ledger-heading">Ledger</h2>
      <p>Cash: {view.player.money} Réal</p>
      {view.ledger.length === 0 ? (
        <p>
          No transactions yet. Buy low in one port and sell high in another.
        </p>
      ) : (
        <ol className="parchment-texture max-w-3xl list-disc space-y-1 bg-gradient-to-b from-parchment to-[#e6c88f] p-3 pl-6 text-ink shadow-[inset_0_0_0_2px_var(--color-wood-500),0_4px_0_rgb(0_0_0_/_0.35)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]">
          {[...view.ledger].reverse().map((entry) => (
            <li
              key={entry.id}
              className="border-b border-parchment-deep py-1 last:border-b-0"
            >
              {formatHour(entry.hour)} — {entry.side} {entry.quantity}{' '}
              {GOODS_BY_ID[entry.goodId].name} for {entry.total}; realized{' '}
              {entry.realizedProfit}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
