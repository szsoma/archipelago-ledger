import { GOODS_BY_ID, SHIP_CLASSES_BY_ID } from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';

export function FleetScreen({ view }: { view: GameView }) {
  const ship = SHIP_CLASSES_BY_ID[view.player.ship.classId];
  const cargo = Object.entries(view.player.cargo).filter(
    ([, position]) => position.quantity > 0,
  );
  return (
    <section aria-labelledby="fleet-heading">
      <h2 id="fleet-heading">Fleet</h2>
      <h3>{view.player.ship.name}</h3>
      <p>{ship.name}</p>
      <p>Cargo capacity: {ship.cargoCapacity}</p>
      <section id="cargo" aria-labelledby="cargo-heading">
        <h3 id="cargo-heading">Cargo</h3>
        {cargo.length === 0 ? (
          <p>
            Cargo hold is empty. Visit the port market to buy your first goods.
          </p>
        ) : (
          <ol className="parchment-texture max-w-3xl list-disc space-y-1 bg-gradient-to-b from-parchment to-[#e6c88f] p-3 pl-6 text-ink shadow-[inset_0_0_0_2px_var(--color-wood-500),0_4px_0_rgb(0_0_0_/_0.35)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]">
            {cargo.map(([goodId, position]) => (
              <li
                key={goodId}
                className="border-b border-parchment-deep py-1 last:border-b-0"
              >
                {GOODS_BY_ID[goodId as keyof typeof GOODS_BY_ID].name}:{' '}
                {position.quantity} at average {position.averageCost}
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  );
}
