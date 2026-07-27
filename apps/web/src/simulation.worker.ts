/// <reference lib="webworker" />
import { SimulationSession } from '@archipelago/simulation';

const session = new SimulationSession();

self.addEventListener('message', (event: MessageEvent<unknown>) => {
  self.postMessage(session.handle(event.data));
});
