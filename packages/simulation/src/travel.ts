import {
  ROUTES,
  SHIP_CLASSES_BY_ID,
  type PortId,
  type RouteDefinition,
} from '@archipelago/content';
import { expireContracts } from './contracts';
import { DomainError } from './errors';
import { assertWorldInvariants } from './invariants';
import { advanceHours } from './market';
import type { WorldState } from './model';

export interface VoyageQuote {
  routeId: string;
  from: PortId;
  to: PortId;
  hours: number;
  cost: number;
  risk: RouteDefinition['risk'];
  discoversPort: boolean;
}

const routeBetween = (from: PortId, to: PortId): RouteDefinition | undefined =>
  ROUTES.find(
    (route) =>
      (route.from === from && route.to === to) ||
      (route.to === from && route.from === to),
  );

export function quoteVoyage(
  state: WorldState,
  destination: PortId,
): VoyageQuote {
  if (state.location.kind !== 'docked') {
    throw new DomainError('NOT_DOCKED', 'A voyage can begin only while docked');
  }
  if (state.location.portId === destination) {
    throw new DomainError(
      'INVALID_DESTINATION',
      'Destination must differ from the current port',
    );
  }

  const route = routeBetween(state.location.portId, destination);
  if (!route) {
    throw new DomainError(
      'INVALID_DESTINATION',
      'Destination has no direct route from this port',
    );
  }

  const ship = SHIP_CLASSES_BY_ID[state.player.ship.classId];
  const hours = Math.ceil((route.baseHours * 100) / ship.speedRating);
  const cost = Math.ceil(hours / 6) + ship.dailyUpkeep * Math.ceil(hours / 24);

  return {
    routeId: route.id,
    from: state.location.portId,
    to: destination,
    hours,
    cost,
    risk: route.risk,
    discoversPort: !state.discoveredPortIds.includes(destination),
  };
}

export function depart(input: WorldState, destination: PortId): WorldState {
  const quote = quoteVoyage(input, destination);
  if (input.player.money < quote.cost) {
    throw new DomainError(
      'INSUFFICIENT_MONEY',
      'Player cannot afford the voyage',
    );
  }

  const state = structuredClone(input);
  state.player.money -= quote.cost;
  state.location = {
    kind: 'at-sea',
    voyage: {
      from: quote.from,
      to: quote.to,
      routeId: quote.routeId,
      departureHour: state.nowHour,
      arrivalHour: state.nowHour + quote.hours,
      cost: quote.cost,
    },
  };
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'log',
    message: `Departed ${quote.from} for ${quote.to}; ${quote.hours} hours and ${quote.cost} crowns expected.`,
  });
  assertWorldInvariants(state);
  return expireContracts(state);
}

export function advanceToNextEvent(input: WorldState): WorldState {
  if (input.location.kind !== 'at-sea') {
    throw new DomainError(
      'INVALID_DESTINATION',
      'Advance-to-event requires an active voyage',
    );
  }

  const voyage = input.location.voyage;
  const state = advanceHours(input, voyage.arrivalHour - input.nowHour);
  state.location = { kind: 'docked', portId: voyage.to };
  if (!state.discoveredPortIds.includes(voyage.to)) {
    state.discoveredPortIds.push(voyage.to);
  }
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'banner',
    message: `Arrived at ${voyage.to}.`,
  });
  assertWorldInvariants(state);
  return expireContracts(state);
}
