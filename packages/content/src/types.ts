export const GOOD_IDS = [
  'grain',
  'preserved-food',
  'timber',
  'cotton',
  'hemp',
  'spirits',
] as const;

export type GoodId = (typeof GOOD_IDS)[number];

export const PORT_IDS = [
  'azurehaven',
  'bellwater',
  'coral-reach',
  'driftwood',
  'ember-cay',
  'windward',
] as const;

export type PortId = (typeof PORT_IDS)[number];

export const SHIP_CLASS_IDS = [
  'cutter',
  'schooner',
  'caravel',
  'brig',
  'barque',
] as const;

export type ShipClassId = (typeof SHIP_CLASS_IDS)[number];
export type MarketVector = Record<GoodId, number>;

export interface GoodDefinition {
  id: GoodId;
  name: string;
  basePrice: number;
  targetStock: number;
}

export interface ShipClassDefinition {
  id: ShipClassId;
  name: string;
  cargoCapacity: number;
  speedRating: number;
  purchasePrice: number;
  dailyUpkeep: number;
  cannons: number;
  image: string;
}

export interface PortDefinition {
  id: PortId;
  name: string;
  x: number;
  y: number;
  initialStock: MarketVector;
  dailyProduction: MarketVector;
  dailyConsumption: MarketVector;
}

export interface RouteDefinition {
  id: string;
  from: PortId;
  to: PortId;
  baseHours: number;
  risk: 'low' | 'moderate';
}
