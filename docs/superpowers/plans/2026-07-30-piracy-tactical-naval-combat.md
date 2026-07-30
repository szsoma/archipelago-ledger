# Piracy and Tactical Naval Combat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add visible route danger, deterministic pirate encounters, resumable 1-versus-1 tactical naval combat, shared manual/auto-resolution rules, persistent ship condition, recoverable outcomes, and equivalent desktop/mobile decision flows.

**Architecture:** A new pure `@archipelago/combat` package owns danger calculation, encounter generation, combat state, simultaneous round resolution, deterministic AI, auto-resolve, and outcome calculation without importing React, persistence, or Three.js. `@archipelago/simulation` integrates those pure results into versioned `WorldState`, interrupts voyages, validates commands, applies campaign rewards/losses, and exposes a sanitized immutable `CombatView`. React owns parley and command forms, while lazy desktop Three.js and static mobile renderers animate or display immutable combat snapshots and can never issue game commands.

**Tech Stack:** TypeScript 6, Zod 4.4.3, React 19.2, existing Three.js 0.185.1 and optimized GLB model registry from Milestone 3, Dexie 4.4.4, Supabase JavaScript 2.110.8, Vitest 4.1.10, Testing Library 16.3.2, Playwright 1.62.

**Source design:** `docs/superpowers/specs/2026-07-30-game-expansion-roadmap-design.md`, sections 7 through 10.

