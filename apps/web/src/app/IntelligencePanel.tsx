import { formatHour, formatHoursRemaining } from '../lib/format-hour';
import type { CommandIntelligence } from './intelligence';

function signedPrice(value: number): string {
  return value >= 0 ? `+${value}` : String(value);
}

function formatDeadlineRemaining(hours: number): string {
  return hours === 0 ? 'due now' : formatHoursRemaining(hours);
}

export function IntelligencePanel({
  intelligence,
  onOpenPrices,
  presentation = 'rail',
}: {
  intelligence: CommandIntelligence;
  onOpenPrices: () => void;
  presentation?: 'rail' | 'drawer';
}) {
  return (
    <aside
      aria-label="Intelligence"
      className={`command-intelligence-panel${
        presentation === 'drawer' ? ' command-intelligence-panel--drawer' : ''
      } grid gap-4`}
    >
      <section>
        <h3 className="text-parchment">Objective</h3>
        <p>{intelligence.objective}</p>
      </section>

      {intelligence.deadlines.length > 0 ? (
        <section>
          <h3 className="text-parchment">Deadlines</h3>
          <ul className="grid gap-1">
            {intelligence.deadlines.map((deadline) => (
              <li key={deadline.contractId}>
                <strong>{deadline.label}</strong> ·{' '}
                {formatHour(deadline.deadlineHour)} (
                {formatDeadlineRemaining(deadline.hoursRemaining)})
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {intelligence.voyage ? (
        <section>
          <h3 className="text-parchment">Voyage</h3>
          <p>{intelligence.voyage}</p>
        </section>
      ) : null}

      {intelligence.market ? (
        <section>
          <h3 className="text-parchment">
            Market comparison: {intelligence.market.portName}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <caption className="sr-only">
                Market comparison for {intelligence.market.portName}
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="p-1 text-left">
                    Good
                  </th>
                  <th scope="col" className="p-1 text-right">
                    Buy
                  </th>
                  <th scope="col" className="p-1 text-right">
                    Sell
                  </th>
                  <th scope="col" className="p-1 text-right">
                    Sell vs current
                  </th>
                </tr>
              </thead>
              <tbody>
                {intelligence.market.goods.map((good) => (
                  <tr key={good.goodId}>
                    <th scope="row" className="p-1 text-left">
                      {good.goodName}
                    </th>
                    <td className="p-1 text-right tabular-nums">
                      {good.selectedBuy}
                    </td>
                    <td className="p-1 text-right tabular-nums">
                      {good.selectedSell}
                    </td>
                    <td className="p-1 text-right tabular-nums">
                      {good.sellDifference === null
                        ? '—'
                        : signedPrice(good.sellDifference)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {intelligence.opportunities.length > 0 ? (
        <section>
          <h3 className="text-parchment">Opportunities</h3>
          <ul className="grid gap-1">
            {intelligence.opportunities.map((opportunity) => (
              <li key={opportunity.goodId}>
                Sell {opportunity.quantity} {opportunity.goodName} in{' '}
                {opportunity.portName} for {opportunity.unitSellPrice} each ·{' '}
                {opportunity.projectedGross} Réal gross
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label="Captain's Log">
        <h3 className="text-parchment">Captain&apos;s Log</h3>
        {intelligence.recentEvents.length > 0 ? (
          <ul className="grid gap-1">
            {intelligence.recentEvents.map((event) => (
              <li key={event.id}>
                {formatHour(event.hour)} · {event.message}
              </li>
            ))}
          </ul>
        ) : (
          <p>No events recorded.</p>
        )}
      </section>

      <button type="button" className="ledger-btn" onClick={onOpenPrices}>
        <span className="ledger-btn-text">Prices</span>
      </button>
    </aside>
  );
}
