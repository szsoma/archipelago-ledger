import {
  GOODS,
  GOODS_BY_ID,
  PORTS_BY_ID,
  type GoodId,
  type PortId,
} from '@archipelago/content';
import { priceAtStock, type GameView } from '@archipelago/simulation';
import { formatHour } from '../lib/format-hour';

export interface CommandIntelligence {
  objective: string;
  deadlines: {
    contractId: string;
    label: string;
    deadlineHour: number;
    hoursRemaining: number;
  }[];
  voyage: string | null;
  market: {
    portName: string;
    goods: {
      goodId: GoodId;
      goodName: string;
      selectedBuy: number;
      selectedSell: number;
      currentSell: number | null;
      sellDifference: number | null;
    }[];
  } | null;
  opportunities: {
    goodId: GoodId;
    goodName: string;
    portId: PortId;
    portName: string;
    quantity: number;
    unitSellPrice: number;
    projectedGross: number;
  }[];
  recentEvents: GameView['journal'];
}

function contractLabel(contract: GameView['contracts'][number]): string {
  return `${contract.quantity} ${GOODS_BY_ID[contract.goodId].name} to ${
    PORTS_BY_ID[contract.destinationPortId].name
  }`;
}

export function buildIntelligence(
  view: GameView,
  selectedPortId: PortId | null,
): CommandIntelligence {
  const acceptedContracts = view.contracts
    .filter((contract) => contract.status === 'accepted')
    .sort((left, right) => left.deadlineHour - right.deadlineHour);
  const earliestContract = acceptedContracts[0];
  const activeVoyage =
    view.location.kind === 'at-sea' ? view.location.voyage : null;

  const deadlines = acceptedContracts.map((contract) => ({
    contractId: contract.id,
    label: contractLabel(contract),
    deadlineHour: contract.deadlineHour,
    hoursRemaining: contract.deadlineHour - view.nowHour,
  }));

  const objective = earliestContract
    ? `Deliver ${contractLabel(earliestContract)}`
    : activeVoyage
      ? `Sail to ${PORTS_BY_ID[activeVoyage.to].name}`
      : 'Build your trading company';

  const voyage = activeVoyage
    ? `${PORTS_BY_ID[activeVoyage.from].name} → ${
        PORTS_BY_ID[activeVoyage.to].name
      } · arrives ${formatHour(activeVoyage.arrivalHour)}`
    : null;

  const currentPortId =
    view.location.kind === 'docked' ? view.location.portId : null;
  const selectedMarket =
    selectedPortId && view.discoveredPortIds.includes(selectedPortId)
      ? view.markets[selectedPortId]
      : null;
  const currentMarket =
    currentPortId && view.discoveredPortIds.includes(currentPortId)
      ? view.markets[currentPortId]
      : null;
  const market =
    selectedPortId && selectedMarket && currentMarket
      ? {
          portName: PORTS_BY_ID[selectedPortId].name,
          goods: GOODS.map((good) => {
            const selectedBuy = priceAtStock(
              good.id,
              selectedMarket.stock[good.id],
              'buy',
            );
            const selectedSell = priceAtStock(
              good.id,
              selectedMarket.stock[good.id],
              'sell',
            );
            const currentSell = priceAtStock(
              good.id,
              currentMarket.stock[good.id],
              'sell',
            );
            return {
              goodId: good.id,
              goodName: good.name,
              selectedBuy,
              selectedSell,
              currentSell,
              sellDifference: selectedSell - currentSell,
            };
          }),
        }
      : null;

  const opportunities = GOODS.flatMap((good) => {
    const quantity = view.player.cargo[good.id].quantity;
    if (quantity <= 0) return [];

    const bestSale = view.discoveredPortIds.reduce<{
      portId: PortId;
      unitSellPrice: number;
    } | null>((best, portId) => {
      const discoveredMarket = view.markets[portId];
      if (!discoveredMarket) return best;
      const unitSellPrice = priceAtStock(
        good.id,
        discoveredMarket.stock[good.id],
        'sell',
      );
      return !best || unitSellPrice > best.unitSellPrice
        ? { portId, unitSellPrice }
        : best;
    }, null);

    return bestSale
      ? [
          {
            goodId: good.id,
            goodName: good.name,
            portId: bestSale.portId,
            portName: PORTS_BY_ID[bestSale.portId].name,
            quantity,
            unitSellPrice: bestSale.unitSellPrice,
            projectedGross: quantity * bestSale.unitSellPrice,
          },
        ]
      : [];
  })
    .sort((left, right) => right.projectedGross - left.projectedGross)
    .slice(0, 3);

  return {
    objective,
    deadlines,
    voyage,
    market,
    opportunities,
    recentEvents: [...view.journal].reverse().slice(0, 5),
  };
}