**Technical reference:** [Three.js repository and official examples](https://github.com/mrdoob/three.js)

---

## Scope

This is Milestone 4 only.

Deliver:

- visible route danger based on route risk, regional pirate activity, cargo
  value, ship cannons, current damage, and time-limited events;
- at most one deterministic pirate encounter scheduled per voyage;
- voyage interruption at the exact encounter hour before arrival;
- a parley screen with enemy class, estimated strength, escape chance, likely
  losses, surrender terms, auto-resolve, and manual fight;
- deterministic 1-versus-1 combat lasting at most six simultaneous planning
  rounds;
- heading, sail setting, Fire, Brace, Repair, Board, and Disengage choices;
- round, chain, and grape ammunition with distinct targets;
- identical resolver, RNG stream, stats, damage, and outcomes for manual and
  automatic combat;
- persistent hull, sail, crew, morale, and reputation state;
- paid dockside refit plus free defeat stabilization so one loss cannot
  soft-lock or end a campaign;
- victory, enemy escape, player escape, surrender, defeat, and six-round
  adjudication outcomes;
- cargo, Réal, reputation, damage, ransom, cargo-loss, and forced-port effects;
- resumable parley, combat, and outcome state in local, backup, and cloud saves;
- autosaves at parley and after every completed round;
- a desktop tactical Three.js presentation reusing Milestone 3 ship assets;
- a static/mobile tactical presentation with the same plans and results;
- deterministic replay, migration, balance, fuzz, accessibility, persistence,
  and browser acceptance coverage.

Preserve:

- all trading, contracts, shipyard, map, persistence, authentication, cloud
  reconciliation, backup, PWA, accessibility, and performance journeys from
  Milestones 1 through 3;
- the worker as the only authority that may mutate `WorldState`;
- local-first persistence before non-blocking cloud synchronization;
- the existing `risk` field on `VoyageQuote` for compatibility while adding a
  richer `danger` object;
- the 12 MB initial application and 20 MB regional map-pack gzip budgets;
- zero Three.js or GLB requests on mobile;
- every Milestone 3 model-loading, fallback, and disposal rule.

Explicitly defer:

- ship capture;
- multi-ship, fleet, cooperative, or multiplayer battles;
- named or individually managed crew characters;
- boarding as a separate minigame;
- free-aim cannon controls, twitch steering, physics simulation, collision
  damage, wind simulation, or precise dragging;
- new ship models, enemy-only GLBs, particle libraries, post-processing, or
  audio;
- combat-specific contracts; current delivery contracts continue to expire and
  complete under their existing rules;
- permanent pirate bases, diplomacy, factions, naval conquest, or reputation
  vendors;
- campaign permadeath or a defeat-driven game-over state.

## Hard Prerequisites

Milestones 1 through 3 must be implemented and verified before executing this
plan.

Run:

```bash
rtk test -f apps/web/src/app/CommandDeckShell.tsx
rtk test -f apps/web/src/auth/AuthProvider.tsx
rtk test -f apps/web/src/persistence/save-sync-coordinator.ts
rtk test -f apps/web/src/map/MapSurface.tsx
rtk test -f apps/web/src/map/three/model-registry.ts
rtk test -f apps/web/src/map/three/load-model.ts
rtk test -f apps/web/public/models/map/ships/cutter.glb
rtk pnpm verify
rtk pnpm check:map-assets
```

Expected: every file exists and both gates pass. If a prerequisite fails, run
the earlier plans in order and stop:

1. `docs/superpowers/plans/2026-07-30-maritime-command-deck.md`;
2. `docs/superpowers/plans/2026-07-30-player-accounts-cloud-continuation.md`;
3. `docs/superpowers/plans/2026-07-30-2-5d-caribbean-map.md`.

Do not treat a plan document as evidence that its milestone is implemented.

## Fixed Combat Rules

### Package boundary

`@archipelago/combat` may import `@archipelago/content` and nothing from
`@archipelago/simulation`, `apps/web`, browser APIs, persistence, or Three.js.
It receives plain immutable inputs and returns new plain data.

`@archipelago/simulation` owns:

- `WorldState` schema and migration;
- command validation and revision history;
- voyage interruption;
- converting player/enemy campaign state to combat package input;
- applying `CombatOutcomeEffect` to money, cargo, reputation, ship condition,
  location, contracts, and journal;
- filtering authoritative state into `GameView`.

### Ship combat profiles

Add a separate `SHIP_COMBAT_PROFILES` record. Do not overload or reinterpret
the existing economy fields.

```ts
export interface ShipCombatProfile {
  readonly classId: ShipClassId;
  readonly maxHull: number;
  readonly maxSails: number;
  readonly maxCrew: number;
  readonly baseSpeed: number;
  readonly turnDegrees: number;
}

export const SHIP_COMBAT_PROFILES = {
  cutter: {
    classId: 'cutter',
    maxHull: 70,
    maxSails: 75,
    maxCrew: 18,
    baseSpeed: 8,
    turnDegrees: 30,
  },
  schooner: {
    classId: 'schooner',
    maxHull: 80,
    maxSails: 90,
    maxCrew: 24,
    baseSpeed: 9,
    turnDegrees: 27,
  },
  caravel: {
    classId: 'caravel',
    maxHull: 100,
    maxSails: 80,
    maxCrew: 32,
    baseSpeed: 7,
    turnDegrees: 23,
  },
  brig: {
    classId: 'brig',
    maxHull: 120,
    maxSails: 85,
    maxCrew: 44,
    baseSpeed: 6,
    turnDegrees: 19,
  },
  barque: {
    classId: 'barque',
    maxHull: 140,
    maxSails: 90,
    maxCrew: 52,
    baseSpeed: 5,
    turnDegrees: 16,
  },
} as const satisfies Record<ShipClassId, ShipCombatProfile>;
```

Player condition persists on `ShipInstance`:

```ts
export interface ShipCondition {
  hull: number;
  sails: number;
  crew: number;
  morale: number;
}
```

Hull, sails, and crew are integer points bounded by the active class profile.
Morale is an integer from 0 through 100. Buying a new ship initializes all four
values to maximum/full.

### Regional piracy and timed events

`WorldState.piracy.routeActivity` stores an integer 0–100 for every route.
Initialization is deterministic from the campaign seed and produces 20–60.
Use 32-bit FNV-1a over `${seed}:${routeId}`: start at `2166136261`, XOR each
UTF-16 code unit, multiply with `Math.imul(hash, 16777619)`, unsigned-shift at
the end, then `20 + (hash % 41)`.

At each day boundary, after market settlement:

1. consume one existing xorshift draw per route;
2. adjust each route by an integer from -4 through +4;
3. clamp to 0–100;
4. expire an event whose `endsHour <= nowHour`;
5. every fifth day, consume three draws and replace the event with either:
   - `pirate-surge`, `modifier: 12`; or
   - `naval-patrol`, `modifier: -12`;
6. select one route and set `endsHour = nowHour + 72`.

There is at most one active regional event. Event generation always consumes
the same three draws: route selection, event type, then event ID salt
`floor(draw * 1_000_000)`. The ID is
`piracy-${day}-${salt.toString().padStart(6, '0')}`.

### Danger calculation

`assessDanger` is pure and returns:

```ts
export interface DangerAssessment {
  level: 'low' | 'guarded' | 'dangerous' | 'severe';
  encounterChancePercent: number;
  factors: readonly {
    id:
      | 'route'
      | 'pirate-activity'
      | 'cargo-value'
      | 'cannons'
      | 'damage'
      | 'regional-event';
    label: string;
    modifier: number;
  }[];
}
```

Use this exact score:

```ts
const chance = clamp(
  (route.risk === 'low' ? 8 : 16) +
    Math.floor(routeActivity / 5) +
    Math.min(15, Math.floor(cargoValue / 200)) -
    Math.min(12, Math.floor(cannons / 2)) +
    Math.floor(
      ((1 - hullRatio) + (1 - sailsRatio) + (1 - crewRatio)) * 10,
    ) +
    eventModifier,
  5,
  60,
);
```

Levels are:

- 5–14: `low`;
- 15–24: `guarded`;
- 25–39: `dangerous`;
- 40–60: `severe`.

Cargo value is the sum of `quantity * averageCost`. The voyage quote explains
every nonzero factor and the final percentage before departure.

### Encounter scheduling

Departure always consumes three RNG draws in this order:

1. encounter roll;
2. encounter-hour roll;
3. enemy-class roll.

Consume all three even when no encounter is scheduled. An encounter exists
when `floor(encounterRoll * 100) < encounterChancePercent`.

The encounter hour is:

```ts
departureHour +
  Math.max(
    1,
    Math.min(
      voyageHours - 1,
      Math.floor(voyageHours * (0.3 + encounterHourRoll * 0.4)),
    ),
  );
```

Voyages shorter than two hours cannot schedule an encounter. Current content
has no such route, but the rule is explicit.

Enemy candidates depend on danger:

| Danger | Candidate classes |
| --- | --- |
| low | Cutter, Schooner |
| guarded | Cutter, Schooner, Caravel |
| dangerous | Schooner, Caravel, Brig |
| severe | Caravel, Brig, Barque |

The third draw selects one candidate. The generated enemy starts at full
condition, uses the same combat profile as the player, and has a deterministic
name from a fixed content list.

### Voyage interruption state

Keep `PlayerLocation` docked/at-sea. Add one top-level union:

```ts
export type VoyageInterruption =
  | { kind: 'parley'; encounter: PirateEncounter }
  | { kind: 'combat'; combat: CombatState }
  | { kind: 'outcome'; outcome: CombatOutcome };
```

`VoyageState` holds `scheduledEncounter: ScheduledEncounter | null`.

`ADVANCE_TO_EVENT`:

- rejects while `voyageInterruption !== null`;
- advances markets, piracy, and contracts to the scheduled encounter hour when
  it precedes arrival;
- clears `scheduledEncounter`;
- creates `parley`;
- otherwise preserves the existing arrival behavior.

Each voyage schedules at most one encounter.

### Parley decisions

The encounter view exposes enemy class, estimated strength, escape chance,
likely loss ranges, and surrender terms.

Commands:

```ts
{ type: 'ATTEMPT_ESCAPE' }
{ type: 'SURRENDER'; payment: 'cargo' | 'ransom' }
{ type: 'AUTO_RESOLVE_COMBAT' }
{ type: 'START_COMBAT' }
```

Escape chance:

```ts
clamp(
  30 +
    Math.round((playerSpeedRatio - enemySpeedRatio) * 25) +
    Math.round(playerSailsRatio * 20) -
    Math.floor(danger.encounterChancePercent / 3),
  10,
  85,
);
```

`ATTEMPT_ESCAPE` consumes one draw. Success creates an `escaped` outcome.
Failure creates combat at range 30 with player morale reduced by five.

Ransom is:

```ts
Math.min(
  playerMoney,
  30 + enemyCannons * 3 + Math.floor(cargoValue * 0.2),
);
```

Cargo surrender removes 40% of total cargo units, rounded up, highest average
cost first with `GoodId` as the stable tie-breaker. Disable an unavailable
payment option. Surrender never makes money or cargo negative.

### Tactical plan and geometry

```ts
export type TurnChoice = 'port' | 'hold' | 'starboard';
export type SailSetting = 'reefed' | 'battle' | 'full';
export type AmmunitionType = 'round' | 'chain' | 'grape';

export type CombatAction =
  | { type: 'fire'; ammunition: AmmunitionType }
  | { type: 'brace' }
  | { type: 'repair'; target: 'hull' | 'sails' }
  | { type: 'board' }
  | { type: 'disengage' };

export interface CombatPlan {
  turn: TurnChoice;
  sails: SailSetting;
  action: CombatAction;
}
```

Combat starts at:

```ts
player.pose = { x: -20, z: 0, headingDegrees: 90 };
enemy.pose = { x: 20, z: 0, headingDegrees: 270 };
```

Heading 0 points along world +X. Positive degrees rotate toward world +Z.

Each round:

1. validate both plans against pre-round state;
2. turn both ships by `turnDegrees * {-1, 0, 1}`;
3. move simultaneously by base speed × sail setting × sail ratio:
   `reefed=0.35`, `battle=0.7`, `full=1`;
4. calculate post-move range and relative bearing;
5. resolve both actions from the same pre-damage post-move snapshot;
6. apply effects simultaneously;
7. evaluate terminal conditions;
8. append one structured round log;
9. increment round.

Broadside fire requires range ≤ 65 and relative bearing within 50–130 or
230–310 degrees. Boarding requires range ≤ 12. Disengage requires range ≥ 55
and the acting ship's heading to point at least 120 degrees away from the
opponent.

### Fixed RNG consumption

Every round consumes exactly 12 draws, whether or not a plan needs them:

```text
player hit
enemy hit
player damage variance
enemy damage variance
player board
enemy board
player disengage
enemy disengage
player repair
enemy repair
player morale
enemy morale
```

This order is public and covered by replay tests. Rendering time, animation,
device, and manual versus automatic presentation cannot affect RNG.

### Fire, brace, repair, boarding, and disengage

Starting ammunition is measured in volleys:

```ts
round: Math.max(3, Math.ceil(cannons / 4));
chain: Math.max(2, Math.ceil(cannons / 6));
grape: Math.max(2, Math.ceil(cannons / 6));
```

One valid fire action consumes one volley. An invalid broadside/range or empty
ammunition plan is rejected before RNG/state mutation.

Hit chance:

```ts
clamp(
  0.35 +
    crewRatio * 0.25 +
    (morale / 100) * 0.15 -
    range / 180 -
    (targetPlan.sails === 'full' ? 0.08 : 0),
  0.1,
  0.85,
);
```

Damage before Brace:

- round: hull `ceil(cannons * 0.55 * variance)`, morale half hull damage;
- chain: sails `ceil(cannons * 0.7 * variance)`, morale one quarter sail
  damage;
- grape: crew `ceil(cannons * 0.3 * variance)`, morale twice crew damage.

`variance = 0.8 + damageRoll * 0.4`. Multiply the ammunition's base morale
damage by `0.9 + moraleRoll * 0.2` before rounding. Brace reduces all incoming
point and morale damage by 40%, rounded down.

Repair restores:

```ts
Math.max(2, Math.floor(currentCrew / 8)) + Math.floor(repairRoll * 3);
```

It cannot exceed the condition recorded at combat start and cannot restore
crew or morale.

Boarding succeeds when the board draw is below:

```ts
clamp(0.35 + (crewRatio - targetCrewRatio) * 0.4, 0.1, 0.8);
```

Disengage succeeds when its positional preconditions pass and the draw is below:

```ts
clamp(0.3 + (speedRatio - targetSpeedRatio) * 0.5, 0.1, 0.85);
```

Hull 0, crew 0, or morale 0 defeats that ship. Sails 0 makes it immobile but
does not itself end combat. Simultaneous player/enemy defeat counts as player
defeat and triggers nonlethal harbor stabilization.

### Six-round limit and auto-resolve

Round six always ends combat after normal action resolution:

- if either ship already reached a terminal condition, use it;
- otherwise compare
  `hullRatio * 40 + sailsRatio * 20 + crewRatio * 25 + moraleRatio * 15`;
- a difference greater than 10 produces victory/defeat;
- a difference of 10 or less produces mutual disengagement and an `escaped`
  outcome.

`chooseCombatPlan(state, 'player' | 'enemy')` is deterministic and does not use
RNG. Auto-resolve repeatedly calls:

```ts
resolveCombatRound(
  state,
  chooseCombatPlan(state, 'player'),
  chooseCombatPlan(state, 'enemy'),
);
```

Manual and automatic combat therefore share validation, movement, fixed RNG,
damage, terminal rules, and outcome calculation. Auto-resolve has no modifier,
bonus, penalty, or separate table.

### Outcomes and campaign recovery

`CombatOutcome` kinds:

```ts
'victory' | 'enemy-escaped' | 'escaped' | 'surrendered' | 'defeat'
```

Victory grants:

- `10 + floor(outcomeRoll * 21)` Réal;
- one cargo good chosen by a fixed RNG draw, up to three units and remaining
  cargo capacity;
- 2–5 reputation.

Outcome calculation always consumes exactly three draws in this order:

```text
Réal/reparation amount
cargo-good selection
reputation amount
```

Consume all three for every outcome kind even when that outcome does not use
all values.

Enemy escape grants one reputation and no cargo. Player escape has no reward or
penalty. Surrender applies only the selected, previewed terms and loses one
reputation. Defeat:

- removes 50% of cargo units, rounded up, highest average cost first;
- removes `min(money, 25 + enemyCannons * 2)` Réal;
- loses 2 reputation;
- returns to the nearer of voyage `from`/`to` by elapsed-hour distance, with
  route-ID lexical order as an exact tie-breaker;
- stabilizes hull/sails to at least 30% of maximum, crew to 35%, and morale to
  35.

Reputation is always clamped 0–100. Cargo respects capacity. Money never
becomes negative. One defeat never creates game over.

### Dockside refit

`quoteRefit` is available only while docked and returns:

```ts
export interface RefitQuote {
  hullPoints: number;
  sailPoints: number;
  crewPoints: number;
  moralePoints: number;
  cost: number;
}
```

Cost:

```ts
Math.ceil(
  hullPoints * 1.5 +
    sailPoints +
    crewPoints * 2 +
    moralePoints * 0.25,
);
```

`REFIT_SHIP` requires the quoted amount and restores full class condition and
morale. Existing `INSUFFICIENT_MONEY` behavior applies. Defeat stabilization
always leaves the vessel able to depart even when a full refit is unaffordable.
`calculateRefitQuote(profile, condition)` lives in the pure combat package so
React can preview the same calculation; the simulation rechecks docked state,
funds, and the quote before mutation.

### Save and migration contract

Bump:

```ts
SCHEMA_VERSION = 2
SIMULATION_VERSION = '0.2.0'
CONTENT_VERSION = 'piracy-combat-1'
```

Migration from schema 1 is deterministic and does not increment revision:

- add full condition to the current ship;
- add reputation 0;
- derive route activity from `seed + stable route hash`, without consuming
  stored `rngState`;
- add `activeEvent: null`;
- add `scheduledEncounter: null` to an at-sea voyage;
- add `voyageInterruption: null`;
- update version fields.

Normalize both local and remote snapshots through migration before checksum and
reconciliation. Equal schema-1 snapshots must migrate to equal schema-2
checksums, avoiding a false cloud conflict.

Parley, each completed combat round, and outcomes are normal command revisions.
The existing `GameController.command` ordering—worker command, snapshot, local
persist, cloud enqueue—provides the required autosaves. Tests must prove this
ordering specifically for encounter and round commands.

### Presentation boundary

```ts
export interface CombatPresentation {
  readonly round: number;
  readonly player: CombatShipPresentation;
  readonly enemy: CombatShipPresentation;
  readonly predictedPlayerPose: CombatPose | null;
  readonly range: number;
  readonly validBroadside: boolean;
  readonly recentEvents: readonly CombatLogView[];
  readonly outcome: CombatOutcomeView | null;
}
```

- React builds and submits `CombatPlan`.
- `predictCombatPlan` is pure and excludes hit/damage RNG.
- `CombatSurface` chooses `ThreeCombat` or `StaticCombat` with the Milestone 3
  capability policy.
- Renderers receive immutable current/previous presentation snapshots and emit
  no simulation commands.
- Desktop interpolates the previous pose to the resolved pose over 700 ms,
  then shows optional cannon/wake feedback.
- Animation never delays state, persistence, controls, or the next plan.
- Reduced motion, coarse pointer, Save-Data, mobile, and WebGL failure use the
  static presentation.
- Reuse the five map ship GLBs and shared cached loader. Add no combat GLBs.

## Repository Rules

- Prefix every repository command with `rtk`.
- Use `apply_patch` for text edits.
- Keep the simulation and combat packages free of browser APIs and wall-clock
  time.
- Never call `Math.random()` in content, combat, simulation, tests, or balance
  scripts.
- Every combat state transition returns new data and preserves the input on
  invalid commands.
- Keep exact fixed RNG consumption under test.
- Renderers never import `GameActions` or issue commands.
- Mobile tests must begin request collection before navigation.
- Do not stage `.superpowers/`, `public/ships/JuliMappa/`,
  `public/ships/JuliMappa 2/`, or `public/ships/juli.zip`.
- Do not push, deploy Supabase migrations, or modify production cloud state.
- Completion gate:

```bash
rtk pnpm benchmark:balance
rtk pnpm benchmark:combat
rtk pnpm verify
rtk pnpm test:db
rtk pnpm check:map-assets
rtk git diff --check
```

---

## Target File Structure

### Create

- `packages/content/src/combat.ts` — class combat profiles and pirate names.
- `packages/content/src/combat.test.ts` — exhaustive profile validation.
- `packages/combat/package.json` — pure workspace package metadata.
- `packages/combat/tsconfig.json` — composite TypeScript project.
- `packages/combat/src/index.ts` — public exports.
- `packages/combat/src/types.ts` — danger, encounter, plan, state, log, and outcome types.
- `packages/combat/src/random.ts` — authoritative xorshift stream helpers.
- `packages/combat/src/random.test.ts` — sequence and integer-bound compatibility.
- `packages/combat/src/math.ts` — clamp, angles, vectors, and stable ratios.
- `packages/combat/src/math.test.ts` — geometry boundary tests.
- `packages/combat/src/danger.ts` — danger factors and encounter scheduling.
- `packages/combat/src/danger.test.ts` — formula, RNG order, and enemy matrix.
- `packages/combat/src/presentation.ts` — parley estimates and plan prediction.
- `packages/combat/src/presentation.test.ts` — public estimate bounds.
- `packages/combat/src/validate-plan.ts` — pure action precondition validation.
- `packages/combat/src/validate-plan.test.ts` — range, bearing, ammo, and state errors.
- `packages/combat/src/resolve-round.ts` — fixed-draw simultaneous resolver.
- `packages/combat/src/resolve-round.test.ts` — movement, ammunition, damage, and terminal rules.
- `packages/combat/src/ai.ts` — deterministic player/enemy auto plan.
- `packages/combat/src/ai.test.ts` — legal plan matrix and no-RNG behavior.
- `packages/combat/src/auto-resolve.ts` — repeated shared round resolution.
- `packages/combat/src/auto-resolve.test.ts` — manual-equivalence and six-round cap.
- `packages/combat/src/outcomes.ts` — reward, loss, surrender, and stabilization effects.
- `packages/combat/src/outcomes.test.ts` — capacity, money, condition, and reputation invariants.
- `packages/simulation/src/piracy.ts` — regional activity/event evolution.
- `packages/simulation/src/piracy.test.ts` — daily drift/event determinism.
- `packages/simulation/src/migrations.ts` — schema-1 to schema-2 normalization.
- `packages/simulation/src/migrations.test.ts` — legacy/local/remote migration equality.
- `packages/simulation/src/combat-integration.ts` — parley/combat/outcome/refit campaign adapter.
- `packages/simulation/src/combat-integration.test.ts` — all combat commands and campaign effects.
- `packages/simulation/src/view.test.ts` — sanitized combat view and compact patches.
- `apps/web/src/combat/combat-presentation.ts` — immutable `CombatView` adapter.
- `apps/web/src/combat/combat-presentation.test.ts` — view and prediction tests.
- `apps/web/src/combat/EncounterScreen.tsx` — precombat information and choices.
- `apps/web/src/combat/EncounterScreen.test.tsx` — choice availability and command dispatch.
- `apps/web/src/combat/CombatScreen.tsx` — tactical workspace and status.
- `apps/web/src/combat/CombatScreen.test.tsx` — round/outcome/resume accessibility.
- `apps/web/src/combat/CombatPlanner.tsx` — heading, sails, action, ammunition, and submit form.
- `apps/web/src/combat/CombatPlanner.test.tsx` — valid plan form and keyboard flow.
- `apps/web/src/combat/CombatIntelligence.tsx` — prediction, range, damage, morale, and log.
- `apps/web/src/combat/CombatIntelligence.test.tsx` — non-color estimates and live log.
- `apps/web/src/combat/CombatSurface.tsx` — lazy desktop/static boundary.
- `apps/web/src/combat/CombatSurface.test.tsx` — capability, readiness, and fallback.
- `apps/web/src/combat/StaticCombat.tsx` — mobile SVG tactical presentation.
- `apps/web/src/combat/StaticCombat.test.tsx` — pose, route, range, and selection-free rendering.
- `apps/web/src/combat/three/ThreeCombat.tsx` — imperative scene lifecycle wrapper.
- `apps/web/src/combat/three/create-three-combat.ts` — fixed camera, cached ships, sea, interpolation, effects, teardown.
- `apps/web/src/combat/three/create-three-combat.test.ts` — model reuse, animation, readiness, fallback, and disposal.
- `scripts/balance-combat.mjs` — seeded encounter/combat distribution and invariant benchmark.
- `scripts/generate-combat-fixture.mjs` — deterministic backup fixture generator.
- `tests/fixtures/combat-before-encounter.backup.json` — migrated known encounter journey.
- `tests/e2e/combat.spec.ts` — parley, manual round, reload, auto-resolve, and outcome.
- `tests/e2e/combat-mobile.spec.ts` — 360×800 static decision parity and no 3D traffic.
- `tests/e2e/combat-fallback.spec.ts` — model/WebGL fallback without lost commands.
- `tests/e2e/combat-persistence.spec.ts` — local/cloud resume and outcome idempotence.

### Modify

- `package.json` — combat benchmark and fixture scripts.
- `pnpm-lock.yaml` — workspace dependency graph.
- `tsconfig.json` — combat package project reference.
- `packages/content/src/index.ts` — export combat profiles.
- `packages/content/src/schema.ts` — validate all five profiles and pirate names.
- `packages/simulation/package.json` — depend on `@archipelago/combat`.
- `packages/simulation/tsconfig.json` — reference combat package.
- `packages/simulation/src/index.ts` — export piracy, migration, and combat integration.
- `packages/simulation/src/model.ts` — schema 2 condition, reputation, piracy, encounter, and interruption.
- `packages/simulation/src/rng.ts` — re-export combat RNG helpers for compatibility.
- `packages/simulation/src/create-world.ts` — initialize full condition and regional piracy.
- `packages/simulation/src/create-world.test.ts` — new campaign defaults.
- `packages/simulation/src/travel.ts` — danger quote, encounter scheduling, and interruption.
- `packages/simulation/src/travel.test.ts` — visible danger and encounter pause.
- `packages/simulation/src/market.ts` — run piracy evolution at day boundaries.
- `packages/simulation/src/market.test.ts` — stable market/piracy RNG order.
- `packages/simulation/src/commands.ts` — combat/refit commands and journal history.
- `packages/simulation/src/commands.test.ts` — history and invalid-state coverage.
- `packages/simulation/src/errors.ts` — combat/refit domain codes.
- `packages/simulation/src/invariants.ts` — condition, piracy, ammo, combat, and interruption invariants.
- `packages/simulation/src/snapshot.ts` — migrate then validate schema 2.
- `packages/simulation/src/protocol.ts` — command schemas and refit quote messages.
- `packages/simulation/src/session.ts` — refit quote handling and sanitized errors.
- `packages/simulation/src/session.test.ts` — invalid command immutability and resume.
- `packages/simulation/src/shipyard.ts` — initialize purchased ship condition.
- `packages/simulation/src/shipyard.test.ts` — new ship full condition.
- `packages/simulation/src/view.ts` — reputation, condition, danger, and interruption view.
- `apps/web/package.json` — direct combat workspace dependency.
- `apps/web/tsconfig.json` — combat workspace project reference.
- `apps/web/src/game/game-controller.ts` — normalized migration persistence and combat save-order contract.
- `apps/web/src/game/game-controller.test.ts` — parley/round local-first ordering.
- `apps/web/src/persistence/backup.ts` — schema-1 import migration.
- `apps/web/src/persistence/backup.test.ts` — legacy combat-safe import.
- `apps/web/src/persistence/remote-save-schema.ts` — accept migratable schema-1 rows.
- `apps/web/src/persistence/remote-save-repository.test.ts` — schema metadata normalization.
- `apps/web/src/persistence/reconciliation.ts` — migrate before checksum comparison.
- `apps/web/src/persistence/reconciliation.test.ts` — v1/v2 semantic equality.
- `apps/web/src/persistence/save-sync-coordinator.ts` — persist normalized downloaded snapshots.
- `apps/web/src/persistence/save-sync-coordinator.test.ts` — cross-device combat round resume.
- `apps/web/src/app/screen-state.ts` — internal encounter/combat workspace restoration.
- `apps/web/src/app/screen-state.test.ts` — forced-state URL normalization.
- `apps/web/src/app/App.tsx` — render forced parley/combat/outcome workspace.
- `apps/web/src/app/App.test.tsx` — reload and navigation lock.
- `apps/web/src/app/CommandDeck.tsx` — combat planner or outcome commands.
- `apps/web/src/app/CommandDeck.test.tsx` — combat command contexts.
- `apps/web/src/app/IntelligencePanel.tsx` — combat intelligence content.
- `apps/web/src/app/IntelligencePanel.test.tsx` — prediction and combat log.
- `apps/web/src/app/ResourceBar.tsx` — condition/reputation warning summary.
- `apps/web/src/app/ResourceBar.test.tsx` — damaged and combat states.
- `apps/web/src/screens/MapScreen.tsx` — danger factors and encounter-aware advance.
- `apps/web/src/screens/MapScreen.test.tsx` — visible danger and interrupted voyage.
- `apps/web/src/screens/FleetScreen.tsx` — condition meters and refit quote/action.
- `apps/web/src/screens/FleetScreen.test.tsx` — refit affordability and dispatch.
- `apps/web/src/map/three/model-registry.ts` — export reusable combat descriptors.
- `apps/web/src/map/three/load-model.ts` — expose safe cached clone API.
- `apps/web/src/styles/index.css` — tactical desktop/mobile/reduced-motion/high-contrast styles.
- `scripts/balance-vertical-slice.mjs` — handle interrupted voyages without bypassing combat.
- `tests/e2e/trading-loop.spec.ts` — locked seed-1 no-encounter opening journey.
- `tests/e2e/performance.spec.ts` — combat lazy-chunk budget.
- `tests/e2e/pwa.spec.ts` — offline combat round reload.
- `scripts/check-build-budget.mjs` — combat chunk remains lazy and reuses map assets.

---

### Task 1: Add combat content and scaffold the pure package

**Files:**

- Create: `packages/content/src/combat.ts`
- Create: `packages/content/src/combat.test.ts`
- Modify: `packages/content/src/index.ts`
- Modify: `packages/content/src/schema.ts`
- Modify: `apps/web/package.json`
- Modify: `apps/web/tsconfig.json`
- Create: `packages/combat/package.json`
- Create: `packages/combat/tsconfig.json`
- Create: `packages/combat/src/index.ts`
- Create: `packages/combat/src/types.ts`
- Create: `packages/combat/src/random.ts`
- Create: `packages/combat/src/random.test.ts`
- Modify: `tsconfig.json`
- Modify: `pnpm-lock.yaml`

- [ ] **Step 1: Write failing content tests**

Create `packages/content/src/combat.test.ts`:

```ts
import { SHIP_CLASS_IDS } from './types';
import { PIRATE_SHIP_NAMES, SHIP_COMBAT_PROFILES } from './combat';
import { describe, expect, it } from 'vitest';

describe('combat content', () => {
  it('defines one valid combat profile for every ship class', () => {
    expect(Object.keys(SHIP_COMBAT_PROFILES)).toEqual([...SHIP_CLASS_IDS]);
    for (const classId of SHIP_CLASS_IDS) {
      const profile = SHIP_COMBAT_PROFILES[classId];
      expect(profile.classId).toBe(classId);
      expect(profile.maxHull).toBeGreaterThan(0);
      expect(profile.maxSails).toBeGreaterThan(0);
      expect(profile.maxCrew).toBeGreaterThan(0);
      expect(profile.baseSpeed).toBeGreaterThan(0);
      expect(profile.turnDegrees).toBeGreaterThan(0);
    }
  });

  it('has stable unique pirate vessel names', () => {
    expect(PIRATE_SHIP_NAMES.length).toBeGreaterThanOrEqual(8);
    expect(new Set(PIRATE_SHIP_NAMES).size).toBe(PIRATE_SHIP_NAMES.length);
  });
});
```

Use these names in this exact order:

```ts
[
  'Black Gull',
  'Crimson Wake',
  'Drowned Crown',
  'Fortune Breaker',
  'Night Heron',
  'Ragged Saint',
  'Salt Widow',
  'Viper of Cays',
] as const;
```

Also copy the current simulation xorshift sequence and inclusive integer-bound
cases into `packages/combat/src/random.test.ts` before moving the implementation.

- [ ] **Step 2: Run and confirm RED**

```bash
rtk pnpm exec vitest run packages/content/src/combat.test.ts packages/combat/src/random.test.ts
```

Expected: FAIL because the combat content and RNG modules do not exist.

- [ ] **Step 3: Implement profiles and content validation**

Add the exact profiles from Fixed Combat Rules. Extend `validateContent()` with
Zod schemas for five exhaustive profiles and eight nonempty unique names.
Export from content index.

- [ ] **Step 4: Scaffold `@archipelago/combat`**

Use:

```json
{
  "name": "@archipelago/combat",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/index.ts" },
  "scripts": { "build": "tsc -b" },
  "dependencies": {
    "@archipelago/content": "workspace:*"
  }
}
```

Reference `../content` in its composite tsconfig and reference
`./packages/combat` from root `tsconfig.json`.

Define every public type named in Fixed Combat Rules, including:

- `DangerAssessment`, `DangerContext`, and `ScheduledEncounter`;
- `PirateEncounter` and surrender terms;
- `CombatPose`, `CombatShipState`, `CombatPlan`, `CombatState`;
- `CombatRoundEvent` and `CombatRoundResult`;
- `CombatOutcome`, `CombatOutcomeEffect`, and `CombatStatus`.

Use readonly input interfaces. Use mutable local clones only inside pure
resolver functions.

`CombatState` stores its own `rngState`, copied from campaign RNG when combat
starts and copied back to campaign RNG after every parley/round/outcome
transition. The optional draw adapter used by unit tests must advance an
equivalent injected state; production never receives floating-point draws from
React or the renderer.

Move the current xorshift algorithm into `packages/combat/src/random.ts`:

```ts
export function nextRandom(state: number): RandomResult;
export function randomInt(
  state: number,
  minimum: number,
  maximum: number,
): RandomResult;
```

Copy the existing sequence into `random.test.ts` before moving it so the stream
does not change. Task 6 makes simulation's `rng.ts` a compatibility re-export.

Add `@archipelago/combat: "workspace:*"` and a `../../packages/combat`
reference to the web package because presentation code imports combat types and
prediction directly.

- [ ] **Step 5: Run focused checks**

```bash
rtk pnpm exec vitest run packages/content/src/combat.test.ts packages/combat/src/random.test.ts
rtk pnpm typecheck
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add packages/content/src/combat.ts packages/content/src/combat.test.ts packages/content/src/index.ts packages/content/src/schema.ts apps/web/package.json apps/web/tsconfig.json packages/combat/package.json packages/combat/tsconfig.json packages/combat/src/index.ts packages/combat/src/types.ts packages/combat/src/random.ts packages/combat/src/random.test.ts tsconfig.json pnpm-lock.yaml
rtk git commit -m "feat: define naval combat content and types"
```

---

### Task 2: Implement tactical geometry and plan validation

**Files:**

- Create: `packages/combat/src/math.ts`
- Create: `packages/combat/src/math.test.ts`
- Create: `packages/combat/src/validate-plan.ts`
- Create: `packages/combat/src/validate-plan.test.ts`
- Modify: `packages/combat/src/index.ts`

- [ ] **Step 1: Write failing geometry tests**

Cover angle normalization, relative bearing across 0/360, Euclidean range,
turn direction, movement, broadside boundaries at 50/130/230/310, and
disengage heading.

```ts
expect(normalizeDegrees(-10)).toBe(350);
expect(relativeBearing(90, { x: 0, z: 0 }, { x: 10, z: 0 })).toBe(270);
expect(isBroadsideBearing(50)).toBe(true);
expect(isBroadsideBearing(49.999)).toBe(false);
```

- [ ] **Step 2: Write failing validation tests**

Use one full-condition Cutter fixture and prove:

- fire is legal with broadside, range, and ammunition;
- fire rejects out of arc, out of range, and zero ammunition;
- board rejects above range 12;
- disengage rejects below range 55 or when not heading away;
- repair rejects a full target or zero crew;
- every rejection returns a typed reason and leaves JSON input unchanged.

- [ ] **Step 3: Run and confirm RED**

```bash
rtk pnpm exec vitest run packages/combat/src/math.test.ts packages/combat/src/validate-plan.test.ts
```

Expected: FAIL.

- [ ] **Step 4: Implement the pure helpers**

Export:

```ts
export function predictPose(
  ship: CombatShipState,
  plan: Pick<CombatPlan, 'turn' | 'sails'>,
): CombatPose;

export function validateCombatPlan(
  state: CombatState,
  side: 'player' | 'enemy',
  plan: CombatPlan,
): { ok: true } | { ok: false; reason: CombatPlanError };
```

Use degree math only at public boundaries; convert to radians locally for
`Math.sin`/`Math.cos`. Round stored x/z to six decimals to prevent replay drift.

- [ ] **Step 5: Run focused tests**

```bash
rtk pnpm exec vitest run packages/combat/src/math.test.ts packages/combat/src/validate-plan.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add packages/combat/src/math.ts packages/combat/src/math.test.ts packages/combat/src/validate-plan.ts packages/combat/src/validate-plan.test.ts packages/combat/src/index.ts
rtk git commit -m "feat: add tactical combat geometry"
```

---

### Task 3: Resolve simultaneous deterministic combat rounds

**Files:**

- Create: `packages/combat/src/resolve-round.ts`
- Create: `packages/combat/src/resolve-round.test.ts`
- Modify: `packages/combat/src/index.ts`

- [ ] **Step 1: Write failing fixed-draw and immutability tests**

Inject a `drawRandom` adapter returning twelve known values and recording calls:

```ts
const draws = Array.from({ length: 12 }, (_, index) => (index + 1) / 20);
const random = vi.fn(() => {
  const value = draws.shift();
  if (value === undefined) throw new Error('Unexpected draw');
  return value;
});
const before = structuredClone(state);
const result = resolveCombatRound(state, playerPlan, enemyPlan, random);
expect(random).toHaveBeenCalledTimes(12);
expect(state).toEqual(before);
expect(result.state.round).toBe(2);
```

Run the same assertion for brace/brace, repair/repair, board/fire, and
disengage/fire. Fixed draw count must never vary.

- [ ] **Step 2: Write the rules matrix**

Cover:

- simultaneous movement uses pre-round states;
- one turn step and sail multipliers;
- one volley consumed only for a valid fire action;
- all three ammunition damage targets;
- miss causes no damage but still consumes ammunition;
- Brace reduces point and morale damage by exactly 40%;
- Repair respects combat-start ceiling;
- successful boarding;
- successful disengage;
- hull/crew/morale terminal states;
- simultaneous defeat becomes player defeat;
- round six adjudication and near-tie escape;
- structured events include movement, action, damage, and outcome without prose
  being authoritative.

- [ ] **Step 3: Run and confirm RED**

```bash
rtk pnpm exec vitest run packages/combat/src/resolve-round.test.ts
```

Expected: FAIL.

- [ ] **Step 4: Implement fixed draw collection first**

At the top of the resolver:

```ts
const rolls = {
  playerHit: drawRandom(),
  enemyHit: drawRandom(),
  playerDamage: drawRandom(),
  enemyDamage: drawRandom(),
  playerBoard: drawRandom(),
  enemyBoard: drawRandom(),
  playerDisengage: drawRandom(),
  enemyDisengage: drawRandom(),
  playerRepair: drawRandom(),
  enemyRepair: drawRandom(),
  playerMorale: drawRandom(),
  enemyMorale: drawRandom(),
} as const;
```

Validate both plans before collecting any draw. Apply movement to cloned ships,
derive both action effects from the same post-move/pre-damage snapshot, then
apply both effect objects.

- [ ] **Step 5: Run focused tests**

```bash
rtk pnpm exec vitest run packages/combat/src/resolve-round.test.ts packages/combat/src/validate-plan.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add packages/combat/src/resolve-round.ts packages/combat/src/resolve-round.test.ts packages/combat/src/index.ts
rtk git commit -m "feat: resolve simultaneous naval combat rounds"
```

---

### Task 4: Add deterministic AI and shared auto-resolve

**Files:**

- Create: `packages/combat/src/ai.ts`
- Create: `packages/combat/src/ai.test.ts`
- Create: `packages/combat/src/auto-resolve.ts`
- Create: `packages/combat/src/auto-resolve.test.ts`
- Modify: `packages/combat/src/index.ts`

- [ ] **Step 1: Write failing AI policy tests**

The policy order is:

1. board when legal and crew ratio exceeds target by at least 0.2;
2. disengage when hull below 25% and legal;
3. repair hull below 35% when repair is legal;
4. repair sails below 30% when repair is legal;
5. fire grape when target morale/crew is the weakest ratio and grape remains;
6. fire chain when target sails exceed 40% and chain remains;
7. fire round when legal and round remains;
8. turn toward a legal broadside using battle sails;
9. otherwise close range using full sails and Brace.

For equal left/right turns, prefer `starboard`. Prove every returned plan passes
`validateCombatPlan` and `chooseCombatPlan` does not accept or use an RNG.

- [ ] **Step 2: Write manual-equivalence tests**

```ts
let manual = initial;
while (manual.status === 'planning') {
  manual = resolveCombatRound(
    manual,
    chooseCombatPlan(manual, 'player'),
    chooseCombatPlan(manual, 'enemy'),
  ).state;
}
const automatic = autoResolveCombat(initial);
expect(automatic).toEqual(manual);
```

Cover five ship-class matchups and three damaged starting states. Assert every
run completes by round six.

- [ ] **Step 3: Run and confirm RED**

```bash
rtk pnpm exec vitest run packages/combat/src/ai.test.ts packages/combat/src/auto-resolve.test.ts
```

Expected: FAIL.

- [ ] **Step 4: Implement AI and auto-resolve**

Auto-resolve may only loop `chooseCombatPlan` and `resolveCombatRound`. It may
not call a separate damage/outcome function. Guard with a maximum of six
iterations and throw if the shared resolver violates its round cap.

- [ ] **Step 5: Run focused tests**

```bash
rtk pnpm exec vitest run packages/combat/src/ai.test.ts packages/combat/src/auto-resolve.test.ts packages/combat/src/resolve-round.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add packages/combat/src/ai.ts packages/combat/src/ai.test.ts packages/combat/src/auto-resolve.ts packages/combat/src/auto-resolve.test.ts packages/combat/src/index.ts
rtk git commit -m "feat: add shared naval auto resolve"
```

---

### Task 5: Calculate danger, encounters, estimates, and outcomes

**Files:**

- Create: `packages/combat/src/danger.ts`
- Create: `packages/combat/src/danger.test.ts`
- Create: `packages/combat/src/presentation.ts`
- Create: `packages/combat/src/presentation.test.ts`
- Create: `packages/combat/src/outcomes.ts`
- Create: `packages/combat/src/outcomes.test.ts`
- Modify: `packages/combat/src/index.ts`

- [ ] **Step 1: Write danger formula tests**

Use table tests for each factor and boundary:

```ts
expect(assessDanger(baseContext)).toMatchObject({
  level: 'guarded',
  encounterChancePercent: 15,
});
```

Add cases proving chance clamps at 5/60, factor modifiers sum to the displayed
chance, cargo uses average cost, damage uses all three ratios, and regional
events apply ±12.

- [ ] **Step 2: Write scheduling tests**

Prove exactly three draws are consumed with/without an encounter; hour is
strictly between departure/arrival; enemy candidates follow the matrix; name
selection is stable; and two identical inputs produce byte-identical encounter
JSON and next RNG state.

- [ ] **Step 3: Write public estimate tests**

Ensure parley estimates:

- never expose stored RNG state or a guaranteed future hit;
- show escape chance 10–85;
- show exact ransom and cargo unit demand;
- show hull/sail/crew loss ranges;
- classify enemy strength as
  `weaker | comparable | stronger | overwhelming`;
- `predictCombatPlan` returns only pose, range, broadside validity, and action
  availability.

- [ ] **Step 4: Write outcome invariant tests**

Cover all five outcomes, cargo tie-breaking, remaining capacity, money floors,
reputation clamp, nearer-port selection, tie-breaking, and defeat
stabilization. Assert exact three-draw consumption for every outcome kind.
Cover the exact refit quote weights and zero-cost full-condition quote.

- [ ] **Step 5: Run and confirm RED**

```bash
rtk pnpm exec vitest run packages/combat/src/danger.test.ts packages/combat/src/presentation.test.ts packages/combat/src/outcomes.test.ts
```

Expected: FAIL.

- [ ] **Step 6: Implement the exact fixed rules**

Keep reward/loss calculation separate from campaign mutation:

```ts
export function calculateOutcomeEffect(
  context: OutcomeContext,
  outcome: Exclude<CombatStatus, 'planning'>,
): CombatOutcomeEffect;
```

The returned effect names cargo removals/additions, money delta, reputation
delta, stabilized condition, destination override, and an idempotency key.

- [ ] **Step 7: Run focused tests**

```bash
rtk pnpm exec vitest run packages/combat/src/danger.test.ts packages/combat/src/presentation.test.ts packages/combat/src/outcomes.test.ts
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
rtk git add packages/combat/src/danger.ts packages/combat/src/danger.test.ts packages/combat/src/presentation.ts packages/combat/src/presentation.test.ts packages/combat/src/outcomes.ts packages/combat/src/outcomes.test.ts packages/combat/src/index.ts
rtk git commit -m "feat: add pirate encounters and outcomes"
```

---

### Task 6: Add regional piracy and schema-2 migration

**Files:**

- Modify: `packages/simulation/package.json`
- Modify: `packages/simulation/tsconfig.json`
- Modify: `packages/simulation/src/model.ts`
- Modify: `packages/simulation/src/rng.ts`
- Create: `packages/simulation/src/piracy.ts`
- Create: `packages/simulation/src/piracy.test.ts`
- Create: `packages/simulation/src/migrations.ts`
- Create: `packages/simulation/src/migrations.test.ts`
- Modify: `packages/simulation/src/create-world.ts`
- Modify: `packages/simulation/src/create-world.test.ts`
- Modify: `packages/simulation/src/market.ts`
- Modify: `packages/simulation/src/market.test.ts`
- Modify: `packages/simulation/src/index.ts`
- Modify: `pnpm-lock.yaml`

- [ ] **Step 1: Write failing new-world tests**

Assert schema/version constants, full Cutter condition, reputation 0, all eight
route activity values within 20–60, no event, no interruption, and the same
seed producing identical piracy.

- [ ] **Step 2: Write failing piracy evolution tests**

Advance across day 1 and day 5. Assert one draw per route/day plus exactly three
event draws on day 5, bounds 0–100, event duration 72 hours, stable route/type,
and expiration. Verify market stocks remain deterministic for a seed after
adding piracy draws.

- [ ] **Step 3: Write failing migration tests**

Embed a complete schema-1 fixture using `createWorld(42)` shape. Prove:

- migration produces schema 2 and passes invariants;
- revision and command journal do not change;
- RNG state does not change;
- docked and at-sea fixtures migrate;
- repeated migration is idempotent;
- two JSON-equivalent v1 local/remote snapshots produce equal v2 checksums;
- unsupported schema 0/3 fails without partial data.

- [ ] **Step 4: Run and confirm RED**

```bash
rtk pnpm exec vitest run packages/simulation/src/create-world.test.ts packages/simulation/src/piracy.test.ts packages/simulation/src/migrations.test.ts packages/simulation/src/market.test.ts
```

Expected: FAIL.

- [ ] **Step 5: Implement schema 2**

Add `@archipelago/combat` as a workspace dependency/reference. Add condition,
reputation, piracy, scheduled encounter, interruption, and
`appliedCombatOutcomeIds` capped at 20.

Replace simulation's RNG implementation with:

```ts
export { nextRandom, randomInt } from '@archipelago/combat';
export type { RandomResult } from '@archipelago/combat';
```

Implement `initializePiracy(seed)` with a stable route-string hash and no use of
stored RNG. Call `advancePiracy` immediately after each daily market
settlement.

- [ ] **Step 6: Implement explicit migration**

Keep a private Zod schema for legacy version 1. `migrateSnapshot(input)` first
detects the numeric schema, parses with the matching schema, transforms once,
then validates current invariants. `parseSnapshot` will call it in Task 7.

- [ ] **Step 7: Run focused tests**

```bash
rtk pnpm exec vitest run packages/simulation/src/create-world.test.ts packages/simulation/src/piracy.test.ts packages/simulation/src/migrations.test.ts packages/simulation/src/market.test.ts
rtk pnpm typecheck
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
rtk git add packages/simulation/package.json packages/simulation/tsconfig.json packages/simulation/src/model.ts packages/simulation/src/rng.ts packages/simulation/src/piracy.ts packages/simulation/src/piracy.test.ts packages/simulation/src/migrations.ts packages/simulation/src/migrations.test.ts packages/simulation/src/create-world.ts packages/simulation/src/create-world.test.ts packages/simulation/src/market.ts packages/simulation/src/market.test.ts packages/simulation/src/index.ts pnpm-lock.yaml
rtk git commit -m "feat: migrate campaigns to regional piracy"
```

---

### Task 7: Integrate encounter interruption and combat commands

**Files:**

- Create: `packages/simulation/src/combat-integration.ts`
- Create: `packages/simulation/src/combat-integration.test.ts`
- Modify: `packages/simulation/src/travel.ts`
- Modify: `packages/simulation/src/travel.test.ts`
- Modify: `packages/simulation/src/commands.ts`
- Modify: `packages/simulation/src/commands.test.ts`
- Modify: `packages/simulation/src/errors.ts`
- Modify: `packages/simulation/src/invariants.ts`
- Modify: `packages/simulation/src/snapshot.ts`
- Modify: `packages/simulation/src/shipyard.ts`
- Modify: `packages/simulation/src/shipyard.test.ts`
- Modify: `packages/simulation/src/index.ts`

- [ ] **Step 1: Write failing voyage danger/scheduling tests**

Prove quote compatibility:

```ts
const quote = quoteVoyage(state, 'coral-reach');
expect(quote.risk).toBe('low');
expect(quote.danger.factors.map((factor) => factor.id)).toEqual([
  'route',
  'pirate-activity',
  'cargo-value',
  'cannons',
  'damage',
]);
```

Add deterministic departure tests for encounter/no-encounter seeds and exact
three-draw RNG advancement. Lock seed 1's opening Tortuga-to-Nassau voyage as
no encounter so the existing core trading journey remains stable.

- [ ] **Step 2: Write interruption tests**

For a state with a scheduled encounter, `advanceToNextEvent` must stop at the
encounter hour, create `parley`, clear the schedule, advance contracts/markets,
and not discover/arrive at the destination. Calling it again while interrupted
must throw without mutation.

- [ ] **Step 3: Write every combat command transition**

Cover:

- START_COMBAT: parley → round-1 combat;
- ATTEMPT_ESCAPE success: parley → escaped outcome;
- ATTEMPT_ESCAPE failure: parley → penalized round-1 combat;
- SURRENDER cargo/ransom: parley → applied outcome;
- AUTO_RESOLVE_COMBAT: parley → applied outcome using shared resolver;
- RESOLVE_COMBAT_ROUND: combat → next round or applied outcome;
- ACKNOWLEDGE_COMBAT_OUTCOME: outcome → voyage resume/forced dock;
- REFIT_SHIP: docked damaged → full condition;
- every wrong-phase command rejects and preserves JSON input;
- one applied outcome ID cannot apply twice.

- [ ] **Step 4: Run and confirm RED**

```bash
rtk pnpm exec vitest run packages/simulation/src/travel.test.ts packages/simulation/src/combat-integration.test.ts packages/simulation/src/commands.test.ts
```

Expected: FAIL.

- [ ] **Step 5: Implement integration commands**

Extend `GameCommand` and `GameCommandType` with:

```ts
| { type: 'ATTEMPT_ESCAPE' }
| { type: 'SURRENDER'; payment: 'cargo' | 'ransom' }
| { type: 'AUTO_RESOLVE_COMBAT' }
| { type: 'START_COMBAT' }
| { type: 'RESOLVE_COMBAT_ROUND'; plan: CombatPlan }
| { type: 'ACKNOWLEDGE_COMBAT_OUTCOME' }
| { type: 'REFIT_SHIP' }
```

`combat-integration.ts` converts combat-package effects into a cloned
`WorldState`, appends structured journal messages, expires contracts at
advanced hours, and calls invariants once after all changes.

- [ ] **Step 6: Add exhaustive invariants**

Validate:

- class-bounded hull/sails/crew and morale 0–100;
- reputation 0–100;
- all eight route activity keys and values;
- event route/time/modifier;
- scheduled encounter strictly inside its voyage;
- interruption only while at sea;
- combat round 1–6, finite poses, nonnegative ammunition, condition bounds;
- a pending outcome ID is present exactly once in applied outcome history;
- applied outcome history ≤ 20;
- no arrival in the past.

- [ ] **Step 7: Migrate snapshots and initialize purchased ships**

Change `parseSnapshot` to `migrateSnapshot` then current Zod parse/invariants.
Update `buyShip` so every new class starts with full profile condition and
morale 100.

- [ ] **Step 8: Run focused tests**

```bash
rtk pnpm exec vitest run packages/simulation/src/travel.test.ts packages/simulation/src/combat-integration.test.ts packages/simulation/src/commands.test.ts packages/simulation/src/shipyard.test.ts packages/simulation/src/migrations.test.ts
```

Expected: PASS.

- [ ] **Step 9: Commit**

```bash
rtk git add packages/simulation/src/combat-integration.ts packages/simulation/src/combat-integration.test.ts packages/simulation/src/travel.ts packages/simulation/src/travel.test.ts packages/simulation/src/commands.ts packages/simulation/src/commands.test.ts packages/simulation/src/errors.ts packages/simulation/src/invariants.ts packages/simulation/src/snapshot.ts packages/simulation/src/shipyard.ts packages/simulation/src/shipyard.test.ts packages/simulation/src/index.ts
rtk git commit -m "feat: interrupt voyages with pirate combat"
```

---

### Task 8: Extend worker protocol and sanitized CombatView

**Files:**

- Modify: `packages/simulation/src/protocol.ts`
- Modify: `packages/simulation/src/session.ts`
- Modify: `packages/simulation/src/session.test.ts`
- Modify: `packages/simulation/src/view.ts`
- Create: `packages/simulation/src/view.test.ts`

- [ ] **Step 1: Write failing protocol/session tests**

Test Zod acceptance for all seven commands and rejection for:

- unknown turn/sail/action/ammunition;
- fire without ammunition property;
- surrender with unknown payment;
- extra unrecognized command fields.

- [ ] **Step 2: Write invalid-command immutability tests**

Initialize a combat snapshot, take a snapshot, send an invalid round plan, take
another snapshot, and assert byte equality apart from request ID. Error code is
`INVALID_COMBAT_PLAN`.

- [ ] **Step 3: Write CombatView filtering tests**

`GameView` exposes:

- player condition and reputation;
- current danger/encounter public details;
- combat poses, condition, ammunition, round, structured log, and outcome;
- no combat RNG state;
- no future enemy plan;
- no hidden encounter roll.

`diffGameView` must patch `piracy` and `voyageInterruption` independently.
Place these assertions in `view.test.ts`.

- [ ] **Step 4: Run and confirm RED**

```bash
rtk pnpm exec vitest run packages/simulation/src/session.test.ts packages/simulation/src/view.test.ts packages/simulation/src/combat-integration.test.ts
```

Expected: FAIL.

- [ ] **Step 5: Implement protocol and sanitized view**

Keep every state-changing combat/refit action on the existing validated
`command` worker request. Refits are previewed with the pure
`calculateRefitQuote` function and authoritatively recalculated by
`REFIT_SHIP`; do not add a quote request or one client method per combat
command.

- [ ] **Step 6: Run focused tests**

```bash
rtk pnpm exec vitest run packages/simulation/src/session.test.ts packages/simulation/src/view.test.ts apps/web/src/game/use-game-command.test.tsx
rtk pnpm typecheck
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
rtk git add packages/simulation/src/protocol.ts packages/simulation/src/session.ts packages/simulation/src/session.test.ts packages/simulation/src/view.ts packages/simulation/src/view.test.ts
rtk git commit -m "feat: expose resumable combat through the worker"
```

---

### Task 9: Preserve migration and round saves across local/cloud continuation

**Files:**

- Modify: `apps/web/src/game/game-controller.ts`
- Modify: `apps/web/src/game/game-controller.test.ts`
- Modify: `apps/web/src/persistence/backup.ts`
- Modify: `apps/web/src/persistence/backup.test.ts`
- Modify: `apps/web/src/persistence/remote-save-schema.ts`
- Modify: `apps/web/src/persistence/remote-save-repository.test.ts`
- Modify: `apps/web/src/persistence/reconciliation.ts`
- Modify: `apps/web/src/persistence/reconciliation.test.ts`
- Modify: `apps/web/src/persistence/save-sync-coordinator.ts`
- Modify: `apps/web/src/persistence/save-sync-coordinator.test.ts`

- [ ] **Step 1: Write local-first combat ordering tests**

For commands that enter parley and resolve a round, assert:

```ts
expect(client.command).toHaveBeenCalledBefore(client.snapshot);
expect(client.snapshot).toHaveBeenCalledBefore(local.persist);
expect(local.persist).toHaveBeenCalledBefore(sync.enqueue);
```

Rejecting a combat command must call neither persist nor enqueue. A completed
round must produce exactly one local persist and one non-blocking enqueue.

- [ ] **Step 2: Write backup migration tests**

Import a schema-1 backup and assert the active worker/repository receive schema
2 with unchanged revision. Export during parley, round 3, and outcome; reimport
each and assert exact interruption state.

- [ ] **Step 3: Write reconciliation normalization tests**

Cover:

- same v1 local/remote snapshot → migrate both → identical checksum/no conflict;
- v1 local and semantically equal v2 remote → no conflict;
- higher-revision v1 remote → migrate, adopt, persist v2, enqueue metadata v2;
- invalid v1 remote never replaces valid local;
- round-2 device A versus round-3 same-lineage device B chooses round 3;
- same revision/different combat plan remains a recoverable conflict.

- [ ] **Step 4: Run and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/game/game-controller.test.ts apps/web/src/persistence/backup.test.ts apps/web/src/persistence/reconciliation.test.ts apps/web/src/persistence/save-sync-coordinator.test.ts apps/web/src/persistence/remote-save-repository.test.ts
```

Expected: FAIL.

- [ ] **Step 5: Normalize before checksum**

Use one exported simulation function:

```ts
const normalized = migrateSnapshot(candidate);
const checksum = await checksumSnapshot(normalized);
```

Apply it consistently to local activation, remote download, backup import, and
recovery restore. Persist migrated state without incrementing simulation
revision, then enqueue it if cloud metadata is stale.

- [ ] **Step 6: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/game/game-controller.test.ts apps/web/src/persistence/backup.test.ts apps/web/src/persistence/reconciliation.test.ts apps/web/src/persistence/save-sync-coordinator.test.ts apps/web/src/persistence/remote-save-repository.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
rtk git add apps/web/src/game/game-controller.ts apps/web/src/game/game-controller.test.ts apps/web/src/persistence/backup.ts apps/web/src/persistence/backup.test.ts apps/web/src/persistence/remote-save-schema.ts apps/web/src/persistence/remote-save-repository.test.ts apps/web/src/persistence/reconciliation.ts apps/web/src/persistence/reconciliation.test.ts apps/web/src/persistence/save-sync-coordinator.ts apps/web/src/persistence/save-sync-coordinator.test.ts
rtk git commit -m "feat: resume combat across cloud saves"
```

---

### Task 10: Show danger, persistent condition, and dockside refit

**Files:**

- Modify: `apps/web/src/screens/MapScreen.tsx`
- Modify: `apps/web/src/screens/MapScreen.test.tsx`
- Modify: `apps/web/src/screens/FleetScreen.tsx`
- Modify: `apps/web/src/screens/FleetScreen.test.tsx`
- Modify: `apps/web/src/app/ResourceBar.tsx`
- Modify: `apps/web/src/app/ResourceBar.test.tsx`
- Modify: `apps/web/src/styles/index.css`

- [ ] **Step 1: Write failing route-danger tests**

For a selected destination assert visible level, percentage, and named factors.
The route summary must say, for example:

```text
Guarded danger · 18% encounter chance
Pirate activity +9 · Cannons -3 · Cargo value +2
```

Do not rely on color alone. Preserve the legacy `low risk` text where existing
tests require it, then append the richer danger explanation.

- [ ] **Step 2: Write failing condition/refit tests**

Fleet shows semantic meters and exact values:

```text
Hull 52/70
Sails 61/75
Crew 14/18
Morale 68/100
```

Cover:

- full condition says `Vessel ready` and no refit button;
- damage calculates the shared pure quote and shows point breakdown/cost;
- affordable `Refit vessel` sends `{ type: 'REFIT_SHIP' }`;
- unaffordable refit is disabled with visible reason;
- at sea refit is unavailable;
- ResourceBar shows `Ship damaged` at any ratio below 50% and reputation text
  remains available to assistive technology.

- [ ] **Step 3: Run and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/screens/MapScreen.test.tsx apps/web/src/screens/FleetScreen.test.tsx apps/web/src/app/ResourceBar.test.tsx
```

Expected: FAIL.

- [ ] **Step 4: Implement accessible danger and condition UI**

Use native `<meter min={0} max={maximum} value={current}>` with visible numeric
text. Use one polite live region for a successful refit. Keep 48 CSS-pixel
targets and existing high-contrast/reduced-motion tokens.

- [ ] **Step 5: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/screens/MapScreen.test.tsx apps/web/src/screens/FleetScreen.test.tsx apps/web/src/app/ResourceBar.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/screens/MapScreen.tsx apps/web/src/screens/MapScreen.test.tsx apps/web/src/screens/FleetScreen.tsx apps/web/src/screens/FleetScreen.test.tsx apps/web/src/app/ResourceBar.tsx apps/web/src/app/ResourceBar.test.tsx apps/web/src/styles/index.css
rtk git commit -m "feat: show voyage danger and ship condition"
```

---

### Task 11: Build the parley and tactical command experience

**Files:**

- Create: `apps/web/src/combat/EncounterScreen.tsx`
- Create: `apps/web/src/combat/EncounterScreen.test.tsx`
- Create: `apps/web/src/combat/CombatPlanner.tsx`
- Create: `apps/web/src/combat/CombatPlanner.test.tsx`
- Create: `apps/web/src/combat/CombatIntelligence.tsx`
- Create: `apps/web/src/combat/CombatIntelligence.test.tsx`
- Create: `apps/web/src/combat/CombatScreen.tsx`
- Create: `apps/web/src/combat/CombatScreen.test.tsx`
- Create: `apps/web/src/combat/combat-presentation.ts`
- Create: `apps/web/src/combat/combat-presentation.test.ts`

- [ ] **Step 1: Write failing parley tests**

Render the complete enemy/estimate fixture. Assert:

- enemy vessel name/class and strength;
- escape percentage;
- hull/sail/crew likely-loss ranges;
- cargo and ransom surrender terms;
- disabled unavailable surrender option;
- buttons dispatch exact ATTEMPT_ESCAPE, SURRENDER, AUTO_RESOLVE_COMBAT, and
  START_COMBAT commands;
- initial focus lands on the encounter heading;
- errors remain in the parley state.

- [ ] **Step 2: Write failing planner tests**

The form uses fieldsets/legends:

```text
Heading: Port / Hold / Starboard
Sails: Reefed / Battle / Full
Action: Fire / Brace / Repair / Board / Disengage
Ammunition: Round / Chain / Grape
```

Assert defaults `Hold`, `Battle`, `Brace`; ammo appears only for Fire; repair
target appears only for Repair; impossible actions are disabled with visible
reasons; and Submit dispatches one exact `RESOLVE_COMBAT_ROUND` plan.

- [ ] **Step 3: Write failing intelligence tests**

Show predicted movement/range, broadside validity, ammo counts, both ships'
condition/morale, damage-role help, round number, and structured combat log.
New round entries use one polite live region without rereading the full log.

- [ ] **Step 4: Write failing outcome/resume tests**

CombatScreen shows all five outcome variants, applied rewards/losses, current
condition, forced port when relevant, and one `Continue voyage` or
`Return to port` button dispatching ACKNOWLEDGE_COMBAT_OUTCOME.

- [ ] **Step 5: Run and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/combat/EncounterScreen.test.tsx apps/web/src/combat/CombatPlanner.test.tsx apps/web/src/combat/CombatIntelligence.test.tsx apps/web/src/combat/CombatScreen.test.tsx apps/web/src/combat/combat-presentation.test.ts
```

Expected: FAIL.

- [ ] **Step 6: Implement the immutable presentation adapter**

`buildCombatPresentation(view, pendingPlan)` delegates prediction to
`@archipelago/combat`, freezes its result, and never fabricates hit/damage
outcomes.

Keep `CombatPlanner` controlled. After a successful round revision, reset it to
Hold/Battle/Brace and focus the new round heading. While the command promise is
pending, disable only duplicate submission, not recovery/account controls.

- [ ] **Step 7: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/combat/EncounterScreen.test.tsx apps/web/src/combat/CombatPlanner.test.tsx apps/web/src/combat/CombatIntelligence.test.tsx apps/web/src/combat/CombatScreen.test.tsx apps/web/src/combat/combat-presentation.test.ts
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
rtk git add apps/web/src/combat/EncounterScreen.tsx apps/web/src/combat/EncounterScreen.test.tsx apps/web/src/combat/CombatPlanner.tsx apps/web/src/combat/CombatPlanner.test.tsx apps/web/src/combat/CombatIntelligence.tsx apps/web/src/combat/CombatIntelligence.test.tsx apps/web/src/combat/CombatScreen.tsx apps/web/src/combat/CombatScreen.test.tsx apps/web/src/combat/combat-presentation.ts apps/web/src/combat/combat-presentation.test.ts
rtk git commit -m "feat: add naval combat command experience"
```

---

### Task 12: Add the static tactical presentation and mobile boundary

**Files:**

- Create: `apps/web/src/combat/StaticCombat.tsx`
- Create: `apps/web/src/combat/StaticCombat.test.tsx`
- Create: `apps/web/src/combat/CombatSurface.tsx`
- Create: `apps/web/src/combat/CombatSurface.test.tsx`
- Create: `apps/web/src/combat/three/ThreeCombat.tsx`
- Modify: `apps/web/src/combat/CombatScreen.tsx`
- Modify: `apps/web/src/styles/index.css`

- [ ] **Step 1: Write failing static presentation tests**

Render SVG with:

- two class-specific ship silhouettes at current poses;
- heading arrows;
- dashed predicted player movement;
- range line and numeric label;
- broadside arcs when Fire is selected;
- distinct player/enemy labels and patterns, not color only;
- no buttons or command callbacks inside the renderer.

Assert `onReady` after first SVG layout effect, with no timer.

- [ ] **Step 2: Write the capability/import boundary tests**

Reuse `chooseMapMode` from Milestone 3. Inject `loadThreeCombat` and prove:

- mobile/coarse/reduced-motion/Save-Data/WebGL failure never calls it;
- capable desktop calls once;
- rejected import renders ready StaticCombat;
- stale import after mode change does not mount;
- no `three`, `ThreeCombat`, or model-loader static import exists in
  `CombatSurface.tsx`.

- [ ] **Step 3: Run and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/combat/StaticCombat.test.tsx apps/web/src/combat/CombatSurface.test.tsx apps/web/src/combat/CombatScreen.test.tsx
```

Expected: FAIL.

- [ ] **Step 4: Implement static-first surface**

Use host attributes:

```text
data-combat-mode="three" | "static"
data-combat-ready="false" | "true"
data-combat-fallback="" | "capability" | "webgl" | "asset"
```

Create a safe pre-scene `ThreeCombat.tsx` with final props that reports WebGL
fallback until Task 13 supplies the imperative scene. This keeps the
intermediate commit buildable.

- [ ] **Step 5: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/combat/StaticCombat.test.tsx apps/web/src/combat/CombatSurface.test.tsx apps/web/src/combat/CombatScreen.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/combat/StaticCombat.tsx apps/web/src/combat/StaticCombat.test.tsx apps/web/src/combat/CombatSurface.tsx apps/web/src/combat/CombatSurface.test.tsx apps/web/src/combat/three/ThreeCombat.tsx apps/web/src/combat/CombatScreen.tsx apps/web/src/styles/index.css
rtk git commit -m "feat: add static tactical combat surface"
```

---

### Task 13: Reuse map ships in the desktop tactical scene

**Files:**

- Modify: `apps/web/src/map/three/model-registry.ts`
- Modify: `apps/web/src/map/three/load-model.ts`
- Create: `apps/web/src/combat/three/create-three-combat.ts`
- Create: `apps/web/src/combat/three/create-three-combat.test.ts`
- Modify: `apps/web/src/combat/three/ThreeCombat.tsx`
- Modify: `apps/web/src/combat/CombatSurface.tsx`
- Modify: `apps/web/src/combat/CombatSurface.test.tsx`

- [ ] **Step 1: Export safe shared model access**

Write tests proving combat requests the exact same
`SHIP_MODEL_BY_CLASS[classId]` URLs and cached clone function as the map.
Loading player/enemy of the same class shares one source promise but returns two
scene roots. After `SkeletonUtils.clone`, clone each geometry and material
owned by a live scene instance so disposing the map or one combat ship cannot
invalidate the cached source or the other ship. Texture ownership remains in
the reference-counted source cache and is released only when that cache entry
is evicted.

- [ ] **Step 2: Write imperative scene lifecycle tests**

Inject renderer, RAF, resize/visibility observers, model loader, and clock.
Prove:

- fixed orthographic camera frames the tactical bounds;
- DPR caps at 1.5;
- both class-correct ships load and compile before first ready render;
- immutable snapshot update interpolates old→new pose for exactly 700 ms;
- reduced-motion test seam snaps immediately;
- cannon flash/wake are cosmetic and never call a game command;
- animation completion does not alter presentation input;
- model failure creates a class-sized hull marker and keeps ready;
- WebGL/context failure reports fatal fallback;
- hidden/offscreen scene pauses;
- update after destroy is ignored;
- mixer `stopAllAction` then `uncacheRoot`, scene resource disposal, renderer
  disposal, listener removal, observer disconnect, and canvas removal happen
  once.

- [ ] **Step 3: Run and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/combat/three/create-three-combat.test.ts apps/web/src/combat/CombatSurface.test.tsx
```

Expected: FAIL.

- [ ] **Step 4: Build the tactical scene**

Use:

- one restrained low-poly sea plane;
- fixed orthographic camera, no orbit/pan controls;
- existing cached `loadModelClone`;
- two ship pivots;
- heading/prediction line geometry;
- simple broadside arc/range rings;
- ambient + directional lighting;
- no shadows, post-processing, physics, new texture, or new GLB.

Call `renderer.compileAsync(scene, camera)` before the first ready render.
Maintain previous/current immutable snapshots separately from interpolated
Object3D transforms.

- [ ] **Step 5: Implement fallback and run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/combat/three/create-three-combat.test.ts apps/web/src/combat/CombatSurface.test.tsx apps/web/src/map/three/load-model.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/map/three/model-registry.ts apps/web/src/map/three/load-model.ts apps/web/src/combat/three/create-three-combat.ts apps/web/src/combat/three/create-three-combat.test.ts apps/web/src/combat/three/ThreeCombat.tsx apps/web/src/combat/CombatSurface.tsx apps/web/src/combat/CombatSurface.test.tsx
rtk git commit -m "feat: animate tactical combat with shared ships"
```

---

### Task 14: Force and restore the combat workspace in the command deck

**Files:**

- Modify: `apps/web/src/app/screen-state.ts`
- Modify: `apps/web/src/app/screen-state.test.ts`
- Modify: `apps/web/src/app/App.tsx`
- Modify: `apps/web/src/app/App.test.tsx`
- Modify: `apps/web/src/app/CommandDeck.tsx`
- Modify: `apps/web/src/app/CommandDeck.test.tsx`
- Modify: `apps/web/src/app/IntelligencePanel.tsx`
- Modify: `apps/web/src/app/IntelligencePanel.test.tsx`
- Modify: `apps/web/src/styles/index.css`

- [ ] **Step 1: Write forced-workspace URL tests**

`deriveRequiredWorkspace(view)` returns:

- `encounter` for parley;
- `combat` for combat/outcome;
- null otherwise.

When required, normalize URL with `history.replaceState`:

```text
?screen=encounter
?screen=combat
```

Back/forward or primary navigation cannot hide unresolved interruption. After
ACKNOWLEDGE clears it, restore `?screen=map` and focus the map heading.

- [ ] **Step 2: Write shell integration tests**

Prove:

- parley and combat render in central workspace while ResourceBar, sync status,
  profile/recovery, and error boundary remain available;
- trading/shipyard commands are unavailable during interruption;
- primary navigation is visibly disabled with explanation, not removed;
- CommandDeck hosts planner on desktop and sticky mobile sheet;
- IntelligencePanel hosts CombatIntelligence on desktop and Captain's Log
  drawer form on mobile;
- reload at parley, round 3, and outcome selects the required workspace;
- renderer failure leaves all React combat commands operational.

- [ ] **Step 3: Run and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/app/screen-state.test.ts apps/web/src/app/App.test.tsx apps/web/src/app/CommandDeck.test.tsx apps/web/src/app/IntelligencePanel.test.tsx
```

Expected: FAIL.

- [ ] **Step 4: Integrate without duplicate command ownership**

Keep one controlled `CombatPlanner` instance in `CommandDeck`. CombatScreen
receives its pending plan for prediction/presentation and renders status/outcome
only. Do not render a second submit control in the canvas/static surface.

On mobile, the sticky sheet uses the same component and DOM order. CSS changes
layout only; it does not create a separate plan state.

- [ ] **Step 5: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/app/screen-state.test.ts apps/web/src/app/App.test.tsx apps/web/src/app/CommandDeck.test.tsx apps/web/src/app/IntelligencePanel.test.tsx apps/web/src/combat/CombatScreen.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/app/screen-state.ts apps/web/src/app/screen-state.test.ts apps/web/src/app/App.tsx apps/web/src/app/App.test.tsx apps/web/src/app/CommandDeck.tsx apps/web/src/app/CommandDeck.test.tsx apps/web/src/app/IntelligencePanel.tsx apps/web/src/app/IntelligencePanel.test.tsx apps/web/src/styles/index.css
rtk git commit -m "feat: integrate combat into the command deck"
```

---

### Task 15: Add deterministic combat fixtures and browser acceptance

**Files:**

- Create: `scripts/generate-combat-fixture.mjs`
- Create: `tests/fixtures/combat-before-encounter.backup.json`
- Create: `tests/e2e/combat.spec.ts`
- Create: `tests/e2e/combat-mobile.spec.ts`
- Create: `tests/e2e/combat-fallback.spec.ts`
- Create: `tests/e2e/combat-persistence.spec.ts`
- Modify: `tests/e2e/trading-loop.spec.ts`
- Modify: `tests/e2e/pwa.spec.ts`
- Modify: `tests/e2e/performance.spec.ts`
- Modify: `scripts/check-build-budget.mjs`
- Modify: `package.json`

- [ ] **Step 1: Generate a reproducible fixture**

The script:

1. creates schema-2 world seed 42;
2. buys one Grain;
3. departs on a route;
4. overrides only the scheduled encounter with an encounter generated through
   public combat APIs at departure+2;
5. validates invariants;
6. wraps through the real backup envelope;
7. writes stable formatted JSON;
8. reparses the written fixture and compares exact state.

Add:

```json
{
  "scripts": {
    "fixture:combat": "tsx scripts/generate-combat-fixture.mjs",
    "fixture:combat:check": "tsx scripts/generate-combat-fixture.mjs --check"
  }
}
```

- [ ] **Step 2: Add desktop combat journey**

Import the fixture through the real backup UI, then:

1. Advance to encounter;
2. verify enemy/strength/escape/loss/terms;
3. Fight manually;
4. select heading, sails, Fire, and ammunition;
5. verify predicted range/broadside;
6. submit one round;
7. verify round log and local Saved state;
8. reload and verify exact next round/condition/ammo;
9. Auto-resolve remaining rounds only through the public choice available after
   reimporting a parley fixture in a second test;
10. acknowledge outcome;
11. verify voyage resume or forced port and persisted condition.

- [ ] **Step 3: Add 360×800 static/mobile journey**

Begin request collection before `page.goto`. Assert throughout parley, manual
round, reload, and outcome:

- `data-combat-mode="static"`;
- `data-combat-ready="true"`;
- no canvas;
- no `.glb`, Three.js, or `ThreeCombat` chunk request;
- all controls ≥48 CSS pixels;
- no horizontal overflow;
- complete keyboard/touch decision flow;
- same command/outcome data as desktop fixture.

- [ ] **Step 4: Add fallback journey**

On desktop abort one ship GLB and separately force WebGL context loss. Assert
asset marker or ready StaticCombat, React commands still submit, round state
persists, and no duplicate command occurs during fallback.

- [ ] **Step 5: Add cloud/local resume**

Using the Milestone 2 local Supabase project:

- device A enters round 2 and syncs;
- device B loads exact round 2, resolves round 3, and syncs;
- device A reconnects and adopts higher same-lineage revision;
- an offline divergent same-revision plan creates conflict with both branches;
- choosing either branch resumes its exact combat state.

- [ ] **Step 6: Update existing journeys**

Keep `trading-loop.spec.ts` on its existing seed-1 opening
Tortuga-to-Nassau journey and assert no encounter, matching Task 7's locked
deterministic fixture. The 1,000-run balance script resolves every generated
interruption through public auto-resolve/acknowledge commands. Never clear
`voyageInterruption` directly.

PWA test reloads offline at round 2 and retains static command controls.
Performance test loads `/?screen=port` first, asserts no combat chunk, then
imports/enters combat and verifies lazy load plus initial/map budgets.

- [ ] **Step 7: Run browser checks**

```bash
rtk pnpm fixture:combat:check
rtk pnpm exec playwright test tests/e2e/combat.spec.ts --project=desktop
rtk pnpm exec playwright test tests/e2e/combat-mobile.spec.ts --project=mobile
rtk pnpm exec playwright test tests/e2e/combat-fallback.spec.ts --project=desktop
rtk pnpm exec playwright test tests/e2e/combat-persistence.spec.ts
rtk pnpm exec playwright test tests/e2e/trading-loop.spec.ts
rtk pnpm exec playwright test tests/e2e/pwa.spec.ts
rtk pnpm exec playwright test tests/e2e/performance.spec.ts
```

Expected: PASS.

- [ ] **Step 8: Inspect tactical screenshots**

Capture and inspect at original resolution:

```text
/tmp/port-royale-combat-parley-desktop.png
/tmp/port-royale-combat-round-desktop.png
/tmp/port-royale-combat-outcome-desktop.png
/tmp/port-royale-combat-round-mobile.png
```

Verify enemy/player identity, heading, range, broadside, condition, plan, log,
and primary action are readable; the ships are class-correct; the scene does
not compete with HUD text; no essential information relies on color/motion;
and the mobile sheet leaves enough tactical context visible.

- [ ] **Step 9: Commit**

```bash
rtk git add scripts/generate-combat-fixture.mjs tests/fixtures/combat-before-encounter.backup.json tests/e2e/combat.spec.ts tests/e2e/combat-mobile.spec.ts tests/e2e/combat-fallback.spec.ts tests/e2e/combat-persistence.spec.ts tests/e2e/trading-loop.spec.ts tests/e2e/pwa.spec.ts tests/e2e/performance.spec.ts scripts/check-build-budget.mjs package.json
rtk git commit -m "test: prove resumable naval combat journeys"
```

---

### Task 16: Balance and fuzz the complete piracy/combat system

**Files:**

- Create: `scripts/balance-combat.mjs`
- Modify: `scripts/balance-vertical-slice.mjs`
- Modify: `package.json`

- [ ] **Step 1: Write the combat benchmark**

Run 10,000 seeded battles across every class matchup and damaged/full states.
For each, assert:

- no throw or invariant failure;
- deterministic replay hash equality;
- completion in ≤6 rounds;
- nonnegative ammunition/money/cargo;
- bounded condition/reputation;
- no cargo capacity overflow;
- identical auto-resolve and repeated AI/manual result;
- defeat stabilization leaves departure-safe condition.

Report:

```json
{
  "runs": 10000,
  "invariantFailures": 0,
  "replayMismatches": 0,
  "manualAutoMismatches": 0,
  "roundCapFailures": 0,
  "starterLowRouteSurvivalRate": 0,
  "outcomes": {}
}
```

Fail unless:

- all four failure counts are zero;
- starter Cutter auto-resolve survival on low-risk routes is 0.65–0.9;
- at least four outcome kinds appear;
- victory and defeat each appear in at least 5% of all runs.

- [ ] **Step 2: Extend the trading benchmark**

For each interrupted voyage, call only exported simulation commands:

```js
if (state.voyageInterruption?.kind === 'parley') {
  state = executeCommand(state, { type: 'AUTO_RESOLVE_COMBAT' });
}
if (state.voyageInterruption?.kind === 'outcome') {
  state = executeCommand(state, {
    type: 'ACKNOWLEDGE_COMBAT_OUTCOME',
  });
}
```

Keep the existing 1,000-run trading profitability and invariant thresholds.
Add counts for encounters, victories, escapes, surrenders, and defeats.

- [ ] **Step 3: Add script and run**

```json
{
  "scripts": {
    "benchmark:combat": "node scripts/balance-combat.mjs"
  }
}
```

Run:

```bash
rtk pnpm benchmark:combat
rtk pnpm benchmark:balance
```

Expected: both exit 0 and print zero failure counts.

- [ ] **Step 4: Tune only declared constants**

If thresholds fail, change only:

- encounter chance clamp/base factor constants;
- hit/damage coefficients;
- AI policy thresholds;
- outcome reward/loss values.

Do not add seed exceptions, E2E-only rules, hidden auto-resolve modifiers, or
different manual/automatic resolvers. Record final constants and benchmark
summary in a comment at the top of `balance-combat.mjs`.

- [ ] **Step 5: Commit**

```bash
rtk git add scripts/balance-combat.mjs scripts/balance-vertical-slice.mjs package.json
rtk git commit -m "test: balance deterministic naval combat"
```

---

### Task 17: Complete the Milestone 4 gate

**Files:** None. If a check fails, return to the task that owns the failing file,
fix it with that task's focused test, and commit only that task's exact paths
before restarting this gate.

- [ ] **Step 1: Prove no forbidden nondeterminism or presentation authority**

```bash
rtk rg -n "Math\\.random|Date\\.now|performance\\.now" packages/combat packages/simulation
rtk rg -n "GameActions|\\.command\\(" apps/web/src/combat/StaticCombat.tsx apps/web/src/combat/CombatSurface.tsx apps/web/src/combat/three
```

Expected: no matches. Three.js animation may use its injected clock inside the
imperative presentation only; pure packages may not.

- [ ] **Step 2: Run pure package and simulation suites**

```bash
rtk pnpm exec vitest run packages/content/src packages/combat/src packages/simulation/src
rtk pnpm typecheck
```

Expected: PASS.

- [ ] **Step 3: Run persistence and UI suites**

```bash
rtk pnpm exec vitest run apps/web/src/combat apps/web/src/game apps/web/src/persistence apps/web/src/app apps/web/src/screens
```

Expected: PASS.

- [ ] **Step 4: Run balance, asset, database, build, and browser gates**

```bash
rtk pnpm benchmark:balance
rtk pnpm benchmark:combat
rtk pnpm fixture:combat:check
rtk pnpm check:map-assets
rtk pnpm test:db
rtk pnpm verify
rtk git diff --check
```

Expected: PASS. `check:bundle` inside verify reports initial gzip ≤12 MB, map
pack ≤20 MB, and no duplicate combat GLBs.

- [ ] **Step 5: Inspect scope and migration evidence**

```bash
rtk git status --short
rtk git diff --stat
rtk git diff --name-only
```

Expected: only Milestone 4 files are changed. Confirm the schema-1 fixture
migrates, the schema-2 combat fixture reparses, and the known untracked user
files remain untouched/un-staged.

- [ ] **Step 6: Run the clean-checkout proof**

```bash
rtk pnpm benchmark:balance
rtk pnpm benchmark:combat
rtk pnpm verify
rtk pnpm test:db
rtk pnpm check:map-assets
rtk git status --short --branch
```

Expected: all gates pass. The branch is clean except for the known pre-existing
untracked `.superpowers/`, `public/ships/JuliMappa/`,
`public/ships/JuliMappa 2/`, and `public/ships/juli.zip`.

---

## Milestone 4 Exit Checklist

- [ ] Voyage previews explain danger percentage and every active factor before
      departure, including a regional event when present.
- [ ] A scheduled encounter interrupts at its deterministic hour before
      arrival and never surprises the player without a prior danger preview.
- [ ] Parley exposes enemy, strength, escape, likely losses, both surrender
      terms, auto-resolve, and manual fight.
- [ ] Manual combat offers heading, sails, Fire, Brace, Repair, Board, and
      Disengage with round/chain/grape ammunition.
- [ ] Both ships move and act through one simultaneous deterministic resolver.
- [ ] Every round consumes the same 12 RNG draws in the documented order.
- [ ] Manual AI-plan replay and auto-resolve produce byte-identical results.
- [ ] Every battle finishes in three to six rounds under balanced normal play
      and never exceeds six.
- [ ] Hull, sails, crew, morale, ammunition, money, cargo, reputation, and
      round invariants hold across 10,000 seeded runs.
- [ ] Escape, surrender, victory, enemy escape, and defeat are reachable;
      defeat never ends or soft-locks the campaign.
- [ ] Ship damage persists, refit is explicit at port, and defeat stabilization
      always leaves a usable vessel.
- [ ] Parley, each completed round, and outcomes persist locally before cloud
      enqueue and resume exactly after reload/device continuation.
- [ ] Schema-1 saves migrate deterministically without revision/RNG changes or
      false cloud conflict.
- [ ] Invalid combat commands preserve the prior snapshot.
- [ ] Desktop reuses the five accepted map ship GLBs and cached loader with no
      new model pack.
- [ ] Mobile/static combat exposes identical decisions/results and makes zero
      Three.js/GLB requests.
- [ ] Renderer/model/WebGL failure preserves all React combat commands.
- [ ] No required decision depends on hover, color, motion, precise dragging,
      or twitch timing.
- [ ] The four required tactical screenshots pass visual review.
- [ ] Existing trading, account, cloud, map, PWA, accessibility, and performance
      journeys still pass.
- [ ] `benchmark:balance`, `benchmark:combat`, `verify`, `test:db`,
      `check:map-assets`, and `git diff --check` pass from the completed
      checkout.

## Roadmap Boundary

Stop after Milestone 4 is fully implemented and verified. Ship capture,
multi-ship combat, boarding minigames, pirate bases, diplomacy, conquest, and
multiplayer require a new product-design cycle and separate approved plans.
