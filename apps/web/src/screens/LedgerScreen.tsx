import { GOODS_BY_ID } from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';

export function LedgerScreen({ view }: { view: GameView }) {
  return (
    <section aria-labelledby="ledger-heading">
      <h2 id="ledger-heading">Ledger</h2>
      <p>Cash: {view.player.money} crowns</p>
      {view.ledger.length === 0 ? (
        <p>No transactions recorded.</p>
      ) : (
        <ol reversed>
          {[...view.ledger].reverse().map((entry) => (
            <li key={entry.id}>
              {entry.side} {entry.quantity} {GOODS_BY_ID[entry.goodId].name} for{' '}
              {entry.total}; realized {entry.realizedProfit}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
