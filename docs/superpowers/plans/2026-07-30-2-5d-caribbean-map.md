# 2.5D Caribbean Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Pixi regional map with an Age-of-Empires-inspired fixed 2.5D Caribbean chart that shows the player's real ship class and distinct modular harbors on desktop, preserves the same selection and departure workflow on a static mobile map, and degrades safely when WebGL or an individual model fails.

**Architecture:** `MapSurface` is the only React rendering boundary. It derives an immutable `MapPresentation` from `GameView`, chooses a static or Three.js implementation from an injectable capability snapshot, and emits port/ship UI selection without issuing simulation commands. The desktop implementation dynamically imports Three.js and owns its orthographic camera, constrained controls, scene objects, model registry, raycasting, resize/render loop, and disposal. The static implementation uses the same projected coordinates and presentation data with HTML/SVG overlays, so mobile never imports Three.js or requests GLBs.

**Tech Stack:** React 19.2, TypeScript 6, Three.js 0.185.1, glTF Transform CLI 4.4.2, Meshoptimizer 1.2.0, Vite 8.1.5, Tailwind CSS 4.3.3, Vitest 4.1.10, Testing Library 16.3.2, Playwright 1.62.

**Source design:** `docs/superpowers/specs/2026-07-30-game-expansion-roadmap-design.md`, sections 6, 8, 9, and 10.

**Technical references:**

