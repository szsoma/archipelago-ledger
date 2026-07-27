import type { GoodDefinition, GoodId } from './types';

export const GOODS = [
  { id: 'grain', name: 'Grain', basePrice: 12, targetStock: 90 },
  {
    id: 'preserved-food',
    name: 'Preserved food',
    basePrice: 22,
    targetStock: 70,
  },
  { id: 'timber', name: 'Timber', basePrice: 18, targetStock: 65 },
  { id: 'cotton', name: 'Cotton', basePrice: 28, targetStock: 55 },
  { id: 'hemp', name: 'Hemp', basePrice: 24, targetStock: 55 },
  { id: 'spirits', name: 'Spirits', basePrice: 48, targetStock: 40 },
] as const satisfies readonly GoodDefinition[];

export const GOODS_BY_ID = Object.fromEntries(
  GOODS.map((good) => [good.id, good]),
) as Record<GoodId, GoodDefinition>;
