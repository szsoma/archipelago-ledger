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
      {cargo.length === 0 ? (
        <p>Cargo hold is empty.</p>
      ) : (
        <ul>
          {cargo.map(([goodId, position]) => (
            <li key={goodId}>
              {GOODS_BY_ID[goodId as keyof typeof GOODS_BY_ID].name}:{' '}
              {position.quantity} at average {position.averageCost}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
