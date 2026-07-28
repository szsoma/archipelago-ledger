import type { ShipClassDefinition, ShipClassId } from './types';

export const SHIP_CLASSES = [
  {
    id: 'cutter',
    name: 'Cutter',
    cargoCapacity: 20,
    speedRating: 100,
    purchasePrice: 400,
    dailyUpkeep: 1,
    cannons: 6,
    image: '/ships/cutter.jpg',
  },
  {
    id: 'schooner',
    name: 'Schooner',
    cargoCapacity: 30,
    speedRating: 115,
    purchasePrice: 700,
    dailyUpkeep: 2,
    cannons: 8,
    image: '/ships/scooner.jpg',
  },
  {
    id: 'caravel',
    name: 'Caravel',
    cargoCapacity: 45,
    speedRating: 90,
    purchasePrice: 1_200,
    dailyUpkeep: 3,
    cannons: 12,
    image: '/ships/caravelle.jpg',
  },
  {
    id: 'brig',
    name: 'Brig',
    cargoCapacity: 65,
    speedRating: 80,
    purchasePrice: 2_200,
    dailyUpkeep: 5,
    cannons: 18,
    image: '/ships/brigg.jpg',
  },
  {
    id: 'barque',
    name: 'Barque',
    cargoCapacity: 90,
    speedRating: 70,
    purchasePrice: 3_500,
    dailyUpkeep: 7,
    cannons: 24,
    image: '/ships/barque.jpg',
  },
] as const satisfies readonly ShipClassDefinition[];

export const SHIP_CLASSES_BY_ID = Object.fromEntries(
  SHIP_CLASSES.map((ship) => [ship.id, ship]),
) as Record<ShipClassId, ShipClassDefinition>;
