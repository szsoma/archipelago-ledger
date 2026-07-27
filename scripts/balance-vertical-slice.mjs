import { GOOD_IDS, ROUTES, SHIP_CLASSES_BY_ID } from '@archipelago/content';
import {
  advanceToNextEvent,
  applyTrade,
  assertWorldInvariants,
  createWorld,
  depart,
  priceAtStock,
  quoteTrade,
} from '@archipelago/simulation';

const RUNS = 1_000;
const LEGS = 20;
let profitableRuns = 0;
let invariantFailures = 0;
let viableOpeningRoutes = 0;

function directDestinations(portId) {
  return ROUTES.flatMap((route) => {
    if (route.from === portId) return [route.to];
    if (route.to === portId) return [route.from];
    return [];
  });
}

for (let seed = 1; seed <= RUNS; seed += 1) {
  let state = createWorld(seed);
  if (seed === 1) {
    const source = state.location.portId;
    for (const destination of directDestinations(source)) {
      const hasMargin = GOOD_IDS.some(
        (goodId) =>
          priceAtStock(
            goodId,
            state.markets[destination].stock[goodId],
            'sell',
          ) > priceAtStock(goodId, state.markets[source].stock[goodId], 'buy'),
      );
      if (hasMargin) viableOpeningRoutes += 1;
    }
  }

  try {
    for (let leg = 0; leg < LEGS; leg += 1) {
      if (state.location.kind !== 'docked') {
        state = advanceToNextEvent(state);
      }
      const source = state.location.portId;
      const capacity =
        SHIP_CLASSES_BY_ID[state.player.ship.classId].cargoCapacity;
      const candidates = directDestinations(source).flatMap((destination) =>
        GOOD_IDS.map((goodId) => {
          const buy = priceAtStock(
            goodId,
            state.markets[source].stock[goodId],
            'buy',
          );
          const sell = priceAtStock(
            goodId,
            state.markets[destination].stock[goodId],
            'sell',
          );
          return { destination, goodId, buy, margin: sell - buy };
        }),
      );
      candidates.sort(
        (left, right) =>
          right.margin - left.margin ||
          left.destination.localeCompare(right.destination) ||
          left.goodId.localeCompare(right.goodId),
      );
      const best = candidates[0];
      if (!best) throw new Error(`No route from ${source}`);
      const quantity = Math.min(
        5,
        capacity,
        state.markets[source].stock[best.goodId],
        Math.floor(state.player.money / Math.max(1, best.buy)),
      );

      if (best.margin > 0 && quantity > 0) {
        quoteTrade(state, {
          goodId: best.goodId,
          side: 'buy',
          quantity,
        });
        state = applyTrade(state, {
          goodId: best.goodId,
          side: 'buy',
          quantity,
        });
      }

      state = depart(state, best.destination);
      state = advanceToNextEvent(state);
      const held = state.player.cargo[best.goodId].quantity;
      if (held > 0) {
        state = applyTrade(state, {
          goodId: best.goodId,
          side: 'sell',
          quantity: held,
        });
      }
      assertWorldInvariants(state);
    }
    if (state.player.money > 500) profitableRuns += 1;
  } catch {
    invariantFailures += 1;
  }
}

const report = {
  runs: RUNS,
  legsPerRun: LEGS,
  invariantFailures,
  profitableRuns,
  viableOpeningRoutes,
};
console.log(JSON.stringify(report, null, 2));

if (
  invariantFailures !== 0 ||
  profitableRuns < 600 ||
  viableOpeningRoutes < 2
) {
  process.exitCode = 1;
}
