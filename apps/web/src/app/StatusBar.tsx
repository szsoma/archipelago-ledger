import { GOODS, GOODS_BY_ID, PORTS_BY_ID } from '@archipelago/content';
import type { GoodId } from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';
import { useMemo, useState } from 'react';
import { PricesModal } from './PricesModal';

const GOOD_ICONS: Record<GoodId, string> = {
  grain: '🌾',
  'preserved-food': '🥫',
  timber: '🪵',
  cotton: '☁️',
  hemp: '➰',
  spirits: '🍾',
};

function LocationLabel({ view }: { view: GameView }) {
  if (view.location.kind === 'at-sea') {
    const { voyage } = view.location;
    return (
      <p>
        To {PORTS_BY_ID[voyage.to].name} · arr. {voyage.arrivalHour}
      </p>
    );
  }
  return <p>{PORTS_BY_ID[view.location.portId].name}</p>;
}

export function StatusBar({ view }: { view: GameView }) {
  const [showPrices, setShowPrices] = useState(false);
  const heldGoods = useMemo(
    () =>
      GOODS.filter((good) => view.player.cargo[good.id].quantity > 0).map(
        (good) => ({
          ...good,
          ...view.player.cargo[good.id],
        }),
      ),
    [view.player.cargo],
  );

  return (
    <>
      <header className="status-bar">
        <div className="status-bar-main">
          <div>
            <h1>Archipelago Ledger</h1>
            <LocationLabel view={view} />
          </div>
          <div className="status-day">Day {Math.floor(view.nowHour / 24) + 1}</div>
        </div>

        <div className="status-bar-cargo">
          {heldGoods.length === 0 ? (
            <span className="cargo-empty">Empty hold</span>
          ) : (
            heldGoods.map((good) => {
              const label = `${good.name}: ${good.quantity} (avg cost ${good.averageCost})`;
              return (
                <span
                  key={good.id}
                  className="cargo-chip"
                  title={label}
                  aria-label={label}
                  role="img"
                >
                  <span className="cargo-icon" aria-hidden="true">
                    {GOOD_ICONS[good.id]}
                  </span>
                  <span className="cargo-qty" aria-hidden="true">
                    {good.quantity}
                  </span>
                </span>
              );
            })
          )}
        </div>

        <div className="status-bar-actions">
          <button
            type="button"
            className="prices-button"
            onClick={() => setShowPrices(true)}
          >
            💰 Prices
          </button>
          <strong className="coin-medallion">{view.player.money} crowns</strong>
        </div>
      </header>

      {showPrices ? (
        <PricesModal view={view} onClose={() => setShowPrices(false)} />
      ) : null}
    </>
  );
}
