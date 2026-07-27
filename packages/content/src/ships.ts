import type { ShipClassDefinition, ShipClassId } from './types';

export const SHIP_CLASSES = [
  {
    id: 'cutter',
    name: 'Cutter',
    cargoCapacity: 20,
    speedRating: 100,
    purchasePrice: 400,
    dailyUpkeep: 1,
  },
  {
    id: 'sloop',
    name: 'Sloop',
    cargoCapacity: 35,
    speedRating: 90,
    purchasePrice: 900,
    dailyUpkeep: 2,
  },
  {
    id: 'brig',
    name: 'Brig',
    cargoCapacity: 55,
    speedRating: 75,
    purchasePrice: 1_800,
    dailyUpkeep: 4,
  },
] as const satisfies readonly ShipClassDefinition[];

export const SHIP_CLASSES_BY_ID = Object.fromEntries(
  SHIP_CLASSES.map((ship) => [ship.id, ship]),
) as Record<ShipClassId, ShipClassDefinition>;
