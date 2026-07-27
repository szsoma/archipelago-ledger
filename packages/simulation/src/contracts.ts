import {
  GOOD_IDS,
  GOODS_BY_ID,
  PORT_IDS,
  ROUTES,
  type PortId,
} from '@archipelago/content';
import { DomainError } from './errors';
import { assertWorldInvariants } from './invariants';
import type { DeliveryContract, WorldState } from './model';

const directHours = (from: PortId, to: PortId): number | null => {
  const route = ROUTES.find(
    (candidate) =>
      (candidate.from === from && candidate.to === to) ||
      (candidate.to === from && candidate.from === to),
  );
  return route?.baseHours ?? null;
};

export function generateContracts(state: WorldState): DeliveryContract[] {
  const contracts: DeliveryContract[] = [];

  for (const sourcePortId of PORT_IDS) {
    const candidates = PORT_IDS.flatMap((destinationPortId) => {
      if (destinationPortId === sourcePortId) return [];
      const hours = directHours(sourcePortId, destinationPortId);
      if (hours === null) return [];
      return GOOD_IDS.map((goodId) => {
        const good = GOODS_BY_ID[goodId];
        const deficit = Math.max(
          0,
          good.targetStock - state.markets[destinationPortId].stock[goodId],
        );
        return { destinationPortId, goodId, deficit, hours };
      });
    })
      .filter((candidate) => candidate.deficit > 0)
      .sort(
        (left, right) =>
          right.deficit - left.deficit ||
          left.destinationPortId.localeCompare(right.destinationPortId) ||
          left.goodId.localeCompare(right.goodId),
      )
      .slice(0, 2);

    candidates.forEach((candidate, index) => {
      const quantity = Math.min(
        5,
        Math.max(2, Math.ceil(candidate.deficit / 10)),
      );
      contracts.push({
        id: `delivery-${sourcePortId}-${candidate.destinationPortId}-${candidate.goodId}-${index}`,
        sourcePortId,
        destinationPortId: candidate.destinationPortId,
        goodId: candidate.goodId,
        quantity,
        reward:
          quantity * GOODS_BY_ID[candidate.goodId].basePrice +
          candidate.hours * 2,
        deadlineHour: state.nowHour + candidate.hours + 72,
        status: 'offered',
      });
    });
  }

  return contracts;
}

export function acceptContract(
  input: WorldState,
  contractId: string,
): WorldState {
  if (input.location.kind !== 'docked') {
    throw new DomainError(
      'NOT_DOCKED',
      'Contracts can be accepted only while docked',
    );
  }
  const portId = input.location.portId;
  const state = structuredClone(input);
  const contract = state.contracts.find(
    (candidate) => candidate.id === contractId,
  );
  if (
    !contract ||
    contract.status !== 'offered' ||
    contract.sourcePortId !== portId
  ) {
    throw new DomainError(
      'CONTRACT_NOT_AVAILABLE',
      'Contract is not available at this port',
    );
  }
  contract.status = 'accepted';
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'banner',
    message: `Accepted delivery of ${contract.quantity} ${contract.goodId} to ${contract.destinationPortId}.`,
  });
  return state;
}

export function expireContracts(input: WorldState): WorldState {
  const state = structuredClone(input);
  for (const contract of state.contracts) {
    if (
      contract.status === 'accepted' &&
      state.nowHour > contract.deadlineHour
    ) {
      contract.status = 'failed';
      state.journal.push({
        id: `journal-${state.revision + 1}-${state.journal.length}`,
        hour: state.nowHour,
        level: 'interrupt',
        message: `Delivery contract ${contract.id} expired.`,
      });
    }
  }
  return state;
}

export function completeContract(
  input: WorldState,
  contractId: string,
): WorldState {
  if (input.location.kind !== 'docked') {
    throw new DomainError(
      'NOT_DOCKED',
      'Contracts can be completed only while docked',
    );
  }
  const portId = input.location.portId;
  const state = structuredClone(input);
  const contract = state.contracts.find(
    (candidate) => candidate.id === contractId,
  );
  if (
    !contract ||
    contract.status !== 'accepted' ||
    contract.destinationPortId !== portId ||
    state.nowHour > contract.deadlineHour ||
    state.player.cargo[contract.goodId].quantity < contract.quantity
  ) {
    throw new DomainError(
      'CONTRACT_NOT_COMPLETABLE',
      'Contract requirements are not satisfied',
    );
  }

  const cargo = state.player.cargo[contract.goodId];
  const cargoCost = cargo.averageCost * contract.quantity;
  cargo.quantity -= contract.quantity;
  if (cargo.quantity === 0) cargo.averageCost = 0;
  const destinationMarket = state.markets[portId];
  destinationMarket.stock[contract.goodId] = Math.min(
    GOODS_BY_ID[contract.goodId].targetStock * 3,
    destinationMarket.stock[contract.goodId] + contract.quantity,
  );
  state.player.money += contract.reward;
  contract.status = 'completed';
  state.ledger.push({
    id: `ledger-${state.revision + 1}-${state.ledger.length}`,
    hour: state.nowHour,
    portId,
    goodId: contract.goodId,
    side: 'contract',
    quantity: contract.quantity,
    total: contract.reward,
    realizedProfit: contract.reward - cargoCost,
  });
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'banner',
    message: `Completed ${contract.id} for ${contract.reward} crowns.`,
  });
  assertWorldInvariants(state);
  return state;
}
