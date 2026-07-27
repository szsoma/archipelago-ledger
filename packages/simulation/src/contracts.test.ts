import { describe, expect, it } from 'vitest';
import {
  acceptContract,
  advanceToNextEvent,
  applyTrade,
  completeContract,
  createWorld,
  depart,
  expireContracts,
  quoteTrade,
  quoteVoyage,
} from './index';

describe('delivery contracts', () => {
  it('creates offers from destination shortages', () => {
    const state = createWorld(11);

    expect(state.contracts.length).toBeGreaterThanOrEqual(6);
    expect(state.contracts.every((contract) => contract.quantity > 0)).toBe(
      true,
    );
    expect(state.contracts.every((contract) => contract.reward > 0)).toBe(true);
  });

  it('accepts at the source and completes at the destination', () => {
    let state = createWorld(11);
    const contract = state.contracts.find(
      (candidate) =>
        candidate.sourcePortId === 'azurehaven' &&
        candidate.destinationPortId === 'coral-reach',
    );
    expect(contract).toBeDefined();
    if (!contract) throw new Error('Expected Azurehaven contract');

    state = acceptContract(state, contract.id);
    quoteTrade(state, {
      goodId: contract.goodId,
      side: 'buy',
      quantity: contract.quantity,
    });
    state = applyTrade(state, {
      goodId: contract.goodId,
      side: 'buy',
      quantity: contract.quantity,
    });
    const beforeReward = state.player.money;
    const voyage = quoteVoyage(state, contract.destinationPortId);
    state = depart(state, contract.destinationPortId);
    state = advanceToNextEvent(state);
    const destinationStock =
      state.markets[contract.destinationPortId].stock[contract.goodId];
    state = completeContract(state, contract.id);

    expect(
      state.contracts.find((candidate) => candidate.id === contract.id)?.status,
    ).toBe('completed');
    expect(state.player.money).toBe(
      beforeReward - voyage.cost + contract.reward,
    );
    expect(
      state.markets[contract.destinationPortId].stock[contract.goodId],
    ).toBe(destinationStock + contract.quantity);
  });

  it('marks accepted contracts failed after their deadline', () => {
    let state = createWorld(11);
    const contract = state.contracts.find(
      (candidate) => candidate.sourcePortId === 'azurehaven',
    );
    expect(contract).toBeDefined();
    if (!contract) throw new Error('Expected local contract');

    state = acceptContract(state, contract.id);
    state.nowHour = contract.deadlineHour + 1;
    state = expireContracts(state);

    expect(
      state.contracts.find((candidate) => candidate.id === contract.id)?.status,
    ).toBe('failed');
  });
});
