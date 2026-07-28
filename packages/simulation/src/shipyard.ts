import { SHIP_CLASSES_BY_ID, type ShipClassId } from '@archipelago/content';
import { DomainError } from './errors';
import { assertWorldInvariants } from './invariants';
import type { WorldState } from './model';

export interface ShipPurchaseQuote {
  currentClassId: ShipClassId;
  targetClassId: ShipClassId;
  purchasePrice: number;
  tradeInValue: number;
  total: number;
  capacityAfter: number;
}

export function quoteShipPurchase(
  state: WorldState,
  targetClassId: ShipClassId,
): ShipPurchaseQuote {
  if (state.location.kind !== 'docked') {
    throw new DomainError('NOT_DOCKED', 'Ship purchases require a docked ship');
  }
  const current = SHIP_CLASSES_BY_ID[state.player.ship.classId];
  const target = SHIP_CLASSES_BY_ID[targetClassId];
  if (current.id === target.id) {
    throw new DomainError(
      'INVALID_SHIP_PURCHASE',
      'Player already owns this ship class',
    );
  }

  const cargoQuantity = Object.values(state.player.cargo).reduce(
    (total, position) => total + position.quantity,
    0,
  );
  if (cargoQuantity > target.cargoCapacity) {
    throw new DomainError(
      'INVALID_SHIP_PURCHASE',
      'Target ship cannot hold the current cargo',
    );
  }

  const tradeInValue = Math.floor(current.purchasePrice * 0.6);
  return {
    currentClassId: current.id,
    targetClassId: target.id,
    purchasePrice: target.purchasePrice,
    tradeInValue,
    total: Math.max(0, target.purchasePrice - tradeInValue),
    capacityAfter: target.cargoCapacity,
  };
}

export function buyShip(
  input: WorldState,
  targetClassId: ShipClassId,
): WorldState {
  const quote = quoteShipPurchase(input, targetClassId);
  if (input.player.money < quote.total) {
    throw new DomainError(
      'INSUFFICIENT_MONEY',
      'Player cannot afford this ship purchase',
    );
  }

  const state = structuredClone(input);
  state.player.money -= quote.total;
  state.player.ship.classId = targetClassId;
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'banner',
    message: `Wayfinder refitted as a ${targetClassId}.`,
  });
  assertWorldInvariants(state);
  return state;
}
