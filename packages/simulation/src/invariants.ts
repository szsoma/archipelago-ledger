import { GOOD_IDS, PORT_IDS, SHIP_CLASSES_BY_ID } from '@archipelago/content';
import type { WorldState } from './model';

export function assertWorldInvariants(state: WorldState): void {
  if (!Number.isInteger(state.nowHour) || state.nowHour < 0) {
    throw new Error('World time must be a non-negative integer');
  }
  if (!Number.isInteger(state.player.money) || state.player.money < 0) {
    throw new Error('Money must be a non-negative integer');
  }

  let cargoQuantity = 0;
  for (const goodId of GOOD_IDS) {
    const cargo = state.player.cargo[goodId];
    if (
      !Number.isInteger(cargo.quantity) ||
      cargo.quantity < 0 ||
      !Number.isInteger(cargo.averageCost) ||
      cargo.averageCost < 0
    ) {
      throw new Error(`Invalid cargo position for ${goodId}`);
    }
    cargoQuantity += cargo.quantity;

    for (const portId of PORT_IDS) {
      const stock = state.markets[portId].stock[goodId];
      const flow = state.markets[portId].lastNetFlow[goodId];
      if (!Number.isInteger(stock) || stock < 0) {
        throw new Error(`Invalid ${goodId} stock at ${portId}`);
      }
      if (!Number.isInteger(flow)) {
        throw new Error(`Invalid ${goodId} flow at ${portId}`);
      }
    }
  }

  const capacity = SHIP_CLASSES_BY_ID[state.player.ship.classId].cargoCapacity;
  if (cargoQuantity > capacity) {
    throw new Error('Cargo exceeds ship capacity');
  }

  if (
    state.commandJournal.length > 100 ||
    state.commandJournal.some(
      (entry) => entry.revision < 1 || entry.revision > state.revision,
    )
  ) {
    throw new Error('Command journal does not match world revision');
  }

  if (
    state.location.kind === 'at-sea' &&
    state.location.voyage.arrivalHour <= state.nowHour
  ) {
    throw new Error('Active voyage must end in the future');
  }
}
