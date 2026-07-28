import { GOODS, PORTS_BY_ID } from '@archipelago/content';
import type { GoodId } from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';
import { useMemo, useState } from 'react';
import { formatHour } from '../lib/format-hour';
import { formatArrivalETA } from '../lib/format-time';
import { PricesModal } from './PricesModal';

const GOOD_ICONS: Record<GoodId, string> = {
  grain: '/icons/grain.png',
  'preserved-food': '/icons/preserved-food.png',
  timber: '/icons/timber.png',
  cotton: '/icons/cotton.png',
  hemp: '/icons/hemp.png',
  spirits: '/icons/spirits.png',
};

function LocationLabel({ view }: { view: GameView }) {
  if (view.location.kind === 'at-sea') {
    const { voyage } = view.location;
    return (
      <p>
        To {PORTS_BY_ID[voyage.to].name} · arrives{' '}
        {formatArrivalETA(voyage.arrivalHour, view.nowHour)} (
        {formatHour(voyage.arrivalHour)})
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
      <header className="col-span-full flex flex-wrap items-center justify-between gap-4 border-b-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-700 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] shadow-[inset_0_-2px_0_rgb(247_227_161_/_0.35),0_3px_0_rgb(0_0_0_/_0.4)]">
        <div className="grid gap-1">
          <div>
            <h1 className="text-parchment text-[clamp(1rem,4vw,1.35rem)] tracking-wide [text-shadow:0_2px_0_var(--color-wood-900)]">
              Archipelago Ledger
            </h1>
            <LocationLabel view={view} />
          </div>
          <div className="text-foam text-sm">
            Day {Math.floor(view.nowHour / 24) + 1}
          </div>
        </div>

        <div className="order-3 flex w-full flex-wrap gap-2 sm:order-none sm:w-auto sm:flex-1 sm:justify-center">
          {heldGoods.length === 0 ? (
            <span className="text-foam text-sm italic">Empty hold</span>
          ) : (
            heldGoods.map((good) => {
              const label = `${good.name}: ${good.quantity} (avg cost ${good.averageCost})`;
              return (
                <span
                  key={good.id}
                  className="inline-flex items-center gap-1 rounded-full border-2 border-wood-900 bg-parchment px-2 py-1 text-wood-900 shadow-[0_2px_0_rgb(0_0_0_/_0.4)]"
                  title={label}
                  aria-label={label}
                  role="img"
                >
                  <img
                    src={GOOD_ICONS[good.id]}
                    alt=""
                    className="h-5 w-5 render-pixelated"
                    width={20}
                    height={20}
                    loading="lazy"
                  />
                  <span
                    className="text-sm font-bold tabular-nums"
                    aria-hidden="true"
                  >
                    {good.quantity}
                  </span>
                </span>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="ledger-btn py-2"
            onClick={() => setShowPrices(true)}
          >
            <span className="ledger-btn-text inline-flex items-center gap-2">
              <img
                src="/icons/coin.png"
                alt=""
                className="h-4.5 w-4.5 render-pixelated"
                width={18}
                height={18}
                loading="lazy"
              />
              Prices
            </span>
          </button>
          <strong className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border-2 border-wood-900 bg-[radial-gradient(circle_at_35%_30%,var(--color-brass-bright),var(--color-brass))] px-3 py-2 text-wood-900 shadow-[0_2px_0_rgb(0_0_0_/_0.4)] tabular-nums">
            <img
              src="/icons/coin.png"
              alt=""
              className="h-4.5 w-4.5 render-pixelated"
              width={18}
              height={18}
              loading="lazy"
            />
            {view.player.money} crowns
          </strong>
        </div>
      </header>

      {showPrices ? (
        <PricesModal view={view} onClose={() => setShowPrices(false)} />
      ) : null}
    </>
  );
}
