import { PORTS_BY_ID } from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';

export function MapScreen({ view }: { view: GameView }) {
  return (
    <section aria-labelledby="map-heading">
      <h2 id="map-heading">Regional map</h2>
      <p>Known ports</p>
      <ul>
        {view.discoveredPortIds.map((portId) => (
          <li key={portId}>{PORTS_BY_ID[portId].name}</li>
        ))}
      </ul>
    </section>
  );
}
