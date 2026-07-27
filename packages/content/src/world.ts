import type {
  MarketVector,
  PortDefinition,
  PortId,
  RouteDefinition,
} from './types';

const vector = (
  grain: number,
  preservedFood: number,
  timber: number,
  cotton: number,
  hemp: number,
  spirits: number,
): MarketVector => ({
  grain,
  'preserved-food': preservedFood,
  timber,
  cotton,
  hemp,
  spirits,
});

export const PORTS = [
  {
    id: 'azurehaven',
    name: 'Azurehaven',
    x: 0.13,
    y: 0.62,
    initialStock: vector(120, 58, 78, 32, 48, 28),
    dailyProduction: vector(8, 2, 5, 1, 3, 0),
    dailyConsumption: vector(5, 4, 2, 2, 2, 2),
  },
  {
    id: 'bellwater',
    name: 'Bellwater',
    x: 0.31,
    y: 0.25,
    initialStock: vector(48, 92, 42, 82, 30, 45),
    dailyProduction: vector(1, 7, 1, 6, 0, 2),
    dailyConsumption: vector(5, 3, 3, 2, 2, 2),
  },
  {
    id: 'coral-reach',
    name: 'Coral Reach',
    x: 0.43,
    y: 0.73,
    initialStock: vector(62, 46, 110, 28, 86, 18),
    dailyProduction: vector(2, 1, 8, 0, 6, 0),
    dailyConsumption: vector(4, 4, 3, 2, 2, 3),
  },
  {
    id: 'driftwood',
    name: 'Driftwood',
    x: 0.64,
    y: 0.4,
    initialStock: vector(36, 42, 52, 92, 62, 66),
    dailyProduction: vector(0, 1, 2, 7, 2, 5),
    dailyConsumption: vector(6, 5, 4, 2, 3, 2),
  },
  {
    id: 'ember-cay',
    name: 'Ember Cay',
    x: 0.84,
    y: 0.68,
    initialStock: vector(72, 34, 28, 52, 96, 22),
    dailyProduction: vector(3, 0, 0, 2, 8, 1),
    dailyConsumption: vector(4, 5, 5, 2, 2, 3),
  },
  {
    id: 'windward',
    name: 'Windward',
    x: 0.58,
    y: 0.12,
    initialStock: vector(40, 76, 34, 38, 28, 88),
    dailyProduction: vector(0, 5, 1, 1, 0, 7),
    dailyConsumption: vector(5, 3, 4, 3, 3, 2),
  },
] as const satisfies readonly PortDefinition[];

export const PORTS_BY_ID = Object.fromEntries(
  PORTS.map((port) => [port.id, port]),
) as Record<PortId, PortDefinition>;

export const ROUTES = [
  {
    id: 'azurehaven-bellwater',
    from: 'azurehaven',
    to: 'bellwater',
    baseHours: 18,
    risk: 'low',
  },
  {
    id: 'azurehaven-coral-reach',
    from: 'azurehaven',
    to: 'coral-reach',
    baseHours: 12,
    risk: 'low',
  },
  {
    id: 'bellwater-windward',
    from: 'bellwater',
    to: 'windward',
    baseHours: 14,
    risk: 'low',
  },
  {
    id: 'bellwater-driftwood',
    from: 'bellwater',
    to: 'driftwood',
    baseHours: 22,
    risk: 'moderate',
  },
  {
    id: 'coral-reach-driftwood',
    from: 'coral-reach',
    to: 'driftwood',
    baseHours: 16,
    risk: 'low',
  },
  {
    id: 'coral-reach-ember-cay',
    from: 'coral-reach',
    to: 'ember-cay',
    baseHours: 24,
    risk: 'moderate',
  },
  {
    id: 'driftwood-ember-cay',
    from: 'driftwood',
    to: 'ember-cay',
    baseHours: 12,
    risk: 'low',
  },
  {
    id: 'driftwood-windward',
    from: 'driftwood',
    to: 'windward',
    baseHours: 18,
    risk: 'moderate',
  },
] as const satisfies readonly RouteDefinition[];
