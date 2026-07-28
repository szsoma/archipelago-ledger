import { z } from 'zod';
import { GOODS } from './goods';
import { SHIP_CLASSES } from './ships';
import { PORTS, ROUTES } from './world';
import { GOOD_IDS, PORT_IDS, SHIP_CLASS_IDS } from './types';

const GoodIdSchema = z.enum(GOOD_IDS);
const PortIdSchema = z.enum(PORT_IDS);
const ShipClassIdSchema = z.enum(SHIP_CLASS_IDS);
const MarketVectorSchema = z.record(GoodIdSchema, z.int().nonnegative());

const GoodSchema = z.object({
  id: GoodIdSchema,
  name: z.string().min(1),
  basePrice: z.int().positive(),
  targetStock: z.int().positive(),
});

const ShipSchema = z.object({
  id: ShipClassIdSchema,
  name: z.string().min(1),
  cargoCapacity: z.int().positive(),
  speedRating: z.int().positive(),
  purchasePrice: z.int().positive(),
  dailyUpkeep: z.int().nonnegative(),
  cannons: z.int().nonnegative(),
  image: z.string().min(1),
});

const PortSchema = z.object({
  id: PortIdSchema,
  name: z.string().min(1),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  initialStock: MarketVectorSchema,
  dailyProduction: MarketVectorSchema,
  dailyConsumption: MarketVectorSchema,
});

const RouteSchema = z.object({
  id: z.string().min(1),
  from: PortIdSchema,
  to: PortIdSchema,
  baseHours: z.int().positive(),
  risk: z.enum(['low', 'moderate']),
});

export function validateContent(): void {
  z.array(GoodSchema).length(6).parse(GOODS);
  z.array(ShipSchema).length(5).parse(SHIP_CLASSES);
  z.array(PortSchema).length(6).parse(PORTS);
  z.array(RouteSchema).length(8).parse(ROUTES);

  const routeIds = new Set<string>();
  const adjacency = new Map(PORT_IDS.map((id) => [id, new Set<string>()]));

  for (const route of ROUTES) {
    if (route.from === route.to || routeIds.has(route.id)) {
      throw new Error(`Invalid or duplicate route ${route.id}`);
    }
    routeIds.add(route.id);
    adjacency.get(route.from)?.add(route.to);
    adjacency.get(route.to)?.add(route.from);
  }

  const visited = new Set<string>();
  const pending: string[] = [PORT_IDS[0]];
  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || visited.has(current)) continue;
    visited.add(current);
    for (const neighbor of adjacency.get(
      current as (typeof PORT_IDS)[number],
    ) ?? []) {
      pending.push(neighbor);
    }
  }

  if (visited.size !== PORT_IDS.length) {
    throw new Error('Port graph must be connected');
  }
}