- [Three.js repository and examples](https://github.com/mrdoob/three.js)
- [glTF Transform CLI](https://github.com/donmccurdy/glTF-Transform/tree/main/packages/cli)
- [Kenney Pirate Kit 2.1](https://kenney.nl/assets/pirate-kit), Creative Commons CC0

---

## Scope

This is Milestone 3 only.

Deliver:

- a fixed orthographic Caribbean terrain surface with shallow elevation;
- bounded zoom and pan plus a small, readable tilt and horizontal adjustment;
- Reset View and Follow Ship controls with keyboard-accessible equivalents;
- selectable routes, ports, and the active vessel;
- five class-correct optimized ship GLBs: Cutter, Schooner, Caravel, Brig, and Barque;
- a shared optimized model library for docks, structures, towers, palms, rocks, props, and anchored boats;
- six distinct port compositions with faction color, landmark, label, and discovery state;
- a docked ship position beside the current harbor and a simulation-derived at-sea route position and heading;
- subtle water, sail, wake, and hull motion on capable desktop devices;
- an equivalent static mobile/low-capability map with HTML/SVG overlays;
- individual asset fallbacks and full-scene static fallback;
- map asset caching, deterministic teardown, adaptive 60/30 FPS rendering, and explicit asset/bundle budgets;
- keyboard, touch, context-loss, mobile-network, visual, and performance acceptance coverage.

Preserve:

- every simulation command, `GameView` field, save schema, worker protocol, account/sync state, and persistence behavior;
- Milestone 1 URL-backed navigation, intelligence panel, and explicit Depart command;
- Milestone 2 guest/account/cloud continuation behavior;
- the existing destination list as a precise non-canvas selection path;
- the existing `/art/caribbean.gif` until the matching WebP static base is accepted;
- offline shell behavior;
- initial compressed application budget of 12 MB.

Explicitly defer:

- a globe, free orbit, procedural world generation, or scrolling beyond the fixed Caribbean bounds;
- enemy fleets, pirate activity, naval combat, firing arcs, damage, crew, morale, and ammunition;
- intermediate simulation ticks or invented voyage progress;
- terrain editing, town construction, fleet formation, or multi-ship selection;
- React Three Fiber or a new global-state library;
- unrestricted production asset downloads at application runtime;
- committing the untracked `public/ships/JuliMappa*` directories, `public/ships/juli.zip`, or their 1.7 GB of video/reference material.

## Hard Prerequisites

Milestones 1 and 2 must be implemented and verified before executing this plan.

Run:

```bash
rtk test -f apps/web/src/app/CommandDeckShell.tsx
rtk test -f apps/web/src/app/ResourceBar.tsx
rtk test -f apps/web/src/app/IntelligencePanel.tsx
rtk test -f apps/web/src/app/screen-state.ts
rtk test -f apps/web/src/auth/AuthProvider.tsx
rtk test -f apps/web/src/persistence/save-sync-coordinator.ts
rtk pnpm verify
```

Expected: every file exists and the full gate passes. If a Milestone 1 file is
missing, execute
`docs/superpowers/plans/2026-07-30-maritime-command-deck.md` first and stop. If
a Milestone 2 file is missing, execute
`docs/superpowers/plans/2026-07-30-player-accounts-cloud-continuation.md` first
and stop.

## Fixed Product and Technical Decisions

### Map-mode policy

Use the Three.js map only when all of these are true:

- the viewport matches `(min-width: 64rem)`;
- the primary pointer matches `(pointer: fine)`;
- `prefers-reduced-motion` is not `reduce`;
- the browser is not reporting `Save-Data: on`;
- a WebGL2 context can be created.

All other cases use `StaticMap`. This deliberately includes phones, coarse
pointer tablets, data-saving clients, reduced-motion clients, and WebGL failure.
The policy is reevaluated if media queries change.

`MapSurface.tsx` must not statically import `ThreeMap.tsx`, `three`, or any
Three.js addon. The only desktop import is:

```ts
const loadThreeMap = () => import('./three/ThreeMap');
```

The import runs only after `chooseMapMode(capabilities) === 'three'`.

### Selection contract

```ts
export type MapSelection =
  | { kind: 'port'; portId: PortId }
  | { kind: 'ship' }
  | null;
```

- Selection is URL-backed UI state.
- Selecting a town, port overlay, destination-list item, or ship emits
  `MapSelection`.
- Selection never calls `GameActions.command`.
- Selecting a remote port updates the existing quote/intelligence/departure
  surfaces.
- Selecting the ship updates the HUD to ship commands and offers a Fleet link.
- `DEPART` and `ADVANCE_TO_EVENT` remain explicit React buttons outside the
  renderer.

The URL representation is mutually exclusive:

```text
?screen=map&port=coral-reach
?screen=map&entity=ship
```

Setting `port` removes `entity`; setting `entity=ship` removes `port`.

### Simulation-derived ship placement

The renderer never invents time. For an at-sea voyage:

```ts
const progress = clamp(
  (view.nowHour - voyage.departureHour) /
    (voyage.arrivalHour - voyage.departureHour),
  0,
  1,
);
```

The ship follows the route curve at `progress`, and its heading uses the curve
tangent at that point. The current simulation normally advances directly from
departure to arrival, so a newly departed vessel correctly remains at the
route's start until future simulation work adds intermediate time updates.
Decorative bobbing and sails may animate, but forward route progress may not.

### Camera contract

Use an `OrthographicCamera` with these initial constraints:

```ts
export const MAP_CAMERA_LIMITS = {
  zoom: { min: 0.9, default: 1.35, max: 3.25 },
  polar: {
    min: Math.PI * 0.26,
    default: Math.PI * 0.31,
    max: Math.PI * 0.36,
  },
  azimuth: {
    min: -Math.PI / 36,
    default: 0,
    max: Math.PI / 36,
  },
  targetX: { min: -39, max: 39 },
  targetZ: { min: -24, max: 24 },
} as const;
```

Use `OrbitControls` with damping, rotation, pan, and zoom enabled, but clamp
zoom, polar angle, azimuth, and target after every control change. Disable
keyboard handling inside OrbitControls; the React buttons and documented
keyboard controls own accessible actions. Reset View restores the exact default
camera pose. Follow Ship changes the target to the ship position without
changing zoom or allowed angles.

### Map coordinate system

- Normalized content coordinates remain authoritative.
- Project `x` to `[-50, 50]`.
- Project `y` to `z` in `[31.25, -31.25]`, preserving the current 8:5 aspect.
- Terrain occupies `100 × 62.5` world units.
- Town anchors, HTML overlays, SVG routes, Three.js routes, selection volumes,
  and the ship route use the same pure projection functions.
- Coordinate tests use existing Tortuga `(0.13, 0.62)` and Kingston
  `(0.84, 0.68)` values; do not duplicate port coordinates in UI code.

### Production asset source and class mapping

Use Kenney Pirate Kit 2.1 as the primary 3D source:

```text
URL:
https://kenney.nl/media/pages/assets/pirate-kit/e6d4bb1525-1771333093/kenney_pirate-kit.zip

SHA-256:
667ed2caf92954ddb98f7b7cede831fe99ab75063c26b25e23d32715bee9c943

License:
Creative Commons CC0
```

The raw archive is 3 MB and contains native GLB files. Extract only approved
source files into a temporary directory; do not commit the archive or the full
pack. Produce these five class-specific optimized outputs:

| Game class | Kenney source | Required presentation |
| --- | --- | --- |
| Cutter | `ship-small.glb` | shortest hull, one-mast/small-sail silhouette |
| Schooner | `ship-medium.glb` | longer fast hull, visibly larger rig |
| Caravel | `ship-large.glb` | rounder exploration/trading silhouette |
| Brig | `ship-pirate-medium.glb` | two-mast military silhouette, recolored player flag |
| Barque | `ship-pirate-large.glb` | largest hull and tallest rig, recolored player flag |

The source models are already distinct. Normalize origin, forward axis, scale,
player flag color, and selection metadata without collapsing them into one
scaled model.

Use these modular sources for towns:

```text
structure.glb
structure-roof.glb
structure-platform.glb
structure-platform-dock.glb
tower-complete-small.glb
tower-complete-large.glb
castle-wall.glb
castle-gate.glb
palm-straight.glb
palm-bend.glb
rocks-a.glb
rocks-b.glb
barrel.glb
crate.glb
boat-row-small.glb
boat-row-large.glb
flag.glb
```

Every output and source must appear in
`docs/assets/caribbean-map-assets.json` with URL, archive hash, license,
original path, derived path, derived hash, and byte count.

### Asset and rendering budgets

- Initial application chunks excluding lazy map chunks and map assets remain
  within the existing 12 MB gzip budget.
- The complete first-load map pack is at most 20 MB gzip.
- Each ship GLB is at most 500 KB raw.
- Shared town/prop GLBs are at most 3 MB raw total.
- Terrain and static base images are at most 2 MB raw total.
- Renderer pixel ratio is `Math.min(window.devicePixelRatio, 1.5)`.
- Repeated structures, palms, docks, and props use `InstancedMesh`.
- Raycasting targets simple invisible boxes/spheres, never detailed meshes.
- Target 60 FPS. If the rolling 120-frame average exceeds 25 ms, switch to a
  30 FPS cap, disable water normals/wakes, and expose
  `data-map-quality="reduced"`.
- Pause rendering while the map is outside the viewport or the document is
  hidden.

### Readiness and fallback contract

`data-map-ready="true"` means the selected presentation has performed a real
render with its base map and interaction overlays ready. It is not timer-based.

Use these host attributes:

```text
data-map-mode="three" | "static"
data-map-ready="false" | "true"
data-map-quality="full" | "reduced" | "static"
data-map-fallback="" | "capability" | "webgl" | "context-lost" | "asset"
```

- A failed ship or town asset gets a simplified geometry marker and records an
  `asset` fallback without replacing the entire scene.
- Renderer initialization failure or unrecovered context loss switches the
  whole surface to `StaticMap`.
- Context loss calls `preventDefault()`, attempts one restore, and falls back
  if not restored within five seconds.
- Teardown stops animation, disconnects observers, removes listeners, disposes
  controls/mixers/geometries/materials/textures/render targets, calls
  `renderer.dispose()`, and removes the owned canvas.

## Repository Rules

- Prefix every repository command with `rtk`.
- Use `apply_patch` for text edits.
- Run one unit test with
  `rtk pnpm exec vitest run <exact-test-path>`.
- Run one browser test with
  `rtk pnpm exec playwright test <exact-spec-path> --project=<project>`.
- Never stage `.superpowers/`, `public/ships/JuliMappa/`,
  `public/ships/JuliMappa 2/`, or `public/ships/juli.zip`.
- Do not fetch assets during the browser build, tests, or application runtime.
- Keep browser capability detection injectable; jsdom tests must not depend on
  a real GPU.
- Do not add a timer to hide map loading state.
- Make every static and 3D map command available without hover or precise drag.
- Commit only files named by the current task.
- Completion gate:

```bash
rtk pnpm verify
rtk pnpm check:map-assets
rtk git diff --check
```

---

## Target File Structure

### Create

- `apps/web/src/map/map-types.ts` — immutable presentation, selection, and renderer contracts.
- `apps/web/src/map/map-projection.ts` — normalized/world/screen projection and route curves.
- `apps/web/src/map/map-projection.test.ts` — exact coordinate, progress, and heading tests.
- `apps/web/src/map/map-presentation.ts` — pure `GameView` to `MapPresentation` adapter.
- `apps/web/src/map/map-presentation.test.ts` — docked, voyage, discovery, and class tests.
- `apps/web/src/map/map-capabilities.ts` — injectable media, data-saving, and WebGL2 policy.
- `apps/web/src/map/map-capabilities.test.ts` — desktop/mobile/low-capability decision matrix.
- `apps/web/src/map/MapSurface.tsx` — lazy mode boundary and fallback ownership.
- `apps/web/src/map/MapSurface.test.tsx` — import isolation, readiness, and fallback.
- `apps/web/src/map/StaticMap.tsx` — static base, SVG routes, ship marker, and HTML port buttons.
- `apps/web/src/map/StaticMap.test.tsx` — accessible selection and at-sea placement.
- `apps/web/src/map/MapControls.tsx` — Reset View and Follow Ship controls.
- `apps/web/src/map/MapControls.test.tsx` — accessible command dispatch.
- `apps/web/src/map/three/ThreeMap.tsx` — React lifecycle wrapper for the imperative scene.
- `apps/web/src/map/three/create-three-map.ts` — renderer, scene, animation, selection, and teardown.
- `apps/web/src/map/three/create-three-map.test.ts` — mocked renderer lifecycle and fallbacks.
- `apps/web/src/map/three/camera-controller.ts` — orthographic camera and constrained controls.
- `apps/web/src/map/three/camera-controller.test.ts` — bounds, reset, follow, resize, and disposal.
- `apps/web/src/map/three/model-registry.ts` — five ship descriptors and modular town descriptors.
- `apps/web/src/map/three/model-registry.test.ts` — exhaustive class/asset/fallback mapping.
- `apps/web/src/map/three/load-model.ts` — GLTFLoader, Meshopt, cache, clone, and error boundary.
- `apps/web/src/map/three/load-model.test.ts` — loading, deduplication, rejection, and cancellation.
- `apps/web/src/map/three/dispose-object.ts` — shared Three.js GPU resource disposal.
- `apps/web/src/map/three/dispose-object.test.ts` — geometry/material/texture disposal coverage.
- `apps/web/src/map/three/create-terrain.ts` — textured shallow terrain and restrained water.
- `apps/web/src/map/three/create-routes.ts` — route lines, selected route, and voyage path.
- `apps/web/src/map/three/create-towns.ts` — distinct port compositions and selection volumes.
- `apps/web/src/map/three/create-ship.ts` — class model, route placement, heading, wake, and selection.
- `apps/web/src/map/three/create-ship.test.ts` — class replacement, placement, motion, selection, and fallback.
- `apps/web/src/map/three/town-layouts.ts` — six deterministic modular layouts.
- `apps/web/src/map/three/town-layouts.test.ts` — unique compositions and landmarks.
- `apps/web/src/map/three/frame-budget.ts` — rolling FPS quality policy.
- `apps/web/src/map/three/frame-budget.test.ts` — deterministic full/reduced transitions.
- `apps/web/public/art/caribbean-map.webp` — shared 3D/static terrain texture.
- `apps/web/public/models/map/ships/cutter.glb`
- `apps/web/public/models/map/ships/schooner.glb`
- `apps/web/public/models/map/ships/caravel.glb`
- `apps/web/public/models/map/ships/brig.glb`
- `apps/web/public/models/map/ships/barque.glb`
- `apps/web/public/models/map/town/town-modules.glb`
- `docs/assets/caribbean-map-assets.json` — source/license/hash/derived manifest.
- `docs/assets/caribbean-map-art-direction.md` — scale, orientation, palette, silhouette, and screenshot acceptance.
- `scripts/prepare-map-assets.mjs` — pinned download/extract/select/optimize pipeline.
- `scripts/check-map-assets.mjs` — manifest, GLB, hash, and size budget checks.
- `scripts/check-map-assets.test.mjs` — corrupt, missing, oversized, and valid fixture checks.
- `tests/e2e/map.spec.ts` — equivalent desktop/static selection and controls.
- `tests/e2e/map-fallback.spec.ts` — WebGL/context/asset fallback acceptance.
- `tests/e2e/map-network.spec.ts` — no Three.js or GLB requests on mobile.
- `tests/e2e/map-performance.spec.ts` — lazy loading, DPR, readiness, and frame budget.

### Modify

- `package.json` — map asset scripts and glTF Transform dev dependency.
- `pnpm-lock.yaml` — pinned dependency resolution.
- `apps/web/package.json` — add Three.js and remove Pixi after replacement.
- `apps/web/src/app/screen-state.ts` — mutually exclusive port/ship selection.
- `apps/web/src/app/screen-state.test.ts` — selection parsing/history tests.
- `apps/web/src/app/App.tsx` — pass `MapSelection` and map commands.
- `apps/web/src/app/App.test.tsx` — URL-restored ship/port map selection.
- `apps/web/src/app/CommandDeck.tsx` — ship-selected commands and at-sea advance.
- `apps/web/src/app/CommandDeck.test.tsx` — ship and voyage map contexts.
- `apps/web/src/app/IntelligencePanel.tsx` — ship-selected context.
- `apps/web/src/app/IntelligencePanel.test.tsx` — selected ship details.
- `apps/web/src/screens/MapScreen.tsx` — render `MapSurface` while docked and at sea.
- `apps/web/src/screens/MapScreen.test.tsx` — controlled selection and at-sea map.
- `apps/web/src/styles/index.css` — framed map surface, controls, labels, static overlays.
- `apps/web/vite.config.ts` — runtime caching for map GLBs without precaching them.
- `scripts/check-build-budget.mjs` — separate initial and lazy-map measurements.
- `scripts/check-build-budget.test.mjs` — reject an oversized initial chunk independently.
- `scripts/optimize-assets.mjs` — generate `caribbean-map.webp` from the raw source.
- `vitest.config.ts` — include deterministic script unit tests.
- `tests/e2e/performance.spec.ts` — wait for actual presentation readiness.
- `tests/e2e/pwa.spec.ts` — offline cached map revisit.
- `.gitignore` — ignore temporary downloaded/extracted map asset sources.

### Delete after replacement

- `apps/web/src/map/create-map-scene.ts`
- its Pixi-only mocks from `apps/web/src/app/App.test.tsx` and
  `apps/web/src/screens/MapScreen.test.tsx`
- `pixi.js` from `apps/web/package.json`

---

### Task 1: Pin map dependencies and define the production asset contract

**Files:**

- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Modify: `apps/web/package.json`
- Modify: `vitest.config.ts`
- Create: `docs/assets/caribbean-map-assets.json`
- Create: `docs/assets/caribbean-map-art-direction.md`
- Create: `scripts/check-map-assets.mjs`
- Create: `scripts/check-map-assets.test.mjs`
- Modify: `.gitignore`

- [ ] **Step 1: Write failing asset-contract tests**

Create `scripts/check-map-assets.test.mjs`. Export a pure
`validateMapAssetManifest(manifest, measurements)` from the checker and test:

```ts
import { describe, expect, it } from 'vitest';
import {
  MAP_ASSET_BUDGETS,
  validateMapAssetManifest,
} from './check-map-assets.mjs';

const manifest = {
  source: {
    name: 'Kenney Pirate Kit',
    version: '2.1',
    license: 'CC0-1.0',
    url: 'https://kenney.nl/assets/pirate-kit',
    archiveSha256:
      '667ed2caf92954ddb98f7b7cede831fe99ab75063c26b25e23d32715bee9c943',
  },
  assets: [
    {
      id: 'ship-cutter',
      kind: 'ship',
      sourcePath: 'Models/GLB format/ship-small.glb',
      outputPath: 'models/map/ships/cutter.glb',
      sha256: 'a'.repeat(64),
    },
  ],
};

describe('map asset contract', () => {
  it('rejects missing ship classes', () => {
    expect(() =>
      validateMapAssetManifest(manifest, new Map()),
    ).toThrow(/schooner, caravel, brig, barque/);
  });

  it('rejects an oversized ship', () => {
    const complete = makeCompleteManifest(manifest);
    const measurements = makeMeasurements(complete, 1);
    measurements.set('models/map/ships/cutter.glb', {
      rawBytes: MAP_ASSET_BUDGETS.shipRawBytes + 1,
      gzipBytes: 1,
      sha256: complete.assets[0].sha256,
    });
    expect(() =>
      validateMapAssetManifest(complete, measurements),
    ).toThrow(/cutter.*500 KB/i);
  });
});
```

Implement `makeCompleteManifest` and `makeMeasurements` in the test with all
five ship IDs and the town bundle. Do not use production files in unit tests.

- [ ] **Step 2: Run the test and confirm RED**

```bash
rtk pnpm exec vitest run scripts/check-map-assets.test.mjs
```

Expected: FAIL because `check-map-assets.mjs` does not exist.

- [ ] **Step 3: Add exact dependencies and scripts**

Pin:

```json
{
  "scripts": {
    "prepare:map-assets": "node scripts/prepare-map-assets.mjs",
    "check:map-assets": "node scripts/check-map-assets.mjs"
  },
  "devDependencies": {
    "@gltf-transform/cli": "4.4.2",
    "@gltf-transform/core": "4.4.2",
    "@gltf-transform/functions": "4.4.2",
    "meshoptimizer": "1.2.0"
  }
}
```

Add to `apps/web/package.json`:

```json
{
  "dependencies": {
    "three": "0.185.1"
  }
}
```

Keep `pixi.js` until Task 14 proves the replacement is complete.

Extend the Vitest include list so the new script tests actually run:

```ts
include: [
  'apps/**/*.test.{ts,tsx}',
  'packages/**/*.test.ts',
  'scripts/**/*.test.mjs',
],
```

- [ ] **Step 4: Create the manifest and art-direction acceptance**

The JSON manifest must enumerate the five exact class mappings and the shared
town bundle. Initially use `sha256: null` and `rawBytes: null` for derived
files; Task 5 replaces every null after generating accepted assets.

The art-direction document must contain:

- top/front/side silhouette requirements for all five classes;
- +Z as model forward, Y-up, waterline at Y=0, origin centered at hull;
- common player palette: navy hull accents, warm cream sails, brass trim;
- maximum town height relative to ship mast;
- distinct port landmark matrix:
  Tortuga tower, Nassau fort gate, Port Royal long dock, Havana warehouse row,
  Kingston twin palms/watchtower, Belize anchored-boat inlet;
- three required screenshots: default desktop, 3.25× zoom, and 360×800 static;
- a checkbox rejecting any class set that looks like one model merely scaled
  five times.

Add these ignore rules:

```gitignore
.cache/map-assets/
public/raw/models/
```

- [ ] **Step 5: Implement the checker**

`check-map-assets.mjs` must:

1. validate JSON shape;
2. require all five `SHIP_CLASSES` IDs;
3. require no null output metadata;
4. verify each committed output exists;
5. calculate SHA-256, raw bytes, and gzip bytes;
6. compare calculated values with the manifest;
7. enforce per-category and 20 MB total gzip budgets;
8. reject unmanifested `.glb` files under `apps/web/public/models/map`;
9. print one stable JSON summary and exit nonzero on failure.

- [ ] **Step 6: Run focused tests**

```bash
rtk pnpm exec vitest run scripts/check-map-assets.test.mjs
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
rtk git add package.json pnpm-lock.yaml apps/web/package.json vitest.config.ts .gitignore docs/assets/caribbean-map-assets.json docs/assets/caribbean-map-art-direction.md scripts/check-map-assets.mjs scripts/check-map-assets.test.mjs
rtk git commit -m "build: define caribbean map asset contract"
```

---

### Task 2: Add pure projection and immutable map presentation

**Files:**

- Create: `apps/web/src/map/map-types.ts`
- Create: `apps/web/src/map/map-projection.ts`
- Create: `apps/web/src/map/map-projection.test.ts`
- Create: `apps/web/src/map/map-presentation.ts`
- Create: `apps/web/src/map/map-presentation.test.ts`

- [ ] **Step 1: Write failing projection tests**

Create `map-projection.test.ts`:

```ts
import { PORTS_BY_ID } from '@archipelago/content';
import { describe, expect, it } from 'vitest';
import {
  getVoyageProgress,
  projectMapCoordinate,
  sampleRoute,
} from './map-projection';

describe('map projection', () => {
  it('projects normalized content coordinates into the fixed 8:5 world', () => {
    expect(projectMapCoordinate({ x: 0, y: 0 })).toEqual({
      x: -50,
      y: 0,
      z: 31.25,
    });
    expect(projectMapCoordinate({ x: 1, y: 1 })).toEqual({
      x: 50,
      y: 0,
      z: -31.25,
    });
    expect(projectMapCoordinate(PORTS_BY_ID.azurehaven)).toEqual({
      x: -37,
      y: 0,
      z: -7.5,
    });
  });

  it('clamps simulation-derived voyage progress', () => {
    expect(getVoyageProgress(9, 10, 20)).toBe(0);
    expect(getVoyageProgress(15, 10, 20)).toBe(0.5);
    expect(getVoyageProgress(21, 10, 20)).toBe(1);
  });

  it('returns a normalized heading tangent', () => {
    const route = sampleRoute('azurehaven-coral-reach', 0.5);
    expect(Math.hypot(route.tangent.x, route.tangent.z)).toBeCloseTo(1);
  });
});
```

- [ ] **Step 2: Write failing presentation tests**

Cover:

- six ports and eight routes come from content, not duplicated literals;
- discovered settlements are `discovered`, others are `silhouette`;
- docked ship uses the current port offshore offset;
- at-sea ship uses exact simulation progress;
- `view.player.ship.classId` passes through unchanged for all five classes;
- returned objects and arrays are readonly/frozen in development tests.

The central types are:

```ts
export interface MapPresentation {
  readonly ports: readonly MapPortPresentation[];
  readonly routes: readonly MapRoutePresentation[];
  readonly ship: Readonly<{
    classId: ShipClassId;
    position: MapWorldPoint;
    headingRadians: number;
    state: 'docked' | 'voyage';
  }>;
  readonly activeVoyageRouteId: string | null;
}

export interface MapRendererHandle {
  resetView(): void;
  followShip(): void;
  destroy(): void;
}
```

- [ ] **Step 3: Run tests and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/map/map-projection.test.ts apps/web/src/map/map-presentation.test.ts
```

Expected: FAIL because the modules do not exist.

- [ ] **Step 4: Implement pure functions**

Use a quadratic offshore offset derived from the route direction nearest the
docked port. Use one deterministic shallow route bend based on route ID, then
sample both static SVG and Three.js route positions from the same curve
function. Do not import Three.js into either module.

The public adapter is:

```ts
export function buildMapPresentation(view: GameView): MapPresentation;
```

Use `Object.freeze` on the returned top-level object and arrays.

- [ ] **Step 5: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/map/map-projection.test.ts apps/web/src/map/map-presentation.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/map/map-types.ts apps/web/src/map/map-projection.ts apps/web/src/map/map-projection.test.ts apps/web/src/map/map-presentation.ts apps/web/src/map/map-presentation.test.ts
rtk git commit -m "feat: add immutable caribbean map presentation"
```

---

### Task 3: Enforce the mobile/static import boundary

**Files:**

- Create: `apps/web/src/map/map-capabilities.ts`
- Create: `apps/web/src/map/map-capabilities.test.ts`
- Create: `apps/web/src/map/StaticMap.tsx`
- Create: `apps/web/src/map/StaticMap.test.tsx`
- Create: `apps/web/src/map/MapSurface.tsx`
- Create: `apps/web/src/map/MapSurface.test.tsx`
- Create: `apps/web/src/map/three/ThreeMap.tsx`

- [ ] **Step 1: Write the capability matrix**

Create `map-capabilities.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { chooseMapMode, type MapCapabilities } from './map-capabilities';

const desktop: MapCapabilities = {
  largeScreen: true,
  finePointer: true,
  reducedMotion: false,
  saveData: false,
  webgl2: true,
};

describe('map capability policy', () => {
  it('uses Three.js only for a capable desktop', () => {
    expect(chooseMapMode(desktop)).toBe('three');
  });

  it.each([
    ['small screen', { largeScreen: false }],
    ['coarse pointer', { finePointer: false }],
    ['reduced motion', { reducedMotion: true }],
    ['save data', { saveData: true }],
    ['no WebGL2', { webgl2: false }],
  ])('uses static mode for %s', (_name, change) => {
    expect(chooseMapMode({ ...desktop, ...change })).toBe('static');
  });
});
```

- [ ] **Step 2: Write the minimum static-renderer contract**

Create `StaticMap.test.tsx` and prove it renders the shared base image,
calls `onReady` only after the image `load` event, renders discovered port
buttons, and emits the typed port selection when one is clicked. This supplies
the real static renderer used by the lazy-boundary tests; do not create a
temporary stub.

- [ ] **Step 3: Write the lazy-import boundary test**

In `MapSurface.test.tsx`, inject `loadThreeMap` as a prop available only to
tests and assert:

```tsx
const loadThreeMap = vi.fn();
render(
  <MapSurface
    presentation={presentation}
    selection={null}
    onSelect={vi.fn()}
    capabilities={{ ...desktop, largeScreen: false }}
    loadThreeMap={loadThreeMap}
  />,
);
expect(loadThreeMap).not.toHaveBeenCalled();
expect(screen.getByTestId('static-map')).toBeVisible();
```

Also cover:

- capable desktop calls the loader exactly once;
- media-query change from desktop to static unmounts/destroys ThreeMap;
- rejected import renders StaticMap with `data-map-fallback="webgl"`;
- readiness stays false until the active renderer calls `onReady`;
- a stale async import resolving after mode change never mounts.

- [ ] **Step 4: Run tests and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/map/map-capabilities.test.ts apps/web/src/map/StaticMap.test.tsx apps/web/src/map/MapSurface.test.tsx
```

Expected: FAIL.

- [ ] **Step 5: Implement the minimum `StaticMap`, capability subscription, and `MapSurface`**

`readMapCapabilities()` may create a temporary WebGL2 canvas only on desktop
after media/data-saving checks pass. Subscribe to all three media queries and
return cleanup functions.

The minimum static renderer uses `/art/caribbean-map.webp`, falls back to
`/art/caribbean.gif`, and places discovered port buttons with the pure
projection from Task 2. Task 4 adds routes, voyage state, ship state, legend,
and final styling.

Create a safe pre-scene `ThreeMap.tsx` boundary with the final prop types. Until
Task 10 supplies `createThreeMap`, its effect immediately calls
`onFatalFallback('webgl')`, causing the real static renderer to take over. This
keeps every intermediate commit buildable without shipping a fake 3D scene.

Use `React.lazy` only inside the chosen desktop branch, or use an explicit
async component state. Never write:

```ts
import { ThreeMap } from './three/ThreeMap';
import * as THREE from 'three';
```

in `MapSurface.tsx`.

- [ ] **Step 6: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/map/map-capabilities.test.ts apps/web/src/map/StaticMap.test.tsx apps/web/src/map/MapSurface.test.tsx
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
rtk git add apps/web/src/map/map-capabilities.ts apps/web/src/map/map-capabilities.test.ts apps/web/src/map/StaticMap.tsx apps/web/src/map/StaticMap.test.tsx apps/web/src/map/MapSurface.tsx apps/web/src/map/MapSurface.test.tsx apps/web/src/map/three/ThreeMap.tsx
rtk git commit -m "feat: add static-first map capability boundary"
```

---

### Task 4: Build the equivalent static map and keep at-sea map access

**Files:**

- Modify: `apps/web/src/map/StaticMap.tsx`
- Modify: `apps/web/src/map/StaticMap.test.tsx`
- Modify: `apps/web/src/screens/MapScreen.tsx`
- Modify: `apps/web/src/screens/MapScreen.test.tsx`
- Modify: `apps/web/src/styles/index.css`

- [ ] **Step 1: Write failing static-map tests**

Cover:

```tsx
it('selects a discovered port through a transparent overlay button', async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  render(
    <StaticMap
      presentation={presentation}
      selection={null}
      onSelect={onSelect}
      onReady={vi.fn()}
    />,
  );
  await user.click(screen.getByRole('button', { name: 'Select Port Royal' }));
  expect(onSelect).toHaveBeenCalledWith({
    kind: 'port',
    portId: 'coral-reach',
  });
});
```

Also prove:

- undiscovered ports have no selectable button;
- SVG route paths use the shared projection;
- selected and active-voyage routes expose visible and non-color state;
- the ship button emits `{ kind: 'ship' }`;
- the ship marker changes class name for all five ship classes;
- `onReady` runs after the static base image's `load` event, not on a timer;
- image failure uses `/art/caribbean.gif`, then reports ready after fallback
  loads.

- [ ] **Step 2: Write the at-sea screen regression**

Update `MapScreen.test.tsx` so an at-sea view still renders the map surface,
voyage status, and `Advance to arrival`. Assert that it does not request a
voyage quote.

- [ ] **Step 3: Run tests and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/map/StaticMap.test.tsx apps/web/src/screens/MapScreen.test.tsx
```

Expected: FAIL.

- [ ] **Step 4: Implement the static presentation**

Render:

```tsx
<div className="static-map" data-testid="static-map">
  <img
    src="/art/caribbean-map.webp"
    alt=""
    aria-hidden="true"
    draggable={false}
  />
  <svg aria-hidden="true" viewBox="0 0 1000 625">
    {/* projected route paths and selected/voyage state */}
  </svg>
  <div className="static-map-overlays">
    {/* discovered port buttons and active ship button */}
  </div>
</div>
```

Overlay buttons are at least 48 CSS pixels, use percent positions from source
coordinates, and have visible focus rings. Port labels remain visible text.
Add a legend explaining Current port, Destination, Unknown port, and Ship.

Refactor `MapScreen` to always build and render `MapSurface`. Keep the existing
destination list, quote, `Depart`, voyage text, and `Advance to arrival` in
React. Do not put either simulation command in a renderer.

- [ ] **Step 5: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/map/StaticMap.test.tsx apps/web/src/screens/MapScreen.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/map/StaticMap.tsx apps/web/src/map/StaticMap.test.tsx apps/web/src/screens/MapScreen.tsx apps/web/src/screens/MapScreen.test.tsx apps/web/src/styles/index.css
rtk git commit -m "feat: add equivalent static caribbean map"
```

---

### Task 5: Produce and validate the ship and town GLBs

**Files:**

- Create: `scripts/prepare-map-assets.mjs`
- Modify: `scripts/optimize-assets.mjs`
- Modify: `docs/assets/caribbean-map-assets.json`
- Create: `apps/web/public/art/caribbean-map.webp`
- Create: `apps/web/public/models/map/ships/cutter.glb`
- Create: `apps/web/public/models/map/ships/schooner.glb`
- Create: `apps/web/public/models/map/ships/caravel.glb`
- Create: `apps/web/public/models/map/ships/brig.glb`
- Create: `apps/web/public/models/map/ships/barque.glb`
- Create: `apps/web/public/models/map/town/town-modules.glb`

- [ ] **Step 1: Implement a deterministic source fetch**

The script must:

1. download only the pinned URL to `.cache/map-assets/`;
2. verify the pinned archive SHA-256 before extraction;
3. extract only the five ship files, listed town modules, `colormap.png`, and
   `License.txt`;
4. reject path traversal and an unexpected archive hash;
5. never read `public/ships/JuliMappa*` or `public/ships/juli.zip`;
6. write only the exact production outputs named above.

Use `execFile`, not a shell command string. Temporary/extracted paths must stay
under `.cache/map-assets/kenney-pirate-kit-2.1/`.

- [ ] **Step 2: Normalize and optimize the five ships**

For each source:

```bash
rtk pnpm exec gltf-transform optimize .cache/map-assets/kenney-pirate-kit-2.1/ship-small.glb apps/web/public/models/map/ships/cutter.glb --compress meshopt --texture-compress webp
```

The script supplies the corresponding exact source/output path for each class,
then verifies with:

```bash
rtk pnpm exec gltf-transform validate apps/web/public/models/map/ships/cutter.glb
rtk pnpm exec gltf-transform inspect apps/web/public/models/map/ships/cutter.glb
```

Repeat validation/inspection programmatically for all outputs. Meshopt
compression is the last lossy geometry stage.

Use glTF Transform APIs or a deterministic metadata transform to add:

```json
{
  "archipelago": {
    "forwardAxis": "+Z",
    "waterlineY": 0,
    "classId": "cutter"
  }
}
```

Normalize transforms so the five ships share a consistent physical scale while
retaining their distinct silhouettes.

- [ ] **Step 3: Build the modular town bundle**

Merge only the approved town modules into `town-modules.glb`. Preserve one
named scene/node per module so runtime code can clone or instance:

```text
structure
structure-roof
structure-platform
structure-platform-dock
tower-complete-small
tower-complete-large
castle-wall
castle-gate
palm-straight
palm-bend
rocks-a
rocks-b
barrel
crate
boat-row-small
boat-row-large
flag
```

Run `dedup`, `prune`, `meshopt --level medium`, then validate. Do not flatten
away the module names.

- [ ] **Step 4: Generate the shared map image**

Add:

```js
add('caribbean.png', 'art/caribbean-map.webp', 1600, [
  '-strip',
  '-quality',
  '82',
]);
```

Do not remove the existing GIF output. Both static and 3D terrain use the WebP;
the GIF remains the image-load fallback.

- [ ] **Step 5: Fill and check the manifest**

Write calculated output hashes and byte sizes into the manifest, then run:

```bash
rtk pnpm check:map-assets
```

Expected: PASS, all five classes present, no null metadata, and the full map
pack below 20 MB gzip.

- [ ] **Step 6: Verify normalized model metadata**

Have `prepare-map-assets.mjs` print a stable JSON inspection table containing
class ID, node/mesh/material counts, bounding-box dimensions, origin,
waterline, and forward axis. Reject:

- duplicate ship output hashes;
- a bounding box outside the documented class band;
- an origin more than 0.02 units from the hull centerline;
- a waterline more than 0.02 units from Y=0;
- a missing player-palette material tag;
- missing town module node names.

Run the pipeline twice and compare output hashes to prove reproducibility. The
rendered visual acceptance happens against the completed scene in Task 13.

- [ ] **Step 7: Commit**

```bash
rtk git add scripts/prepare-map-assets.mjs scripts/optimize-assets.mjs docs/assets/caribbean-map-assets.json docs/assets/caribbean-map-art-direction.md apps/web/public/art/caribbean-map.webp apps/web/public/models/map/ships/cutter.glb apps/web/public/models/map/ships/schooner.glb apps/web/public/models/map/ships/caravel.glb apps/web/public/models/map/ships/brig.glb apps/web/public/models/map/ships/barque.glb apps/web/public/models/map/town/town-modules.glb
rtk git commit -m "assets: add optimized caribbean ships and towns"
```

---

### Task 6: Add model loading, exhaustive registries, and disposal

**Files:**

- Create: `apps/web/src/map/three/model-registry.ts`
- Create: `apps/web/src/map/three/model-registry.test.ts`
- Create: `apps/web/src/map/three/load-model.ts`
- Create: `apps/web/src/map/three/load-model.test.ts`
- Create: `apps/web/src/map/three/dispose-object.ts`
- Create: `apps/web/src/map/three/dispose-object.test.ts`

- [ ] **Step 1: Write failing registry tests**

Assert the exact exhaustive record:

```ts
expect(Object.keys(SHIP_MODEL_BY_CLASS).sort()).toEqual([
  'barque',
  'brig',
  'caravel',
  'cutter',
  'schooner',
]);
expect(SHIP_MODEL_BY_CLASS.cutter.url).toBe(
  '/models/map/ships/cutter.glb',
);
```

Use:

```ts
export const SHIP_MODEL_BY_CLASS = {
  cutter: { url: '/models/map/ships/cutter.glb', scale: 0.82 },
  schooner: { url: '/models/map/ships/schooner.glb', scale: 0.92 },
  caravel: { url: '/models/map/ships/caravel.glb', scale: 1 },
  brig: { url: '/models/map/ships/brig.glb', scale: 1.08 },
  barque: { url: '/models/map/ships/barque.glb', scale: 1.16 },
} as const satisfies Record<ShipClassId, ShipModelDescriptor>;
```

- [ ] **Step 2: Write loader and disposal tests**

Inject loader functions so Vitest does not need WebGL. Prove:

- `GLTFLoader` receives `MeshoptDecoder`;
- concurrent requests for the same URL share one promise;
- consumers receive safe cloned scene roots;
- one failed URL is evicted and can retry;
- an aborted owner ignores late completion;
- traversal disposes each unique geometry, material, and texture once;
- animation mixers stop and uncache their roots.

- [ ] **Step 3: Run tests and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/map/three/model-registry.test.ts apps/web/src/map/three/load-model.test.ts apps/web/src/map/three/dispose-object.test.ts
```

Expected: FAIL.

- [ ] **Step 4: Implement the loader**

Use:

```ts
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
```

Use `SkeletonUtils.clone` for model roots. Keep a module-level promise cache for
successful parsed source assets, not live scene instances. Asset failure emits
the failed descriptor so the scene can create a simple class-sized hull or
town marker.

- [ ] **Step 5: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/map/three/model-registry.test.ts apps/web/src/map/three/load-model.test.ts apps/web/src/map/three/dispose-object.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/map/three/model-registry.ts apps/web/src/map/three/model-registry.test.ts apps/web/src/map/three/load-model.ts apps/web/src/map/three/load-model.test.ts apps/web/src/map/three/dispose-object.ts apps/web/src/map/three/dispose-object.test.ts
rtk git commit -m "feat: add map model loading and disposal"
```

---

### Task 7: Build distinct modular towns, terrain, water, and routes

**Files:**

- Create: `apps/web/src/map/three/town-layouts.ts`
- Create: `apps/web/src/map/three/town-layouts.test.ts`
- Create: `apps/web/src/map/three/create-terrain.ts`
- Create: `apps/web/src/map/three/create-routes.ts`
- Create: `apps/web/src/map/three/create-towns.ts`

- [ ] **Step 1: Write failing town-layout tests**

For every port:

```ts
for (const port of PORTS) {
  const layout = TOWN_LAYOUTS[port.id];
  expect(layout.landmark).toBeTruthy();
  expect(layout.modules.some((item) => item.id === layout.landmark)).toBe(true);
  expect(layout.factionColor).toMatch(/^#[0-9a-f]{6}$/i);
}
expect(new Set(PORTS.map((port) => layoutSignature(port.id))).size).toBe(6);
```

Also require at least one dock, three structures, one vegetation group, one
harbor prop, and one landmark in each discovered layout.

- [ ] **Step 2: Run and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/map/three/town-layouts.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement deterministic layouts**

Store transforms as plain readonly data. Use content `PortId` keys and no
`Math.random()`. Keep module placement inside a 4-world-unit radius of each
projected port. Add a simplified settlement silhouette arrangement for
undiscovered ports.

- [ ] **Step 4: Build terrain and restrained water**

`createTerrain` must:

- create one `PlaneGeometry(100, 62.5, 64, 40)`;
- sample a deterministic shallow center/shore elevation function, with total
  relief below 1.8 world units;
- load `/art/caribbean-map.webp` as an sRGB texture;
- add a low-poly water plane below terrain;
- use a lightweight vertex/time motion or texture offset, no post-processing;
- expose `setMotionEnabled(boolean)` and `dispose()`.

- [ ] **Step 5: Build shared routes**

Use one line geometry per route derived from `sampleRoute`. Give normal,
selected, and active-voyage states distinct width/dash/marker shape as well as
color. Expose:

```ts
update(
  presentation: MapPresentation,
  selection: MapSelection,
): void;
```

- [ ] **Step 6: Build towns with instancing and simple selection volumes**

Load the shared town bundle once. Group identical modules across all ports into
`InstancedMesh`. Add one invisible `BoxGeometry` selection volume per port with
`userData = { selection: { kind: 'port', portId } }`.

Discovered towns show full composition, labels, faction flags, and landmarks.
Undiscovered towns show a muted silhouette and no selectable volume.

If the town bundle fails, create six visually distinct low-poly fallback
clusters from boxes/cylinders/cones and keep discovered ports selectable.

- [ ] **Step 7: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/map/three/town-layouts.test.ts apps/web/src/map/map-presentation.test.ts
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
rtk git add apps/web/src/map/three/town-layouts.ts apps/web/src/map/three/town-layouts.test.ts apps/web/src/map/three/create-terrain.ts apps/web/src/map/three/create-routes.ts apps/web/src/map/three/create-towns.ts
rtk git commit -m "feat: build modular caribbean harbors"
```

---

### Task 8: Add constrained camera controls and accessible map commands

**Files:**

- Create: `apps/web/src/map/three/camera-controller.ts`
- Create: `apps/web/src/map/three/camera-controller.test.ts`
- Create: `apps/web/src/map/MapControls.tsx`
- Create: `apps/web/src/map/MapControls.test.tsx`

- [ ] **Step 1: Write failing camera tests**

Inject an OrbitControls-compatible adapter. Prove:

- zoom clamps to 0.9–3.25 and calls `camera.updateProjectionMatrix()`;
- target x/z clamps to the regional limits;
- polar and azimuth angles clamp to the fixed ranges;
- resize updates left/right/top/bottom using the host aspect;
- reset restores the exact default pose;
- follow keeps zoom and angle but clamps target to ship position;
- disposal removes the change listener and disposes controls.

- [ ] **Step 2: Write map-control component tests**

```tsx
render(
  <MapControls
    mode="three"
    canFollowShip
    onResetView={onResetView}
    onFollowShip={onFollowShip}
  />,
);
await user.click(screen.getByRole('button', { name: 'Reset map view' }));
await user.click(screen.getByRole('button', { name: 'Follow ship' }));
expect(onResetView).toHaveBeenCalledOnce();
expect(onFollowShip).toHaveBeenCalledOnce();
```

Static mode renders `Reset map view` only if it resets any CSS zoom state;
otherwise it renders neither misleading camera control.

- [ ] **Step 3: Run tests and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/map/three/camera-controller.test.ts apps/web/src/map/MapControls.test.tsx
```

Expected: FAIL.

- [ ] **Step 4: Implement camera ownership**

Use:

```ts
import { OrthographicCamera } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
```

Set `controls.enableDamping = true`, `screenSpacePanning = true`, and clamp
after every change. Wheel zoom, two-finger/pointer pan, and drag adjustment are
enhancements; buttons and destination list remain the precise accessible
paths.

- [ ] **Step 5: Add keyboard behavior**

When focus is inside the map region:

- `0` resets the view;
- `F` follows the ship unless typing in an input;
- `+`/`-` zoom one bounded step;
- arrow keys pan one bounded step.

Advertise these keys in visible help text and the existing shortcuts modal.
Do not capture screen-reader navigation keys globally.

- [ ] **Step 6: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/map/three/camera-controller.test.ts apps/web/src/map/MapControls.test.tsx
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
rtk git add apps/web/src/map/three/camera-controller.ts apps/web/src/map/three/camera-controller.test.ts apps/web/src/map/MapControls.tsx apps/web/src/map/MapControls.test.tsx
rtk git commit -m "feat: add constrained caribbean map camera"
```

---

### Task 9: Render the active class-correct ship

**Files:**

- Create: `apps/web/src/map/three/create-ship.ts`
- Create: `apps/web/src/map/three/create-ship.test.ts`

- [ ] **Step 1: Write failing ship-scene tests**

With a fake model registry/loader, prove:

- Cutter loads `cutter.glb`;
- changing `presentation.ship.classId` from Cutter to Barque removes/disposes the
  Cutter instance and loads `barque.glb`;
- docked placement matches the pure offshore position;
- at-sea placement matches route progress and heading;
- no real-time animation changes route progress;
- clicking the simple ship selection volume emits `{ kind: 'ship' }`;
- a rejected model load creates a class-sized fallback hull and keeps selection;
- reduced quality disables wake and bobbing.

- [ ] **Step 2: Run and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/map/three/create-ship.test.ts
```

Expected: FAIL on ship behavior.

- [ ] **Step 3: Implement ship presentation**

`createShip` owns:

- current cloned GLB root;
- invisible sphere selection volume;
- optional animation mixer;
- subtle sinusoidal roll/heave below 1.5 degrees/0.08 world units;
- a short transparent wake aligned behind the route tangent;
- class/model replacement;
- cancellation and disposal.

Use model metadata/orientation from Task 5. Apply heading to a parent pivot so
bobbing does not corrupt route orientation.

- [ ] **Step 4: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/map/three/create-ship.test.ts apps/web/src/map/map-presentation.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
rtk git add apps/web/src/map/three/create-ship.ts apps/web/src/map/three/create-ship.test.ts
rtk git commit -m "feat: show the active ship class on the map"
```

---

### Task 10: Assemble ThreeMap with raycasting, adaptive rendering, and fallback

**Files:**

- Create: `apps/web/src/map/three/frame-budget.ts`
- Create: `apps/web/src/map/three/frame-budget.test.ts`
- Create: `apps/web/src/map/three/create-three-map.ts`
- Create: `apps/web/src/map/three/create-three-map.test.ts`
- Modify: `apps/web/src/map/three/ThreeMap.tsx`
- Modify: `apps/web/src/map/MapSurface.tsx`
- Modify: `apps/web/src/map/MapSurface.test.tsx`

- [ ] **Step 1: Write the deterministic frame-budget test**

```ts
const budget = createFrameBudget();
for (let frame = 0; frame < 120; frame += 1) budget.record(30);
expect(budget.quality).toBe('reduced');
expect(budget.minimumFrameIntervalMs).toBeCloseTo(1000 / 30);
```

Also prove short spikes do not switch quality and reduced quality does not
oscillate back during the same scene lifetime.

- [ ] **Step 2: Write renderer lifecycle tests**

Inject renderer, observer, RAF, clock, and model factories. Prove:

- pixel ratio caps at 1.5;
- `ResizeObserver` resizes renderer and camera;
- first `onReady` occurs only after base texture, overlays, and first render;
- pointer coordinates are normalized and raycast only selection volumes;
- nearest hit emits its typed `MapSelection`;
- hidden document/intersection stops scheduling frames;
- slow frames select reduced quality and 30 FPS;
- context loss calls `preventDefault`;
- a restored context renders again;
- five-second failed restore calls `onFatalFallback('context-lost')`;
- `destroy()` is idempotent and cleans every owner.

- [ ] **Step 3: Run and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/map/three/frame-budget.test.ts apps/web/src/map/three/create-three-map.test.ts apps/web/src/map/MapSurface.test.tsx
```

Expected: FAIL.

- [ ] **Step 4: Assemble the scene**

`createThreeMap` creates:

- `WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })`;
- capped pixel ratio and sRGB output;
- orthographic camera/controller;
- hemisphere and directional lighting;
- terrain/water, routes, towns, and ship owners;
- `Raycaster` against selection volumes only;
- `ResizeObserver`, `IntersectionObserver`, visibility listener, context
  listeners, and adaptive RAF loop.

Do not add bloom, shadows on every object, physics, or a post-processing chain
in this milestone.

- [ ] **Step 5: Implement `ThreeMap` lifecycle**

The React wrapper owns one scene per host:

```ts
useEffect(() => {
  const host = hostRef.current;
  if (!host) return;
  const scene = createThreeMap(host, props);
  return () => scene.destroy();
}, []);
```

Send later immutable presentation/selection changes through handle methods
rather than recreating WebGLRenderer on each `GameView` revision.

- [ ] **Step 6: Wire fallback into `MapSurface`**

An individual asset error keeps `ThreeMap` active and sets
`data-map-fallback="asset"`. A fatal renderer/context error destroys it,
switches to `StaticMap`, sets the fatal fallback reason, and waits for the
static image's real ready callback.

- [ ] **Step 7: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/map/three/frame-budget.test.ts apps/web/src/map/three/create-three-map.test.ts apps/web/src/map/MapSurface.test.tsx
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
rtk git add apps/web/src/map/three/frame-budget.ts apps/web/src/map/three/frame-budget.test.ts apps/web/src/map/three/create-three-map.ts apps/web/src/map/three/create-three-map.test.ts apps/web/src/map/three/ThreeMap.tsx apps/web/src/map/MapSurface.tsx apps/web/src/map/MapSurface.test.tsx
rtk git commit -m "feat: assemble resilient threejs caribbean map"
```

---

### Task 11: Integrate port and ship selection with the command deck

**Files:**

- Modify: `apps/web/src/app/screen-state.ts`
- Modify: `apps/web/src/app/screen-state.test.ts`
- Modify: `apps/web/src/app/App.tsx`
- Modify: `apps/web/src/app/App.test.tsx`
- Modify: `apps/web/src/app/CommandDeck.tsx`
- Modify: `apps/web/src/app/CommandDeck.test.tsx`
- Modify: `apps/web/src/app/IntelligencePanel.tsx`
- Modify: `apps/web/src/app/IntelligencePanel.test.tsx`
- Modify: `apps/web/src/screens/MapScreen.tsx`
- Modify: `apps/web/src/screens/MapScreen.test.tsx`

- [ ] **Step 1: Write failing URL-selection tests**

Add:

```ts
expect(parseScreenState('?screen=map&entity=ship')).toEqual({
  screen: 'map',
  selection: { kind: 'ship' },
});

expect(
  buildScreenHref('map', { kind: 'port', portId: 'bellwater' }),
).toBe('/?screen=map&port=bellwater');

expect(buildScreenHref('map', { kind: 'ship' })).toBe(
  '/?screen=map&entity=ship',
);
```

Prove `port` wins if a malformed URL has both keys, navigation normalizes the
URL, and Back restores prior port/ship selection.

- [ ] **Step 2: Write failing command/intelligence tests**

Ship selection must show:

- ship name and class;
- cargo usage/capacity;
- speed, upkeep, and cannon count;
- `Open Fleet` command;
- `Open Shipyard` only while docked.

At sea, the command deck must show voyage destination/arrival and
`Advance to arrival` regardless of whether the ship or route is selected.

- [ ] **Step 3: Run and confirm RED**

```bash
rtk pnpm exec vitest run apps/web/src/app/screen-state.test.ts apps/web/src/app/CommandDeck.test.tsx apps/web/src/app/IntelligencePanel.test.tsx apps/web/src/screens/MapScreen.test.tsx apps/web/src/app/App.test.tsx
```

Expected: FAIL.

- [ ] **Step 4: Implement typed selection flow**

Replace `selectedPortId` storage with `selection`, but preserve a derived
compatibility value:

```ts
const selectedPortId =
  screenState.selection?.kind === 'port'
    ? screenState.selection.portId
    : null;
```

Continue passing that value into the existing voyage quote and intelligence
selectors. Pass the full selection to `MapScreen`, `CommandDeck`, and
`IntelligencePanel`.

- [ ] **Step 5: Run focused tests**

```bash
rtk pnpm exec vitest run apps/web/src/app/screen-state.test.ts apps/web/src/app/CommandDeck.test.tsx apps/web/src/app/IntelligencePanel.test.tsx apps/web/src/screens/MapScreen.test.tsx apps/web/src/app/App.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/app/screen-state.ts apps/web/src/app/screen-state.test.ts apps/web/src/app/App.tsx apps/web/src/app/App.test.tsx apps/web/src/app/CommandDeck.tsx apps/web/src/app/CommandDeck.test.tsx apps/web/src/app/IntelligencePanel.tsx apps/web/src/app/IntelligencePanel.test.tsx apps/web/src/screens/MapScreen.tsx apps/web/src/screens/MapScreen.test.tsx
rtk git commit -m "feat: connect map selection to the command deck"
```

---

### Task 12: Add caching and separate initial/map bundle budgets

**Files:**

- Modify: `apps/web/vite.config.ts`
- Modify: `scripts/check-build-budget.mjs`
- Create: `scripts/check-build-budget.test.mjs`
- Modify: `tests/e2e/pwa.spec.ts`

- [ ] **Step 1: Write failing budget tests**

Extract a pure `measureBuildBudget(files)` and prove:

- an initial entry chunk over 12 MB gzip fails even if map assets are small;
- lazy `ThreeMap` chunks and `/models/map/**` do not count toward the initial
  12 MB;
- the same lazy map set fails above 20 MB gzip;
- the report labels `initialGzipBytes` and `mapPackGzipBytes`.

- [ ] **Step 2: Run and confirm RED**

```bash
rtk pnpm exec vitest run scripts/check-build-budget.test.mjs
```

Expected: FAIL.

- [ ] **Step 3: Add runtime caching without precache**

Keep `.glb` out of `globPatterns`. Add a Workbox runtime route:

```ts
runtimeCaching: [
  {
    urlPattern: /\/models\/map\/.*\.glb$/,
    handler: 'CacheFirst',
    options: {
      cacheName: 'caribbean-map-models-v1',
      expiration: {
        maxEntries: 16,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      },
      cacheableResponse: { statuses: [0, 200] },
    },
  },
],
```

Keep the static map image in the normal image precache so mobile/offline shell
always has a map. Successful desktop model requests populate runtime cache only
after the player enters the map.

- [ ] **Step 4: Add offline revisit acceptance**

In the desktop PWA test:

1. enter the map online and wait for real ready;
2. wait for model requests to finish;
3. reload once so the service worker controls the page;
4. switch offline;
5. revisit map and expect either cached ThreeMap ready or explicit StaticMap
   fallback ready.

The existing mobile offline test must still pass without ever fetching GLB.

- [ ] **Step 5: Run focused checks**

```bash
rtk pnpm exec vitest run scripts/check-build-budget.test.mjs
rtk pnpm build
rtk pnpm check:bundle
rtk pnpm exec playwright test tests/e2e/pwa.spec.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/vite.config.ts scripts/check-build-budget.mjs scripts/check-build-budget.test.mjs tests/e2e/pwa.spec.ts
rtk git commit -m "perf: lazy-cache the caribbean map pack"
```

---

### Task 13: Prove desktop/static parity, no mobile 3D traffic, and visual quality

**Files:**

- Create: `tests/e2e/map.spec.ts`
- Create: `tests/e2e/map-fallback.spec.ts`
- Create: `tests/e2e/map-network.spec.ts`
- Create: `tests/e2e/map-performance.spec.ts`
- Modify: `tests/e2e/performance.spec.ts`
- Modify: `apps/web/src/styles/index.css`

- [ ] **Step 1: Add equivalent interaction journeys**

Run the same helper in desktop and mobile projects:

1. open Map and wait for `data-map-ready="true"`;
2. select Port Royal using the overlay or destination list;
3. verify URL `port=coral-reach`;
4. verify intelligence quote;
5. click Depart;
6. verify at-sea map and voyage state;
7. select the ship;
8. verify `entity=ship` and Fleet command;
9. advance to arrival.

Do not depend solely on pixel-precise canvas clicks. Add one desktop raycast
test, but keep the destination list as the stable parity path.

- [ ] **Step 2: Add the mobile network prohibition**

Collect requests before navigation:

```ts
const forbidden: string[] = [];
page.on('request', (request) => {
  if (
    request.url().endsWith('.glb') ||
    /ThreeMap|three(?:\\.module)?-[A-Za-z0-9_-]+\\.js/.test(request.url())
  ) {
    forbidden.push(request.url());
  }
});
```

On the `mobile` project assert:

- `data-map-mode="static"`;
- `data-map-ready="true"`;
- `forbidden` is empty after selection, departure, reload, and arrival;
- no canvas exists.

- [ ] **Step 3: Add fallback acceptance**

Cover:

- WebGL2 detection false gives capability static fallback;
- aborting one ship GLB request leaves ThreeMap ready with an asset fallback
  marker;
- dispatching `webglcontextlost`, with restoration disabled in the test seam,
  switches to ready StaticMap;
- all fallback modes preserve port selection and Depart.

- [ ] **Step 4: Add performance acceptance**

On desktop assert:

- loading `/?screen=port` before entering Map has no Three.js/model resource
  entries;
- entering Map lazy-loads them;
- renderer canvas backing dimensions prove DPR ≤ 1.5;
- `data-map-ready` follows the first actual render;
- a test-injected slow frame sequence produces
  `data-map-quality="reduced"`;
- host removal leaves no owned canvas/listeners/RAF callbacks.

Update the existing performance test to wait for the active
`[data-map-mode][data-map-ready="true"]`, not the deleted Pixi scene.

- [ ] **Step 5: Capture and inspect visual evidence**

Run the preview and capture:

```bash
rtk pnpm exec playwright test tests/e2e/map.spec.ts --project=desktop
rtk pnpm exec playwright test tests/e2e/map.spec.ts --project=mobile
```

Additionally save temporary screenshots at:

```text
/tmp/port-royale-map-default-desktop.png
/tmp/port-royale-map-zoom-desktop.png
/tmp/port-royale-map-static-mobile.png
```

Inspect all three at original resolution. Verify:

- the Caribbean remains immediately readable as a regional chart;
- ship and town scale is coherent;
- town labels do not collide with HUD edges;
- all six towns are compositionally distinct;
- water motion does not obscure routes;
- selected port/ship and active voyage are readable without relying on color;
- zoom/tilt never exposes empty world outside the chart;
- 360×800 keeps map controls, destination list, and sticky command deck usable.

If any check fails, adjust styles/layout/scene composition and recapture before
continuing.

- [ ] **Step 6: Run all new browser checks**

```bash
rtk pnpm exec playwright test tests/e2e/map.spec.ts
rtk pnpm exec playwright test tests/e2e/map-network.spec.ts
rtk pnpm exec playwright test tests/e2e/map-fallback.spec.ts --project=desktop
rtk pnpm exec playwright test tests/e2e/map-performance.spec.ts --project=desktop
rtk pnpm exec playwright test tests/e2e/performance.spec.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
rtk git add tests/e2e/map.spec.ts tests/e2e/map-fallback.spec.ts tests/e2e/map-network.spec.ts tests/e2e/map-performance.spec.ts tests/e2e/performance.spec.ts apps/web/src/styles/index.css docs/assets/caribbean-map-art-direction.md
rtk git commit -m "test: prove caribbean map quality and parity"
```

---

### Task 14: Remove Pixi and complete the milestone gate

**Files:**

- Delete: `apps/web/src/map/create-map-scene.ts`
- Modify: `apps/web/package.json`
- Modify: `pnpm-lock.yaml`
- Modify: `apps/web/src/app/App.test.tsx`
- Modify: `apps/web/src/screens/MapScreen.test.tsx`

- [ ] **Step 1: Remove the superseded renderer**

Delete `create-map-scene.ts`, remove its mocks, remove `pixi.js`, and update the
lockfile.

- [ ] **Step 2: Prove no old renderer or forbidden asset references remain**

```bash
rtk rg -n "pixi|createMapScene|JuliMappa|juli\\.zip" apps packages scripts tests package.json pnpm-lock.yaml
```

Expected: no matches. References in this plan and `.gitignore` are allowed;
production code, manifests, scripts, and dependencies are not.

- [ ] **Step 3: Run focused unit suites**

```bash
rtk pnpm exec vitest run apps/web/src/map apps/web/src/screens/MapScreen.test.tsx apps/web/src/app/screen-state.test.ts apps/web/src/app/CommandDeck.test.tsx apps/web/src/app/IntelligencePanel.test.tsx
```

Expected: PASS.

- [ ] **Step 4: Run asset and build gates**

```bash
rtk pnpm check:map-assets
rtk pnpm build
rtk pnpm check:bundle
```

Expected: PASS, initial gzip ≤ 12 MB and map pack gzip ≤ 20 MB.

- [ ] **Step 5: Run the complete repository gate**

```bash
rtk pnpm verify
rtk git diff --check
```

Expected: PASS.

- [ ] **Step 6: Inspect repository scope**

```bash
rtk git status --short
rtk git diff --stat
```

Expected: only Milestone 3 files are changed. The pre-existing untracked
`.superpowers/`, `public/ships/JuliMappa/`, `public/ships/JuliMappa 2/`, and
`public/ships/juli.zip` remain untracked and unstaged.

- [ ] **Step 7: Commit**

```bash
rtk git add apps/web/src/map/create-map-scene.ts apps/web/package.json pnpm-lock.yaml apps/web/src/app/App.test.tsx apps/web/src/screens/MapScreen.test.tsx
rtk git commit -m "refactor: retire the pixi regional map"
```

- [ ] **Step 8: Run the clean-checkout completion proof**

```bash
rtk pnpm verify
rtk pnpm check:map-assets
rtk git status --short --branch
```

Expected: both gates pass. The branch is clean except for the known,
pre-existing untracked user files.

---

## Milestone 3 Exit Checklist

- [ ] Desktop uses a fixed orthographic 2.5D Caribbean chart, not a globe.
- [ ] Zoom, pan, tilt, and horizontal adjustment stay within approved bounds.
- [ ] Reset View and Follow Ship work by pointer and keyboard.
- [ ] All five current ship classes have distinct optimized GLBs and the active
      model changes after a ship purchase.
- [ ] Docked and at-sea ship placement uses simulation-derived state and route
      heading.
- [ ] All six ports have distinct modular compositions, faction treatment,
      label, landmark, and discovery state.
- [ ] Town/ship selection updates UI state only; simulation commands remain
      explicit React actions.
- [ ] Mobile, coarse-pointer, reduced-motion, Save-Data, and WebGL failure use
      the equivalent static presentation.
- [ ] Mobile makes zero Three.js chunk and GLB requests.
- [ ] Individual model failure uses a marker; fatal WebGL/context loss uses the
      static map.
- [ ] Every renderer owner, observer, listener, animation, model, and GPU
      resource is disposed on teardown.
- [ ] Initial gzip remains ≤ 12 MB and the first map pack remains ≤ 20 MB.
- [ ] Desktop targets 60 FPS and deterministically falls back to stable 30 FPS.
- [ ] Map readiness is tied to an actual render/image load, never a timer.
- [ ] Desktop and mobile complete the same select, quote, depart, voyage, and
      arrival journey.
- [ ] The three required screenshots pass visual inspection.
- [ ] `rtk pnpm verify`, `rtk pnpm check:map-assets`, and
      `rtk git diff --check` pass from the completed checkout.

## Milestone Boundary

Stop after this plan is fully implemented and its exit checklist is satisfied.
Do not add piracy or combat. Milestone 4 must be planned separately only after
the user reviews the completed 2.5D map.
