import { GOODS, PORTS_BY_ID } from '@archipelago/content';
import { priceAtStock, type GameView } from '@archipelago/simulation';

export function PortScreen({ view }: { view: GameView }) {
  if (view.location.kind !== 'docked') {
    return (
      <section aria-labelledby="port-heading">
        <h2 id="port-heading">At sea</h2>
        <p>Advance to the next arrival to use port services.</p>
      </section>
    );
  }
  const portId = view.location.portId;
  const market = view.markets[portId];
  if (!market) throw new Error(`Missing known market ${portId}`);

  return (
    <section aria-labelledby="port-heading">
      <h2 id="port-heading">{PORTS_BY_ID[portId].name}</h2>
      <table>
        <caption>Current market</caption>
        <thead>
          <tr>
            <th scope="col">Good</th>
            <th scope="col">Stock</th>
            <th scope="col">Buy</th>
            <th scope="col">Sell</th>
          </tr>
        </thead>
        <tbody>
          {GOODS.map((good) => (
            <tr key={good.id}>
              <th scope="row">{good.name}</th>
              <td>{market.stock[good.id]}</td>
              <td>{priceAtStock(good.id, market.stock[good.id], 'buy')}</td>
              <td>{priceAtStock(good.id, market.stock[good.id], 'sell')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
