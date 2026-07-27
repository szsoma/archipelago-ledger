# Trading Vertical Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first independently playable release slice: a local-first, installable browser game with six fictional ports, six goods, three ship classes, deterministic markets, manual trade, travel, discovery, delivery contracts, local autosaves, and accessible mobile/desktop interfaces.

**Architecture:** Use a pnpm TypeScript monorepo with schema-validated content in `packages/content`, a pure deterministic simulation and worker protocol in `packages/simulation`, and a React application in `apps/web`. The Web Worker owns authoritative world state; React and PixiJS consume view state, send validated commands, and never mutate the simulation directly. Dexie persists stable snapshots in IndexedDB, while Vitest and Playwright verify the pure engine, worker boundary, storage recovery, accessibility, mobile behavior, offline installation, and the complete trade/travel loop.

**Tech Stack:** Node.js 22+, pnpm 11, TypeScript 7, React 19, Vite 8, PixiJS 8, Zod 4, Dexie 4, `vite-plugin-pwa`, Vitest 4, Testing Library, Playwright 1.62, ESLint 10, and plain CSS.

---

## Scope

This plan implements Phase 0 foundations and Phase 1, “Trading vertical slice,” from `docs/superpowers/specs/plan.md`. The source document covers five release phases and several independently testable systems, so production businesses, warehouses, managers, automated routes, tactical combat, politics, the optional backend, cloud saves, and the 12/24-port expansions require separate plans after this slice passes its exit criteria.

The vertical slice includes:

- six original fictional ports in one connected region;
- six readable goods and transparent bounded scarcity pricing;
- cutter, sloop, and brig classes, with one active player ship;
- manual buy/sell transactions with marginal quotes and price-slippage warnings;
- fixed-hour deterministic market settlement;
- direct-route travel, discovery, voyage costs, and advance-to-event;
- simulation-generated delivery contracts;
- React management UI plus a PixiJS map;
- local autosave rotation, suspend/resume, validated backup export/import;
- a PWA shell that works offline after its first successful load;
- keyboard, touch, reduced-motion, high-contrast, and 360-pixel viewport acceptance coverage.

The supplied archive remains read-only research. No code, text, art, audio, names, data tables, or balance values are extracted from `docs/references/port_royale_2_152153.jar`.

## File Structure

### Repository and tooling

- Create `.editorconfig` — shared text-file conventions.
- Create `.gitignore` — build, dependency, coverage, Playwright, and worktree exclusions.
- Create `package.json` — root scripts and pinned toolchain.
- Create `pnpm-workspace.yaml` — workspace boundaries.
- Create `tsconfig.base.json` — strict shared TypeScript options.
- Create `tsconfig.json` — project references.
- Create `tsconfig.tools.json` — root configuration and browser-test types.
- Create `eslint.config.js` — typed lint rules.
- Create `.prettierrc.json` — formatting contract.
- Create `.prettierignore` — preserve source research and approved plan artifacts.
- Create `vitest.config.ts` — unit/integration test discovery and coverage.
- Create `playwright.config.ts` — browser acceptance configuration.

### Content package

- Create `packages/content/package.json` — content package metadata.
- Create `packages/content/tsconfig.json` — composite TypeScript build.
- Create `packages/content/src/types.ts` — stable IDs and content interfaces.
- Create `packages/content/src/goods.ts` — six good definitions.
- Create `packages/content/src/ships.ts` — three ship classes.
- Create `packages/content/src/world.ts` — six ports and eight direct routes.
- Create `packages/content/src/schema.ts` — Zod content validation plus reference checks.
- Create `packages/content/src/index.ts` — public exports.
- Create `packages/content/src/content.test.ts` — content integrity tests.

### Simulation package

- Create `packages/simulation/package.json` — pure engine package metadata.
- Create `packages/simulation/tsconfig.json` — composite TypeScript build.
- Create `packages/simulation/src/model.ts` — authoritative world-state types.
- Create `packages/simulation/src/rng.ts` — deterministic PRNG.
- Create `packages/simulation/src/create-world.ts` — seeded initial state.
- Create `packages/simulation/src/invariants.ts` — money, stock, cargo, route, and time assertions.
- Create `packages/simulation/src/market.ts` — bounded prices and daily settlement.
- Create `packages/simulation/src/trade.ts` — trade quotes and atomic execution.
- Create `packages/simulation/src/travel.ts` — voyage quotes, departures, arrivals, and discovery.
- Create `packages/simulation/src/contracts.ts` — shortage-derived delivery contracts.
- Create `packages/simulation/src/shipyard.ts` — one-ship class upgrades.
- Create `packages/simulation/src/commands.ts` — validated command dispatcher.
- Create `packages/simulation/src/view.ts` — compact UI view state and patches.
- Create `packages/simulation/src/protocol.ts` — worker request/response schemas.
- Create `packages/simulation/src/session.ts` — worker-independent session controller.
- Create `packages/simulation/src/snapshot.ts` — versioned save parsing.
- Create `packages/simulation/src/index.ts` — public exports.
- Create focused `*.test.ts` files beside each simulation unit.

### Web application

- Create `apps/web/package.json` — React application dependencies and scripts.
- Create `apps/web/tsconfig.json` — app compiler settings.
- Create `apps/web/vite.config.ts` — React, PWA, worker, and asset configuration.
- Create `apps/web/index.html` — accessible application entry document.
- Create `apps/web/public/icons/app-icon.svg` — original install icon.
- Create `apps/web/src/main.tsx` — React root and global styles.
- Create `apps/web/src/simulation.worker.ts` — thin worker adapter.
- Create `apps/web/src/game/simulation-client.ts` — typed request/response client.
- Create `apps/web/src/game/game-controller.ts` — worker, autosave, and UI orchestration.
- Create `apps/web/src/game/game-context.tsx` — React subscription and actions.
- Create `apps/web/src/persistence/database.ts` — Dexie schema.
- Create `apps/web/src/persistence/save-repository.ts` — atomic rotating snapshots.
- Create `apps/web/src/persistence/backup.ts` — validated export/import.
- Create `apps/web/src/app/App.tsx` — loading/recovery state and five-destination shell.
- Create `apps/web/src/app/Navigation.tsx` — responsive labeled navigation.
- Create `apps/web/src/screens/MapScreen.tsx` — Pixi map host plus accessible port list.
- Create `apps/web/src/screens/PortScreen.tsx` — market, contracts, shipyard, and departure actions.
- Create `apps/web/src/screens/FleetScreen.tsx` — ship, condition, capacity, and cargo.
- Create `apps/web/src/screens/LedgerScreen.tsx` — transactions and realized profit.
- Create `apps/web/src/screens/JournalScreen.tsx` — discoveries, contracts, and event history.
- Create `apps/web/src/trade/TradeSheet.tsx` — quoted buy/sell interaction.
- Create `apps/web/src/map/create-map-scene.ts` — PixiJS application lifecycle and scene.
- Create `apps/web/src/styles/tokens.css` — palette, typography, spacing, and focus tokens.
- Create `apps/web/src/styles/app.css` — responsive shell and component styling.
- Create co-located React tests plus `apps/web/src/test/setup.ts`.

### Acceptance and documentation

- Create `tests/e2e/trading-loop.spec.ts` — complete mouse/touch trading journey.
- Create `tests/e2e/keyboard.spec.ts` — keyboard-only critical path.
- Create `tests/e2e/persistence.spec.ts` — reload and corrupted-save recovery.
- Create `tests/e2e/performance.spec.ts` — shell, main-thread, and autosave budgets.
- Create `tests/e2e/pwa.spec.ts` — service-worker and offline reload.
- Create `scripts/balance-vertical-slice.mjs` — seeded economy smoke simulation.
- Create `scripts/check-build-budget.mjs` — compressed initial-download budget.
- Create `docs/design/economy-model.csv` — reviewable six-port balance table.
- Create `docs/design/trading-vertical-slice-wireframes.md` — mobile and desktop interaction contract.
- Create `apps/web/public/art/style-test.svg` — original crisp-pixel palette and silhouette test.
- Create `docs/architecture/simulation.md` — deterministic command/tick contract.
- Create `docs/architecture/save-schema.md` — schema, autosave, and recovery contract.
- Create `docs/validation/trading-vertical-slice.md` — commands, budgets, and exit evidence.

## Current Documentation Decisions

- Use the Vite React TypeScript structure and module-worker import supported by Vite 8.
- Initialize PixiJS with `new Application()` followed by `await app.init(...)`; resize to the containing element and call `app.destroy({ removeView: true }, { children: true })` on React cleanup.
- Use Dexie `EntityTable` typing, explicit `db.version(1).stores(...)`, and one `rw` transaction that inserts the complete save before deleting old autosaves.
- Pin the versions recorded in `package.json`; update them only in a separate dependency-refresh change with a full `pnpm verify`.

### Task 1: Establish the Git Baseline and Dedicated Worktree

**Files:**

- Create: `.editorconfig`
- Create: `.gitignore`
- Include unchanged: `docs/superpowers/specs/plan.md`
- Include unchanged: `docs/references/port_royale_2_152153.jar`
- Include: `docs/superpowers/plans/2026-07-27-trading-vertical-slice.md`

- [ ] **Step 1: Verify the specification and reference archive**

Run:

```bash
rtk file docs/superpowers/specs/plan.md
rtk shasum -a 256 docs/references/port_royale_2_152153.jar
```

Expected: both commands exit `0`; the archive hash is:

```text
62230e5760bc01d19d1658a1541471672092c880fe0a12836ee369f393dac8d6
```

- [ ] **Step 2: Create repository hygiene files**

Create `.editorconfig`:

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
indent_style = space
indent_size = 2
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false
```

Create `.gitignore`:

```gitignore
node_modules/
dist/
coverage/
playwright-report/
test-results/
.vite/
.worktrees/
*.tsbuildinfo
.DS_Store
```

- [ ] **Step 3: Initialize the main branch**

Run:

```bash
rtk git init -b main
rtk git status --short
```

Expected: Git reports an empty `main` branch and lists `.editorconfig`, `.gitignore`, and `docs/` as untracked.

- [ ] **Step 4: Commit the immutable planning baseline**

Run:

```bash
rtk git add .editorconfig .gitignore docs
rtk git commit -m "chore: initialize archipelago trading project"
```

Expected: one root commit is created and includes the specification, reference archive, and this implementation plan.

- [ ] **Step 5: Create the implementation worktree**

Run:

```bash
rtk git check-ignore -q .worktrees
rtk git worktree add .worktrees/trading-vertical-slice -b feature/trading-vertical-slice
rtk git -C .worktrees/trading-vertical-slice status --short --branch
```

Expected: `.worktrees` is ignored and the new checkout is clean on `feature/trading-vertical-slice`.

All remaining tasks run from `.worktrees/trading-vertical-slice`.

### Task 2: Bootstrap the Typed React Workspace

**Files:**

- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `tsconfig.json`
- Create: `tsconfig.tools.json`
- Create: `eslint.config.js`
- Create: `.prettierrc.json`
- Create: `.prettierignore`
- Create: `vitest.config.ts`
- Create: `playwright.config.ts`
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/vite.config.ts`
- Create: `apps/web/index.html`
- Create: `apps/web/src/test/setup.ts`
- Create: `apps/web/src/app/App.test.tsx`
- Create: `apps/web/src/app/App.tsx`
- Create: `apps/web/src/main.tsx`

- [ ] **Step 1: Create the workspace manifests and quality configuration**

Create `package.json`:

```json
{
  "name": "archipelago-ledger",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@11.7.0",
  "engines": {
    "node": ">=22.12.0"
  },
  "scripts": {
    "build": "pnpm -r --if-present build",
    "dev": "pnpm --filter @archipelago/web dev",
    "format:check": "prettier --check .",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "typecheck": "tsc -b",
    "verify": "pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm test:e2e"
  },
  "devDependencies": {
    "@eslint/js": "10.0.1",
    "@playwright/test": "1.62.0",
    "@testing-library/jest-dom": "7.0.0",
    "@testing-library/react": "16.3.2",
    "@testing-library/user-event": "14.6.1",
    "@types/node": "26.1.1",
    "@types/react": "19.2.14",
    "@types/react-dom": "19.2.3",
    "@vitejs/plugin-react": "6.0.4",
    "eslint": "10.8.0",
    "fake-indexeddb": "6.2.5",
    "globals": "17.8.0",
    "jsdom": "30.0.0",
    "prettier": "3.9.6",
    "typescript": "7.0.2",
    "typescript-eslint": "8.65.0",
    "vite": "8.1.5",
    "vitest": "4.1.10"
  }
}
```

Create `pnpm-workspace.yaml`:

```yaml
packages:
  - apps/*
  - packages/*
```

Create `tsconfig.base.json`:

```json
{
  "compilerOptions": {
    "allowJs": false,
    "composite": true,
    "declaration": true,
    "exactOptionalPropertyTypes": true,
    "forceConsistentCasingInFileNames": true,
    "isolatedModules": true,
    "lib": ["ES2024", "DOM", "DOM.Iterable", "WebWorker"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "noFallthroughCasesInSwitch": true,
    "noImplicitOverride": true,
    "noUncheckedIndexedAccess": true,
    "resolveJsonModule": true,
    "skipLibCheck": true,
    "strict": true,
    "target": "ES2024",
    "types": ["vite/client", "vitest/globals"]
  }
}
```

Create `tsconfig.json`:

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.tools.json" },
    { "path": "./apps/web" }
  ]
}
```

Create `tsconfig.tools.json`:

```json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "noEmit": true,
    "tsBuildInfoFile": "./node_modules/.cache/tools.tsbuildinfo",
    "types": ["node", "@playwright/test"]
  },
  "include": [
    "*.config.ts",
    "tests/e2e/**/*.ts"
  ]
}
```

Create `eslint.config.js`:

```js
import eslint from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const tsFiles = ['**/*.{ts,tsx}'];

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/coverage/**',
      '**/playwright-report/**',
      '**/test-results/**',
    ],
  },
  {
    ...eslint.configs.recommended,
    files: ['**/*.{js,mjs}'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    ...eslint.configs.recommended,
    files: tsFiles,
  },
  ...tseslint.configs.recommendedTypeChecked.map((config) => ({
    ...config,
    files: tsFiles,
  })),
  {
    files: tsFiles,
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.worker,
        ...globals.node,
      },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
);
```

Create `.prettierrc.json`:

```json
{
  "singleQuote": true,
  "trailingComma": "all"
}
```

Create `.prettierignore`:

```gitignore
docs/references/
docs/superpowers/specs/
docs/superpowers/plans/
```

Create `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
    },
    include: [
      'apps/**/*.test.{ts,tsx}',
      'packages/**/*.test.ts',
    ],
    restoreMocks: true,
  },
});
```

Create `playwright.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['iPhone 13'],
        viewport: { width: 360, height: 800 },
      },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'pnpm --filter @archipelago/web preview --host 127.0.0.1',
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
});
```

Create `apps/web/package.json`:

```json
{
  "name": "@archipelago/web",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "tsc -b && vite build",
    "dev": "vite",
    "preview": "vite preview"
  },
  "dependencies": {
    "dexie": "4.4.4",
    "pixi.js": "8.19.0",
    "react": "19.2.8",
    "react-dom": "19.2.8",
    "vite-plugin-pwa": "1.3.0",
    "zod": "4.4.3"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "6.0.4",
    "vite": "8.1.5"
  }
}
```

Create `apps/web/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "jsx": "react-jsx",
    "noEmit": true,
    "tsBuildInfoFile": "../../node_modules/.cache/web.tsbuildinfo"
  },
  "include": ["src", "vite.config.ts"]
}
```

Create `apps/web/vite.config.ts`:

```ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  worker: {
    format: 'es',
  },
});
```

Create `apps/web/index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#10283b" />
    <title>Archipelago Ledger</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `apps/web/src/test/setup.ts`:

```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 2: Install the locked dependency graph**

Run:

```bash
rtk pnpm install
```

Expected: `pnpm-lock.yaml` is created and installation exits `0` without peer-dependency errors.

- [ ] **Step 3: Write the failing React smoke test**

Create `apps/web/src/app/App.test.tsx`:

```tsx
// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('names the game and its local-first state', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Archipelago Ledger' }),
    ).toBeVisible();
    expect(screen.getByText('Local-first trading sandbox')).toBeVisible();
  });
});
```

- [ ] **Step 4: Run the smoke test to verify it fails**

Run:

```bash
rtk pnpm test apps/web/src/app/App.test.tsx
```

Expected: FAIL because `apps/web/src/app/App.tsx` does not exist.

- [ ] **Step 5: Add the minimal React entry point**

Create `apps/web/src/app/App.tsx`:

```tsx
export function App() {
  return (
    <main>
      <h1>Archipelago Ledger</h1>
      <p>Local-first trading sandbox</p>
    </main>
  );
}
```

Create `apps/web/src/main.tsx`:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';

const root = document.querySelector<HTMLDivElement>('#root');

if (!root) {
  throw new Error('Missing #root application element');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 6: Verify the workspace**

Run:

```bash
rtk pnpm test apps/web/src/app/App.test.tsx
rtk pnpm lint
rtk pnpm typecheck
rtk pnpm build
```

Expected: the smoke test passes; lint, typecheck, and the Vite production build all exit `0`.

- [ ] **Step 7: Commit the workspace**

Run:

```bash
rtk git add package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json tsconfig.json tsconfig.tools.json eslint.config.js .prettierrc.json .prettierignore vitest.config.ts playwright.config.ts apps/web
rtk git commit -m "chore: bootstrap typed React workspace"
```

Expected: a clean commit containing only workspace and React shell files.

### Task 3: Define and Validate the Six-Port Content

**Files:**

- Create: `packages/content/package.json`
- Create: `packages/content/tsconfig.json`
- Create: `packages/content/src/types.ts`
- Create: `packages/content/src/goods.ts`
- Create: `packages/content/src/ships.ts`
- Create: `packages/content/src/world.ts`
- Create: `packages/content/src/schema.ts`
- Create: `packages/content/src/index.ts`
- Test: `packages/content/src/content.test.ts`
- Modify: `tsconfig.json`

- [ ] **Step 1: Create the package shell**

Create `packages/content/package.json`:

```json
{
  "name": "@archipelago/content",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/index.ts"
  },
  "scripts": {
    "build": "tsc -b"
  },
  "dependencies": {
    "zod": "4.4.3"
  }
}
```

Create `packages/content/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "tsBuildInfoFile": "../../node_modules/.cache/content.tsbuildinfo"
  },
  "include": ["src"]
}
```

Replace `tsconfig.json` with:

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.tools.json" },
    { "path": "./packages/content" },
    { "path": "./apps/web" }
  ]
}
```

- [ ] **Step 2: Write the failing content contract**

Create `packages/content/src/content.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  GOOD_IDS,
  PORT_IDS,
  ROUTES,
  SHIP_CLASS_IDS,
  validateContent,
} from './index';

describe('vertical-slice content', () => {
  it('contains the promised launch slice', () => {
    expect(GOOD_IDS).toHaveLength(6);
    expect(PORT_IDS).toHaveLength(6);
    expect(SHIP_CLASS_IDS).toEqual(['cutter', 'sloop', 'brig']);
    expect(ROUTES).toHaveLength(8);
  });

  it('has valid IDs, market vectors, and connected route references', () => {
    expect(() => validateContent()).not.toThrow();
  });
});
```

- [ ] **Step 3: Run the content contract to verify it fails**

Run:

```bash
rtk pnpm test packages/content/src/content.test.ts
```

Expected: FAIL because `packages/content/src/index.ts` does not exist.

- [ ] **Step 4: Add stable IDs and content interfaces**

Create `packages/content/src/types.ts`:

```ts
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

export const SHIP_CLASS_IDS = ['cutter', 'sloop', 'brig'] as const;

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
```

- [ ] **Step 5: Add the exact goods, ship, port, and route data**

Create `packages/content/src/goods.ts`:

```ts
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
```

Create `packages/content/src/ships.ts`:

```ts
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
```

Create `packages/content/src/world.ts`:

```ts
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
```

- [ ] **Step 6: Validate schemas and cross-references at build time**

Create `packages/content/src/schema.ts`:

```ts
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
  z.array(ShipSchema).length(3).parse(SHIP_CLASSES);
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
    for (const neighbor of adjacency.get(current as (typeof PORT_IDS)[number]) ??
      []) {
      pending.push(neighbor);
    }
  }

  if (visited.size !== PORT_IDS.length) {
    throw new Error('Port graph must be connected');
  }
}
```

Create `packages/content/src/index.ts`:

```ts
import { validateContent } from './schema';

export * from './goods';
export * from './schema';
export * from './ships';
export * from './types';
export * from './world';

validateContent();
```

- [ ] **Step 7: Verify the content contract**

Run:

```bash
rtk pnpm install
rtk pnpm test packages/content/src/content.test.ts
rtk pnpm typecheck
```

Expected: both content tests pass and TypeScript exits `0`.

- [ ] **Step 8: Commit the content package**

Run:

```bash
rtk git add packages/content tsconfig.json pnpm-lock.yaml
rtk git commit -m "feat: define vertical slice content"
```

Expected: a focused content-only commit.

### Task 4: Create Deterministic World State and Invariants

**Files:**

- Create: `packages/simulation/package.json`
- Create: `packages/simulation/tsconfig.json`
- Create: `packages/simulation/src/model.ts`
- Create: `packages/simulation/src/rng.ts`
- Create: `packages/simulation/src/create-world.ts`
- Create: `packages/simulation/src/invariants.ts`
- Create: `packages/simulation/src/index.ts`
- Test: `packages/simulation/src/create-world.test.ts`
- Modify: `tsconfig.json`

- [ ] **Step 1: Create the simulation package shell**

Create `packages/simulation/package.json`:

```json
{
  "name": "@archipelago/simulation",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/index.ts"
  },
  "scripts": {
    "build": "tsc -b"
  },
  "dependencies": {
    "@archipelago/content": "workspace:*",
    "zod": "4.4.3"
  }
}
```

Create `packages/simulation/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "tsBuildInfoFile": "../../node_modules/.cache/simulation.tsbuildinfo"
  },
  "include": ["src"],
  "references": [{ "path": "../content" }]
}
```

Replace `tsconfig.json` with:

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.tools.json" },
    { "path": "./packages/content" },
    { "path": "./packages/simulation" },
    { "path": "./apps/web" }
  ]
}
```

- [ ] **Step 2: Write failing determinism and invariant tests**

Create `packages/simulation/src/create-world.test.ts`:

```ts
import { GOOD_IDS, PORT_IDS } from '@archipelago/content';
import { describe, expect, it } from 'vitest';
import { assertWorldInvariants, createWorld } from './index';

describe('createWorld', () => {
  it('replays the same initial world from the same seed', () => {
    expect(createWorld(42)).toEqual(createWorld(42));
    expect(createWorld(42)).not.toEqual(createWorld(43));
  });

  it('starts docked at Azurehaven with a cutter and 500 crowns', () => {
    const state = createWorld(42);

    expect(state.player.money).toBe(500);
    expect(state.player.ship.classId).toBe('cutter');
    expect(state.location).toEqual({ kind: 'docked', portId: 'azurehaven' });
    expect(state.discoveredPortIds).toEqual(['azurehaven']);
  });

  it('creates complete non-negative market and cargo vectors', () => {
    const state = createWorld(42);

    expect(Object.keys(state.markets)).toEqual(PORT_IDS);
    expect(Object.keys(state.player.cargo)).toEqual(GOOD_IDS);
    expect(() => assertWorldInvariants(state)).not.toThrow();
  });
});
```

- [ ] **Step 3: Run the world tests to verify they fail**

Run:

```bash
rtk pnpm test packages/simulation/src/create-world.test.ts
```

Expected: FAIL because the simulation exports do not exist.

- [ ] **Step 4: Define the authoritative state model**

Create `packages/simulation/src/model.ts`:

```ts
import type {
  GoodId,
  MarketVector,
  PortId,
  ShipClassId,
} from '@archipelago/content';

export const SCHEMA_VERSION = 1 as const;
export const SIMULATION_VERSION = '0.1.0' as const;
export const CONTENT_VERSION = 'vertical-slice-1' as const;

export interface CargoPosition {
  quantity: number;
  averageCost: number;
}

export type CargoHold = Record<GoodId, CargoPosition>;

export interface ShipInstance {
  id: string;
  name: string;
  classId: ShipClassId;
}

export interface MarketState {
  stock: MarketVector;
  lastNetFlow: MarketVector;
  lastSettlementDay: number;
}

export interface VoyageState {
  from: PortId;
  to: PortId;
  routeId: string;
  departureHour: number;
  arrivalHour: number;
  cost: number;
}

export type PlayerLocation =
  | { kind: 'docked'; portId: PortId }
  | { kind: 'at-sea'; voyage: VoyageState };

export interface LedgerEntry {
  id: string;
  hour: number;
  portId: PortId;
  goodId: GoodId;
  side: 'buy' | 'sell' | 'contract';
  quantity: number;
  total: number;
  realizedProfit: number;
}

export interface JournalEntry {
  id: string;
  hour: number;
  level: 'interrupt' | 'banner' | 'log';
  message: string;
}

export type GameCommandType =
  | 'TRADE'
  | 'DEPART'
  | 'ADVANCE_TO_EVENT'
  | 'ACCEPT_CONTRACT'
  | 'COMPLETE_CONTRACT'
  | 'BUY_SHIP';

export interface CommandJournalEntry {
  revision: number;
  hour: number;
  commandType: GameCommandType;
  commandJson: string;
}

export interface DeliveryContract {
  id: string;
  sourcePortId: PortId;
  destinationPortId: PortId;
  goodId: GoodId;
  quantity: number;
  reward: number;
  deadlineHour: number;
  status: 'offered' | 'accepted' | 'completed' | 'failed';
}

export interface WorldState {
  schemaVersion: typeof SCHEMA_VERSION;
  simulationVersion: typeof SIMULATION_VERSION;
  contentVersion: typeof CONTENT_VERSION;
  seed: number;
  rngState: number;
  revision: number;
  nowHour: number;
  location: PlayerLocation;
  discoveredPortIds: PortId[];
  markets: Record<PortId, MarketState>;
  player: {
    money: number;
    ship: ShipInstance;
    cargo: CargoHold;
  };
  contracts: DeliveryContract[];
  commandJournal: CommandJournalEntry[];
  ledger: LedgerEntry[];
  journal: JournalEntry[];
}
```

- [ ] **Step 5: Implement the deterministic random stream**

Create `packages/simulation/src/rng.ts`:

```ts
export interface RandomResult {
  value: number;
  nextState: number;
}

export function nextRandom(state: number): RandomResult {
  let next = state | 0;
  next ^= next << 13;
  next ^= next >>> 17;
  next ^= next << 5;
  const nextState = next >>> 0 || 0x6d2b79f5;
  return { value: nextState / 0x1_0000_0000, nextState };
}

export function randomInt(
  state: number,
  minimum: number,
  maximum: number,
): RandomResult {
  const result = nextRandom(state);
  return {
    value: minimum + Math.floor(result.value * (maximum - minimum + 1)),
    nextState: result.nextState,
  };
}
```

- [ ] **Step 6: Create seeded initial state**

Create `packages/simulation/src/create-world.ts`:

```ts
import {
  GOOD_IDS,
  PORTS,
  type GoodId,
  type MarketVector,
} from '@archipelago/content';
import {
  CONTENT_VERSION,
  SCHEMA_VERSION,
  SIMULATION_VERSION,
  type CargoHold,
  type WorldState,
} from './model';
import { randomInt } from './rng';

const emptyCargo = (): CargoHold =>
  Object.fromEntries(
    GOOD_IDS.map((goodId) => [
      goodId,
      { quantity: 0, averageCost: 0 },
    ]),
  ) as CargoHold;

export function createWorld(seed: number): WorldState {
  let rngState = seed >>> 0 || 0x6d2b79f5;
  const markets = Object.fromEntries(
    PORTS.map((port) => {
      const stock = Object.fromEntries(
        GOOD_IDS.map((goodId) => {
          const jitter = randomInt(rngState, -4, 4);
          rngState = jitter.nextState;
          return [
            goodId,
            Math.max(0, port.initialStock[goodId] + jitter.value),
          ];
        }),
      ) as Record<GoodId, number>;
      return [
        port.id,
        {
          stock: stock as MarketVector,
          lastNetFlow: Object.fromEntries(
            GOOD_IDS.map((goodId) => [goodId, 0]),
          ) as MarketVector,
          lastSettlementDay: 0,
        },
      ];
    }),
  ) as WorldState['markets'];

  return {
    schemaVersion: SCHEMA_VERSION,
    simulationVersion: SIMULATION_VERSION,
    contentVersion: CONTENT_VERSION,
    seed,
    rngState,
    revision: 0,
    nowHour: 0,
    location: { kind: 'docked', portId: 'azurehaven' },
    discoveredPortIds: ['azurehaven'],
    markets,
    player: {
      money: 500,
      ship: {
        id: 'player-ship-1',
        name: 'Wayfinder',
        classId: 'cutter',
      },
      cargo: emptyCargo(),
    },
    contracts: [],
    commandJournal: [],
    ledger: [],
    journal: [
      {
        id: 'journal-0',
        hour: 0,
        level: 'banner',
        message: 'Wayfinder is ready in Azurehaven.',
      },
    ],
  };
}
```

- [ ] **Step 7: Enforce simulation invariants**

Create `packages/simulation/src/invariants.ts`:

```ts
import {
  GOOD_IDS,
  PORT_IDS,
  SHIP_CLASSES_BY_ID,
} from '@archipelago/content';
import type { WorldState } from './model';

export function assertWorldInvariants(state: WorldState): void {
  if (!Number.isInteger(state.nowHour) || state.nowHour < 0) {
    throw new Error('World time must be a non-negative integer');
  }
  if (!Number.isInteger(state.player.money) || state.player.money < 0) {
    throw new Error('Money must be a non-negative integer');
  }

  let cargoQuantity = 0;
  for (const goodId of GOOD_IDS) {
    const cargo = state.player.cargo[goodId];
    if (
      !Number.isInteger(cargo.quantity) ||
      cargo.quantity < 0 ||
      !Number.isInteger(cargo.averageCost) ||
      cargo.averageCost < 0
    ) {
      throw new Error(`Invalid cargo position for ${goodId}`);
    }
    cargoQuantity += cargo.quantity;

    for (const portId of PORT_IDS) {
      const stock = state.markets[portId].stock[goodId];
      const flow = state.markets[portId].lastNetFlow[goodId];
      if (!Number.isInteger(stock) || stock < 0) {
        throw new Error(`Invalid ${goodId} stock at ${portId}`);
      }
      if (!Number.isInteger(flow)) {
        throw new Error(`Invalid ${goodId} flow at ${portId}`);
      }
    }
  }

  const capacity =
    SHIP_CLASSES_BY_ID[state.player.ship.classId].cargoCapacity;
  if (cargoQuantity > capacity) {
    throw new Error('Cargo exceeds ship capacity');
  }

  if (
    state.commandJournal.length > 100 ||
    state.commandJournal.some(
      (entry) => entry.revision < 1 || entry.revision > state.revision,
    )
  ) {
    throw new Error('Command journal does not match world revision');
  }

  if (
    state.location.kind === 'at-sea' &&
    state.location.voyage.arrivalHour <= state.nowHour
  ) {
    throw new Error('Active voyage must end in the future');
  }
}
```

Create `packages/simulation/src/index.ts`:

```ts
export * from './create-world';
export * from './invariants';
export * from './model';
export * from './rng';
```

- [ ] **Step 8: Verify deterministic state**

Run:

```bash
rtk pnpm install
rtk pnpm test packages/simulation/src/create-world.test.ts
rtk pnpm typecheck
```

Expected: all three world tests pass and TypeScript exits `0`.

- [ ] **Step 9: Commit deterministic world state**

Run:

```bash
rtk git add packages/simulation tsconfig.json pnpm-lock.yaml
rtk git commit -m "feat: add deterministic world state"
```

Expected: a focused simulation-foundation commit.

### Task 5: Implement Bounded Markets and Fixed-Hour Settlement

**Files:**

- Create: `packages/simulation/src/market.ts`
- Test: `packages/simulation/src/market.test.ts`
- Modify: `packages/simulation/src/index.ts`

- [ ] **Step 1: Write failing market behavior tests**

Create `packages/simulation/src/market.test.ts`:

```ts
import { GOOD_IDS, GOODS_BY_ID, PORT_IDS } from '@archipelago/content';
import { describe, expect, it } from 'vitest';
import {
  advanceHours,
  assertWorldInvariants,
  createWorld,
  priceAtStock,
} from './index';

describe('market pricing', () => {
  it('raises prices during scarcity and bounds every quote', () => {
    const good = GOODS_BY_ID.grain;
    const scarce = priceAtStock('grain', 5, 'buy');
    const balanced = priceAtStock('grain', good.targetStock, 'buy');
    const surplus = priceAtStock('grain', good.targetStock * 3, 'buy');

    expect(scarce).toBeGreaterThan(balanced);
    expect(balanced).toBeGreaterThan(surplus);
    expect(scarce).toBeLessThanOrEqual(good.basePrice * 2);
    expect(surplus).toBeGreaterThanOrEqual(
      Math.ceil(good.basePrice * 0.4),
    );
  });
});

describe('hourly settlement', () => {
  it('settles production and consumption only at day boundaries', () => {
    const initial = createWorld(17);
    const before = structuredClone(initial.markets);
    const hour23 = advanceHours(initial, 23);
    const hour24 = advanceHours(initial, 24);

    expect(hour23.markets).toEqual(before);
    expect(hour24.markets).not.toEqual(before);
    expect(hour24.nowHour).toBe(24);
  });

  it('is deterministic and preserves bounded valid stock', () => {
    const left = advanceHours(createWorld(99), 24 * 120);
    const right = advanceHours(createWorld(99), 24 * 120);

    expect(left).toEqual(right);
    expect(() => assertWorldInvariants(left)).not.toThrow();
    for (const portId of PORT_IDS) {
      for (const [goodId, stock] of Object.entries(
        left.markets[portId].stock,
      )) {
        const target =
          GOODS_BY_ID[goodId as keyof typeof GOODS_BY_ID].targetStock;
        expect(stock).toBeLessThanOrEqual(target * 3);
      }
    }
  });

  it('accounts for every daily stock change as explicit net flow', () => {
    const before = createWorld(99);
    const after = advanceHours(before, 24);

    for (const portId of PORT_IDS) {
      for (const goodId of GOOD_IDS) {
        expect(
          after.markets[portId].stock[goodId] -
            before.markets[portId].stock[goodId],
        ).toBe(after.markets[portId].lastNetFlow[goodId]);
      }
    }
  });
});
```

- [ ] **Step 2: Run the market tests to verify they fail**

Run:

```bash
rtk pnpm test packages/simulation/src/market.test.ts
```

Expected: FAIL because `priceAtStock` and `advanceHours` are not exported.

- [ ] **Step 3: Implement bounded prices and daily settlement**

Create `packages/simulation/src/market.ts`:

```ts
import {
  GOOD_IDS,
  GOODS_BY_ID,
  PORTS_BY_ID,
  PORT_IDS,
  type GoodId,
} from '@archipelago/content';
import { assertWorldInvariants } from './invariants';
import type { WorldState } from './model';
import { randomInt } from './rng';

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(maximum, Math.max(minimum, value));

export function priceAtStock(
  goodId: GoodId,
  stock: number,
  side: 'buy' | 'sell',
): number {
  const good = GOODS_BY_ID[goodId];
  const scarcity = clamp(
    (good.targetStock - stock) / good.targetStock,
    -1,
    1,
  );
  const scarcityBasisPoints = Math.round(scarcity * 6_000);
  const spreadBasisPoints = side === 'buy' ? 500 : -500;
  const raw = Math.round(
    (good.basePrice *
      (10_000 + scarcityBasisPoints + spreadBasisPoints)) /
      10_000,
  );
  return clamp(
    raw,
    Math.ceil(good.basePrice * 0.4),
    good.basePrice * 2,
  );
}

function settleDay(state: WorldState): void {
  for (const portId of PORT_IDS) {
    const definition = PORTS_BY_ID[portId];
    const market = state.markets[portId];
    for (const goodId of GOOD_IDS) {
      const noise = randomInt(state.rngState, -2, 2);
      state.rngState = noise.nextState;
      const target = GOODS_BY_ID[goodId].targetStock;
      const previousStock = market.stock[goodId];
      const nextStock = clamp(
        market.stock[goodId] +
          definition.dailyProduction[goodId] -
          definition.dailyConsumption[goodId] +
          noise.value,
        0,
        target * 3,
      );
      market.stock[goodId] = nextStock;
      market.lastNetFlow[goodId] = nextStock - previousStock;
    }
    market.lastSettlementDay = Math.floor(state.nowHour / 24);
  }
}

export function advanceHours(
  input: WorldState,
  hours: number,
): WorldState {
  if (!Number.isInteger(hours) || hours < 0) {
    throw new Error('Hours must be a non-negative integer');
  }

  const state = structuredClone(input);
  for (let index = 0; index < hours; index += 1) {
    state.nowHour += 1;
    if (state.nowHour % 24 === 0) {
      settleDay(state);
    }
  }
  assertWorldInvariants(state);
  return state;
}
```

Append to `packages/simulation/src/index.ts`:

```ts
export * from './market';
```

- [ ] **Step 4: Verify the market engine**

Run:

```bash
rtk pnpm test packages/simulation/src/market.test.ts
rtk pnpm test packages/simulation/src/create-world.test.ts
rtk pnpm typecheck
```

Expected: market and world tests pass; TypeScript exits `0`.

- [ ] **Step 5: Commit market settlement**

Run:

```bash
rtk git add packages/simulation/src
rtk git commit -m "feat: add bounded deterministic markets"
```

Expected: a focused market-engine commit.

### Task 6: Quote and Execute Atomic Trades

**Files:**

- Create: `packages/simulation/src/errors.ts`
- Create: `packages/simulation/src/trade.ts`
- Test: `packages/simulation/src/trade.test.ts`
- Modify: `packages/simulation/src/index.ts`

- [ ] **Step 1: Write failing marginal-pricing and validation tests**

Create `packages/simulation/src/trade.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  applyTrade,
  assertWorldInvariants,
  createWorld,
  quoteTrade,
} from './index';

describe('trade', () => {
  it('quotes every marginal unit before confirmation', () => {
    const state = createWorld(42);
    const quote = quoteTrade(state, {
      goodId: 'grain',
      side: 'buy',
      quantity: 10,
    });

    expect(quote.unitPrices).toHaveLength(10);
    expect(quote.total).toBe(
      quote.unitPrices.reduce((total, price) => total + price, 0),
    );
    expect(quote.lastUnitPrice).toBeGreaterThanOrEqual(quote.firstUnitPrice);
  });

  it('updates cash, stock, cargo average cost, and the ledger atomically', () => {
    const initial = createWorld(42);
    const quote = quoteTrade(initial, {
      goodId: 'grain',
      side: 'buy',
      quantity: 5,
    });
    const next = applyTrade(initial, quote.intent);

    expect(next.player.money).toBe(initial.player.money - quote.total);
    expect(next.player.cargo.grain).toEqual({
      quantity: 5,
      averageCost: Math.round(quote.total / 5),
    });
    expect(next.markets.azurehaven.stock.grain).toBe(
      initial.markets.azurehaven.stock.grain - 5,
    );
    expect(next.ledger.at(-1)).toMatchObject({
      goodId: 'grain',
      side: 'buy',
      quantity: 5,
      total: quote.total,
    });
    expect(() => assertWorldInvariants(next)).not.toThrow();
  });

  it('rejects unaffordable, unavailable, and over-capacity purchases', () => {
    const state = createWorld(42);

    expect(() =>
      quoteTrade(state, {
        goodId: 'spirits',
        side: 'buy',
        quantity: 20,
      }),
    ).toThrow(/money/i);
    expect(() =>
      quoteTrade(state, {
        goodId: 'grain',
        side: 'buy',
        quantity: 21,
      }),
    ).toThrow(/capacity/i);
  });
});
```

- [ ] **Step 2: Run the trade tests to verify they fail**

Run:

```bash
rtk pnpm test packages/simulation/src/trade.test.ts
```

Expected: FAIL because the trade module is missing.

- [ ] **Step 3: Add typed domain errors**

Create `packages/simulation/src/errors.ts`:

```ts
export type DomainErrorCode =
  | 'NOT_DOCKED'
  | 'INVALID_QUANTITY'
  | 'INSUFFICIENT_MONEY'
  | 'INSUFFICIENT_STOCK'
  | 'INSUFFICIENT_CARGO'
  | 'INSUFFICIENT_CAPACITY'
  | 'INVALID_DESTINATION'
  | 'CONTRACT_NOT_AVAILABLE'
  | 'CONTRACT_NOT_COMPLETABLE';

export class DomainError extends Error {
  constructor(
    public readonly code: DomainErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}
```

- [ ] **Step 4: Implement complete quotes and atomic execution**

Create `packages/simulation/src/trade.ts`:

```ts
import {
  SHIP_CLASSES_BY_ID,
  type GoodId,
  type PortId,
} from '@archipelago/content';
import { DomainError } from './errors';
import { assertWorldInvariants } from './invariants';
import { priceAtStock } from './market';
import type { WorldState } from './model';

export interface TradeIntent {
  goodId: GoodId;
  side: 'buy' | 'sell';
  quantity: number;
}

export interface TradeQuote {
  intent: TradeIntent;
  portId: PortId;
  unitPrices: number[];
  firstUnitPrice: number;
  lastUnitPrice: number;
  total: number;
  slippagePercent: number;
  capacityAfter: number;
  averageCostAfter: number;
  warning: string | null;
}

const cargoUsed = (state: WorldState): number =>
  Object.values(state.player.cargo).reduce(
    (total, position) => total + position.quantity,
    0,
  );

export function quoteTrade(
  state: WorldState,
  intent: TradeIntent,
): TradeQuote {
  if (state.location.kind !== 'docked') {
    throw new DomainError('NOT_DOCKED', 'Trading requires a docked ship');
  }
  if (!Number.isInteger(intent.quantity) || intent.quantity <= 0) {
    throw new DomainError(
      'INVALID_QUANTITY',
      'Trade quantity must be a positive integer',
    );
  }

  const portId = state.location.portId;
  const market = state.markets[portId];
  const cargo = state.player.cargo[intent.goodId];
  const capacity =
    SHIP_CLASSES_BY_ID[state.player.ship.classId].cargoCapacity;
  const used = cargoUsed(state);

  if (intent.side === 'buy') {
    if (market.stock[intent.goodId] < intent.quantity) {
      throw new DomainError(
        'INSUFFICIENT_STOCK',
        'Port does not have enough stock',
      );
    }
    if (used + intent.quantity > capacity) {
      throw new DomainError(
        'INSUFFICIENT_CAPACITY',
        'Trade exceeds cargo capacity',
      );
    }
  } else if (cargo.quantity < intent.quantity) {
    throw new DomainError(
      'INSUFFICIENT_CARGO',
      'Ship does not carry enough cargo',
    );
  }

  const unitPrices = Array.from({ length: intent.quantity }, (_, index) => {
    const stock =
      intent.side === 'buy'
        ? market.stock[intent.goodId] - index
        : market.stock[intent.goodId] + index;
    return priceAtStock(intent.goodId, stock, intent.side);
  });
  const total = unitPrices.reduce((sum, price) => sum + price, 0);

  if (intent.side === 'buy' && total > state.player.money) {
    throw new DomainError(
      'INSUFFICIENT_MONEY',
      'Player does not have enough money',
    );
  }

  const firstUnitPrice = unitPrices[0] ?? 0;
  const lastUnitPrice = unitPrices.at(-1) ?? 0;
  const slippagePercent =
    firstUnitPrice === 0
      ? 0
      : Math.round(
          (Math.abs(lastUnitPrice - firstUnitPrice) / firstUnitPrice) * 100,
        );
  const nextQuantity =
    intent.side === 'buy'
      ? cargo.quantity + intent.quantity
      : cargo.quantity - intent.quantity;
  const averageCostAfter =
    intent.side === 'buy'
      ? Math.round(
          (cargo.quantity * cargo.averageCost + total) / nextQuantity,
        )
      : nextQuantity === 0
        ? 0
        : cargo.averageCost;

  return {
    intent,
    portId,
    unitPrices,
    firstUnitPrice,
    lastUnitPrice,
    total,
    slippagePercent,
    capacityAfter:
      used + (intent.side === 'buy' ? intent.quantity : -intent.quantity),
    averageCostAfter,
    warning:
      slippagePercent >= 5
        ? `Price changes ${slippagePercent}% across this order`
        : null,
  };
}

export function applyTrade(
  input: WorldState,
  intent: TradeIntent,
): WorldState {
  const quote = quoteTrade(input, intent);
  const state = structuredClone(input);
  const market = state.markets[quote.portId];
  const cargo = state.player.cargo[intent.goodId];
  const priorAverageCost = cargo.averageCost;

  if (intent.side === 'buy') {
    state.player.money -= quote.total;
    market.stock[intent.goodId] -= intent.quantity;
    cargo.quantity += intent.quantity;
    cargo.averageCost = quote.averageCostAfter;
  } else {
    state.player.money += quote.total;
    market.stock[intent.goodId] += intent.quantity;
    cargo.quantity -= intent.quantity;
    cargo.averageCost = quote.averageCostAfter;
  }

  const realizedProfit =
    intent.side === 'sell'
      ? quote.total - priorAverageCost * intent.quantity
      : 0;
  state.ledger.push({
    id: `ledger-${state.revision + 1}-${state.ledger.length}`,
    hour: state.nowHour,
    portId: quote.portId,
    goodId: intent.goodId,
    side: intent.side,
    quantity: intent.quantity,
    total: quote.total,
    realizedProfit,
  });
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'log',
    message: `${intent.side === 'buy' ? 'Bought' : 'Sold'} ${intent.quantity} ${intent.goodId} for ${quote.total} crowns.`,
  });
  assertWorldInvariants(state);
  return state;
}
```

Append to `packages/simulation/src/index.ts`:

```ts
export * from './errors';
export * from './trade';
```

- [ ] **Step 5: Verify the trade engine and invariants**

Run:

```bash
rtk pnpm test packages/simulation/src/trade.test.ts
rtk pnpm test packages/simulation/src
rtk pnpm typecheck
```

Expected: trade tests and the complete simulation suite pass; TypeScript exits `0`.

- [ ] **Step 6: Commit trading**

Run:

```bash
rtk git add packages/simulation/src
rtk git commit -m "feat: add transparent atomic trading"
```

Expected: a focused trading commit.

### Task 7: Add Voyages, Discovery, and Advance-to-Event

**Files:**

- Create: `packages/simulation/src/travel.ts`
- Test: `packages/simulation/src/travel.test.ts`
- Modify: `packages/simulation/src/invariants.ts`
- Modify: `packages/simulation/src/index.ts`

- [ ] **Step 1: Write failing voyage tests**

Create `packages/simulation/src/travel.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  advanceToNextEvent,
  createWorld,
  depart,
  quoteVoyage,
} from './index';

describe('voyages', () => {
  it('quotes time, cost, risk, and discovery before departure', () => {
    const state = createWorld(42);
    const quote = quoteVoyage(state, 'coral-reach');

    expect(quote).toMatchObject({
      from: 'azurehaven',
      to: 'coral-reach',
      risk: 'low',
      discoversPort: true,
    });
    expect(quote.hours).toBe(12);
    expect(quote.cost).toBeGreaterThan(0);
  });

  it('advances deterministic markets and pauses exactly on arrival', () => {
    const initial = createWorld(42);
    const sailing = depart(initial, 'coral-reach');
    const arrived = advanceToNextEvent(sailing);

    expect(sailing.location.kind).toBe('at-sea');
    expect(arrived.location).toEqual({
      kind: 'docked',
      portId: 'coral-reach',
    });
    expect(arrived.nowHour).toBe(12);
    expect(arrived.discoveredPortIds).toContain('coral-reach');
    expect(arrived.journal.at(-1)?.level).toBe('banner');
  });

  it('rejects unknown direct destinations and unaffordable voyages', () => {
    const state = createWorld(42);

    expect(() => quoteVoyage(state, 'ember-cay')).toThrow(/direct route/i);
    state.player.money = 0;
    expect(() => depart(state, 'coral-reach')).toThrow(/voyage/i);
  });
});
```

- [ ] **Step 2: Run the voyage tests to verify they fail**

Run:

```bash
rtk pnpm test packages/simulation/src/travel.test.ts
```

Expected: FAIL because the travel module is missing.

- [ ] **Step 3: Allow the exact arrival boundary during resolution**

In `packages/simulation/src/invariants.ts`, replace the active-voyage check with:

```ts
  if (
    state.location.kind === 'at-sea' &&
    state.location.voyage.arrivalHour < state.nowHour
  ) {
    throw new Error('Active voyage cannot end in the past');
  }
```

- [ ] **Step 4: Implement route quotes, departure, and arrival**

Create `packages/simulation/src/travel.ts`:

```ts
import {
  ROUTES,
  SHIP_CLASSES_BY_ID,
  type PortId,
  type RouteDefinition,
} from '@archipelago/content';
import { DomainError } from './errors';
import { assertWorldInvariants } from './invariants';
import { advanceHours } from './market';
import type { WorldState } from './model';

export interface VoyageQuote {
  routeId: string;
  from: PortId;
  to: PortId;
  hours: number;
  cost: number;
  risk: RouteDefinition['risk'];
  discoversPort: boolean;
}

const routeBetween = (
  from: PortId,
  to: PortId,
): RouteDefinition | undefined =>
  ROUTES.find(
    (route) =>
      (route.from === from && route.to === to) ||
      (route.to === from && route.from === to),
  );

export function quoteVoyage(
  state: WorldState,
  destination: PortId,
): VoyageQuote {
  if (state.location.kind !== 'docked') {
    throw new DomainError(
      'NOT_DOCKED',
      'A voyage can begin only while docked',
    );
  }
  if (state.location.portId === destination) {
    throw new DomainError(
      'INVALID_DESTINATION',
      'Destination must differ from the current port',
    );
  }

  const route = routeBetween(state.location.portId, destination);
  if (!route) {
    throw new DomainError(
      'INVALID_DESTINATION',
      'Destination has no direct route from this port',
    );
  }

  const ship = SHIP_CLASSES_BY_ID[state.player.ship.classId];
  const hours = Math.ceil((route.baseHours * 100) / ship.speedRating);
  const cost = Math.ceil(hours / 6) + ship.dailyUpkeep * Math.ceil(hours / 24);

  return {
    routeId: route.id,
    from: state.location.portId,
    to: destination,
    hours,
    cost,
    risk: route.risk,
    discoversPort: !state.discoveredPortIds.includes(destination),
  };
}

export function depart(
  input: WorldState,
  destination: PortId,
): WorldState {
  const quote = quoteVoyage(input, destination);
  if (input.player.money < quote.cost) {
    throw new DomainError(
      'INSUFFICIENT_MONEY',
      'Player cannot afford the voyage',
    );
  }

  const state = structuredClone(input);
  state.player.money -= quote.cost;
  state.location = {
    kind: 'at-sea',
    voyage: {
      from: quote.from,
      to: quote.to,
      routeId: quote.routeId,
      departureHour: state.nowHour,
      arrivalHour: state.nowHour + quote.hours,
      cost: quote.cost,
    },
  };
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'log',
    message: `Departed ${quote.from} for ${quote.to}; ${quote.hours} hours and ${quote.cost} crowns expected.`,
  });
  assertWorldInvariants(state);
  return state;
}

export function advanceToNextEvent(input: WorldState): WorldState {
  if (input.location.kind !== 'at-sea') {
    throw new DomainError(
      'INVALID_DESTINATION',
      'Advance-to-event requires an active voyage',
    );
  }

  const voyage = input.location.voyage;
  const state = advanceHours(input, voyage.arrivalHour - input.nowHour);
  state.location = { kind: 'docked', portId: voyage.to };
  if (!state.discoveredPortIds.includes(voyage.to)) {
    state.discoveredPortIds.push(voyage.to);
  }
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'banner',
    message: `Arrived at ${voyage.to}.`,
  });
  assertWorldInvariants(state);
  return state;
}
```

Append to `packages/simulation/src/index.ts`:

```ts
export * from './travel';
```

- [ ] **Step 5: Verify travel and market interaction**

Run:

```bash
rtk pnpm test packages/simulation/src/travel.test.ts
rtk pnpm test packages/simulation/src
rtk pnpm typecheck
```

Expected: voyage tests and the complete simulation suite pass.

- [ ] **Step 6: Commit travel**

Run:

```bash
rtk git add packages/simulation/src
rtk git commit -m "feat: add voyages and port discovery"
```

Expected: a focused travel commit.

### Task 8: Generate and Resolve Delivery Contracts

**Files:**

- Create: `packages/simulation/src/contracts.ts`
- Test: `packages/simulation/src/contracts.test.ts`
- Modify: `packages/simulation/src/create-world.ts`
- Modify: `packages/simulation/src/travel.ts`
- Modify: `packages/simulation/src/index.ts`

- [ ] **Step 1: Write failing simulation-derived contract tests**

Create `packages/simulation/src/contracts.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  acceptContract,
  applyTrade,
  completeContract,
  createWorld,
  depart,
  expireContracts,
  quoteTrade,
  quoteVoyage,
  advanceToNextEvent,
} from './index';

describe('delivery contracts', () => {
  it('creates offers from destination shortages', () => {
    const state = createWorld(11);

    expect(state.contracts.length).toBeGreaterThanOrEqual(6);
    expect(state.contracts.every((contract) => contract.quantity > 0)).toBe(
      true,
    );
    expect(state.contracts.every((contract) => contract.reward > 0)).toBe(
      true,
    );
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
      state.contracts.find((candidate) => candidate.id === contract.id)
        ?.status,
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
      state.contracts.find((candidate) => candidate.id === contract.id)
        ?.status,
    ).toBe('failed');
  });
});
```

- [ ] **Step 2: Run the contract tests to verify they fail**

Run:

```bash
rtk pnpm test packages/simulation/src/contracts.test.ts
```

Expected: FAIL because contract functions are missing and new worlds have no offers.

- [ ] **Step 3: Implement shortage-derived offers and resolution**

Create `packages/simulation/src/contracts.ts`:

```ts
import {
  GOOD_IDS,
  GOODS_BY_ID,
  PORT_IDS,
  ROUTES,
  type PortId,
} from '@archipelago/content';
import { DomainError } from './errors';
import { assertWorldInvariants } from './invariants';
import type { DeliveryContract, WorldState } from './model';

const directHours = (from: PortId, to: PortId): number | null => {
  const route = ROUTES.find(
    (candidate) =>
      (candidate.from === from && candidate.to === to) ||
      (candidate.to === from && candidate.from === to),
  );
  return route?.baseHours ?? null;
};

export function generateContracts(state: WorldState): DeliveryContract[] {
  const contracts: DeliveryContract[] = [];

  for (const sourcePortId of PORT_IDS) {
    const candidates = PORT_IDS.flatMap((destinationPortId) => {
      if (destinationPortId === sourcePortId) return [];
      const hours = directHours(sourcePortId, destinationPortId);
      if (hours === null) return [];
      return GOOD_IDS.map((goodId) => {
        const good = GOODS_BY_ID[goodId];
        const deficit = Math.max(
          0,
          good.targetStock -
            state.markets[destinationPortId].stock[goodId],
        );
        return { destinationPortId, goodId, deficit, hours };
      });
    })
      .filter((candidate) => candidate.deficit > 0)
      .sort(
        (left, right) =>
          right.deficit - left.deficit ||
          left.destinationPortId.localeCompare(right.destinationPortId) ||
          left.goodId.localeCompare(right.goodId),
      )
      .slice(0, 2);

    candidates.forEach((candidate, index) => {
      const quantity = Math.min(
        5,
        Math.max(2, Math.ceil(candidate.deficit / 10)),
      );
      contracts.push({
        id: `delivery-${sourcePortId}-${candidate.destinationPortId}-${candidate.goodId}-${index}`,
        sourcePortId,
        destinationPortId: candidate.destinationPortId,
        goodId: candidate.goodId,
        quantity,
        reward:
          quantity * GOODS_BY_ID[candidate.goodId].basePrice +
          candidate.hours * 2,
        deadlineHour: state.nowHour + candidate.hours + 72,
        status: 'offered',
      });
    });
  }

  return contracts;
}

export function acceptContract(
  input: WorldState,
  contractId: string,
): WorldState {
  if (input.location.kind !== 'docked') {
    throw new DomainError(
      'NOT_DOCKED',
      'Contracts can be accepted only while docked',
    );
  }
  const state = structuredClone(input);
  const contract = state.contracts.find(
    (candidate) => candidate.id === contractId,
  );
  if (
    !contract ||
    contract.status !== 'offered' ||
    contract.sourcePortId !== state.location.portId
  ) {
    throw new DomainError(
      'CONTRACT_NOT_AVAILABLE',
      'Contract is not available at this port',
    );
  }
  contract.status = 'accepted';
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'banner',
    message: `Accepted delivery of ${contract.quantity} ${contract.goodId} to ${contract.destinationPortId}.`,
  });
  return state;
}

export function expireContracts(input: WorldState): WorldState {
  const state = structuredClone(input);
  for (const contract of state.contracts) {
    if (
      contract.status === 'accepted' &&
      state.nowHour > contract.deadlineHour
    ) {
      contract.status = 'failed';
      state.journal.push({
        id: `journal-${state.revision + 1}-${state.journal.length}`,
        hour: state.nowHour,
        level: 'interrupt',
        message: `Delivery contract ${contract.id} expired.`,
      });
    }
  }
  return state;
}

export function completeContract(
  input: WorldState,
  contractId: string,
): WorldState {
  if (input.location.kind !== 'docked') {
    throw new DomainError(
      'NOT_DOCKED',
      'Contracts can be completed only while docked',
    );
  }
  const state = structuredClone(input);
  const contract = state.contracts.find(
    (candidate) => candidate.id === contractId,
  );
  if (
    !contract ||
    contract.status !== 'accepted' ||
    contract.destinationPortId !== state.location.portId ||
    state.nowHour > contract.deadlineHour ||
    state.player.cargo[contract.goodId].quantity < contract.quantity
  ) {
    throw new DomainError(
      'CONTRACT_NOT_COMPLETABLE',
      'Contract requirements are not satisfied',
    );
  }

  const cargo = state.player.cargo[contract.goodId];
  const cargoCost = cargo.averageCost * contract.quantity;
  cargo.quantity -= contract.quantity;
  if (cargo.quantity === 0) cargo.averageCost = 0;
  const destinationMarket = state.markets[state.location.portId];
  destinationMarket.stock[contract.goodId] = Math.min(
    GOODS_BY_ID[contract.goodId].targetStock * 3,
    destinationMarket.stock[contract.goodId] + contract.quantity,
  );
  state.player.money += contract.reward;
  contract.status = 'completed';
  state.ledger.push({
    id: `ledger-${state.revision + 1}-${state.ledger.length}`,
    hour: state.nowHour,
    portId: state.location.portId,
    goodId: contract.goodId,
    side: 'contract',
    quantity: contract.quantity,
    total: contract.reward,
    realizedProfit: contract.reward - cargoCost,
  });
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'banner',
    message: `Completed ${contract.id} for ${contract.reward} crowns.`,
  });
  assertWorldInvariants(state);
  return state;
}
```

- [ ] **Step 4: Populate new worlds and expire contracts on arrival**

In `packages/simulation/src/create-world.ts`, assign the returned object to `state`, populate contracts, and return it:

```ts
  const state: WorldState = {
    schemaVersion: SCHEMA_VERSION,
    simulationVersion: SIMULATION_VERSION,
    contentVersion: CONTENT_VERSION,
    seed,
    rngState,
    revision: 0,
    nowHour: 0,
    location: { kind: 'docked', portId: 'azurehaven' },
    discoveredPortIds: ['azurehaven'],
    markets,
    player: {
      money: 500,
      ship: {
        id: 'player-ship-1',
        name: 'Wayfinder',
        classId: 'cutter',
      },
      cargo: emptyCargo(),
    },
    contracts: [],
    commandJournal: [],
    ledger: [],
    journal: [
      {
        id: 'journal-0',
        hour: 0,
        level: 'banner',
        message: 'Wayfinder is ready in Azurehaven.',
      },
    ],
  };
  state.contracts = generateContracts(state);
  return state;
```

Add this import at the top:

```ts
import { generateContracts } from './contracts';
```

In `packages/simulation/src/travel.ts`, import `expireContracts` and replace the final two lines of `advanceToNextEvent` with:

```ts
  assertWorldInvariants(state);
  return expireContracts(state);
```

Append to `packages/simulation/src/index.ts`:

```ts
export * from './contracts';
```

- [ ] **Step 5: Verify contracts and all prior engine behavior**

Run:

```bash
rtk pnpm test packages/simulation/src/contracts.test.ts
rtk pnpm test packages/simulation/src
rtk pnpm typecheck
```

Expected: contract tests and all simulation tests pass.

- [ ] **Step 6: Commit contracts**

Run:

```bash
rtk git add packages/simulation/src
rtk git commit -m "feat: add shortage-driven delivery contracts"
```

Expected: a focused contract-system commit.

### Task 9: Add the Three-Class Shipyard Progression

**Files:**

- Create: `packages/simulation/src/shipyard.ts`
- Test: `packages/simulation/src/shipyard.test.ts`
- Modify: `packages/simulation/src/errors.ts`
- Modify: `packages/simulation/src/index.ts`

- [ ] **Step 1: Write failing ship-purchase tests**

Create `packages/simulation/src/shipyard.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  buyShip,
  createWorld,
  quoteShipPurchase,
} from './index';

describe('shipyard', () => {
  it('quotes a 50 percent trade-in for the current ship', () => {
    const state = createWorld(7);
    state.player.money = 1_000;

    expect(quoteShipPurchase(state, 'sloop')).toEqual({
      currentClassId: 'cutter',
      targetClassId: 'sloop',
      purchasePrice: 900,
      tradeInValue: 200,
      total: 700,
      capacityAfter: 35,
    });
  });

  it('replaces the active ship while preserving cargo', () => {
    const state = createWorld(7);
    state.player.money = 1_000;
    state.player.cargo.grain = { quantity: 4, averageCost: 12 };

    const next = buyShip(state, 'sloop');

    expect(next.player.ship.classId).toBe('sloop');
    expect(next.player.money).toBe(300);
    expect(next.player.cargo.grain.quantity).toBe(4);
  });

  it('rejects unaffordable or capacity-reducing replacements', () => {
    const state = createWorld(7);
    expect(() => buyShip(state, 'brig')).toThrow(/afford/i);

    state.player.ship.classId = 'sloop';
    state.player.cargo.grain.quantity = 25;
    expect(() => buyShip(state, 'cutter')).toThrow(/cargo/i);
  });
});
```

- [ ] **Step 2: Run the shipyard tests to verify they fail**

Run:

```bash
rtk pnpm test packages/simulation/src/shipyard.test.ts
```

Expected: FAIL because shipyard functions are missing.

- [ ] **Step 3: Add the ship-purchase error code**

Add to `DomainErrorCode` in `packages/simulation/src/errors.ts`:

```ts
  | 'INVALID_SHIP_PURCHASE'
```

- [ ] **Step 4: Implement ship quotes and replacement**

Create `packages/simulation/src/shipyard.ts`:

```ts
import {
  SHIP_CLASSES_BY_ID,
  type ShipClassId,
} from '@archipelago/content';
import { DomainError } from './errors';
import { assertWorldInvariants } from './invariants';
import type { WorldState } from './model';

export interface ShipPurchaseQuote {
  currentClassId: ShipClassId;
  targetClassId: ShipClassId;
  purchasePrice: number;
  tradeInValue: number;
  total: number;
  capacityAfter: number;
}

export function quoteShipPurchase(
  state: WorldState,
  targetClassId: ShipClassId,
): ShipPurchaseQuote {
  if (state.location.kind !== 'docked') {
    throw new DomainError(
      'NOT_DOCKED',
      'Ship purchases require a docked ship',
    );
  }
  const current = SHIP_CLASSES_BY_ID[state.player.ship.classId];
  const target = SHIP_CLASSES_BY_ID[targetClassId];
  if (current.id === target.id) {
    throw new DomainError(
      'INVALID_SHIP_PURCHASE',
      'Player already owns this ship class',
    );
  }

  const cargoQuantity = Object.values(state.player.cargo).reduce(
    (total, position) => total + position.quantity,
    0,
  );
  if (cargoQuantity > target.cargoCapacity) {
    throw new DomainError(
      'INVALID_SHIP_PURCHASE',
      'Target ship cannot hold the current cargo',
    );
  }

  const tradeInValue = Math.floor(current.purchasePrice / 2);
  return {
    currentClassId: current.id,
    targetClassId: target.id,
    purchasePrice: target.purchasePrice,
    tradeInValue,
    total: Math.max(0, target.purchasePrice - tradeInValue),
    capacityAfter: target.cargoCapacity,
  };
}

export function buyShip(
  input: WorldState,
  targetClassId: ShipClassId,
): WorldState {
  const quote = quoteShipPurchase(input, targetClassId);
  if (input.player.money < quote.total) {
    throw new DomainError(
      'INSUFFICIENT_MONEY',
      'Player cannot afford this ship purchase',
    );
  }

  const state = structuredClone(input);
  state.player.money -= quote.total;
  state.player.ship.classId = targetClassId;
  state.journal.push({
    id: `journal-${state.revision + 1}-${state.journal.length}`,
    hour: state.nowHour,
    level: 'banner',
    message: `Wayfinder refitted as a ${targetClassId}.`,
  });
  assertWorldInvariants(state);
  return state;
}
```

Append to `packages/simulation/src/index.ts`:

```ts
export * from './shipyard';
```

- [ ] **Step 5: Verify ship progression**

Run:

```bash
rtk pnpm test packages/simulation/src/shipyard.test.ts
rtk pnpm test packages/simulation/src
rtk pnpm typecheck
```

Expected: shipyard tests and the complete simulation suite pass.

- [ ] **Step 6: Commit the shipyard**

Run:

```bash
rtk git add packages/simulation/src
rtk git commit -m "feat: add three-class ship progression"
```

Expected: a focused shipyard commit.

### Task 10: Put Authoritative State Behind a Typed Worker Protocol

**Files:**

- Create: `packages/simulation/src/commands.ts`
- Create: `packages/simulation/src/view.ts`
- Create: `packages/simulation/src/snapshot.ts`
- Create: `packages/simulation/src/protocol.ts`
- Create: `packages/simulation/src/session.ts`
- Test: `packages/simulation/src/session.test.ts`
- Create: `apps/web/src/simulation.worker.ts`
- Modify: `packages/simulation/src/index.ts`
- Modify: `apps/web/package.json`
- Modify: `apps/web/tsconfig.json`

- [ ] **Step 1: Write the failing worker-independent session test**

Create `packages/simulation/src/session.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { SimulationSession } from './index';

describe('SimulationSession', () => {
  it('initializes once and returns compact patches after commands', () => {
    const session = new SimulationSession();
    const ready = session.handle({
      requestId: 'init-1',
      type: 'INITIALIZE',
      seed: 42,
    });
    expect(ready.type).toBe('READY');

    const result = session.handle({
      requestId: 'command-1',
      type: 'COMMAND',
      command: {
        type: 'TRADE',
        intent: { goodId: 'grain', side: 'buy', quantity: 1 },
      },
    });
    expect(result.type).toBe('PATCH');
    if (result.type !== 'PATCH') throw new Error('Expected patch');
    expect(result.patch.revision).toBe(1);
    expect(result.patch.changed.player).toBeDefined();
    expect(result.patch.changed.markets).toBeDefined();
    expect(result.patch.changed.discoveredPortIds).toBeUndefined();

    const snapshot = session.handle({
      requestId: 'snapshot-after-command',
      type: 'SNAPSHOT',
    });
    expect(snapshot.type).toBe('SNAPSHOT');
    if (snapshot.type !== 'SNAPSHOT') throw new Error('Expected snapshot');
    expect(snapshot.snapshot.commandJournal).toHaveLength(1);
    expect(snapshot.snapshot.commandJournal[0]?.commandType).toBe('TRADE');
  });

  it('returns structured domain errors without mutating state', () => {
    const session = new SimulationSession();
    session.handle({ requestId: 'init-1', type: 'INITIALIZE', seed: 42 });
    const before = session.handle({
      requestId: 'snapshot-1',
      type: 'SNAPSHOT',
    });
    const error = session.handle({
      requestId: 'command-2',
      type: 'COMMAND',
      command: {
        type: 'TRADE',
        intent: { goodId: 'grain', side: 'buy', quantity: 99 },
      },
    });
    const after = session.handle({
      requestId: 'snapshot-2',
      type: 'SNAPSHOT',
    });

    expect(error).toMatchObject({
      type: 'ERROR',
      code: 'INSUFFICIENT_CAPACITY',
    });
    expect(after).toEqual({
      ...before,
      requestId: 'snapshot-2',
    });
  });
});
```

- [ ] **Step 2: Run the session test to verify it fails**

Run:

```bash
rtk pnpm test packages/simulation/src/session.test.ts
```

Expected: FAIL because `SimulationSession` does not exist.

- [ ] **Step 3: Add the single command dispatcher**

Create `packages/simulation/src/commands.ts`:

```ts
import type { PortId, ShipClassId } from '@archipelago/content';
import { acceptContract, completeContract } from './contracts';
import type { WorldState } from './model';
import { buyShip } from './shipyard';
import { applyTrade, type TradeIntent } from './trade';
import { advanceToNextEvent, depart } from './travel';

export type GameCommand =
  | { type: 'TRADE'; intent: TradeIntent }
  | { type: 'DEPART'; destination: PortId }
  | { type: 'ADVANCE_TO_EVENT' }
  | { type: 'ACCEPT_CONTRACT'; contractId: string }
  | { type: 'COMPLETE_CONTRACT'; contractId: string }
  | { type: 'BUY_SHIP'; classId: ShipClassId };

export function executeCommand(
  input: WorldState,
  command: GameCommand,
): WorldState {
  let state: WorldState;
  switch (command.type) {
    case 'TRADE':
      state = applyTrade(input, command.intent);
      break;
    case 'DEPART':
      state = depart(input, command.destination);
      break;
    case 'ADVANCE_TO_EVENT':
      state = advanceToNextEvent(input);
      break;
    case 'ACCEPT_CONTRACT':
      state = acceptContract(input, command.contractId);
      break;
    case 'COMPLETE_CONTRACT':
      state = completeContract(input, command.contractId);
      break;
    case 'BUY_SHIP':
      state = buyShip(input, command.classId);
      break;
  }
  state.revision = input.revision + 1;
  state.commandJournal.push({
    revision: state.revision,
    hour: state.nowHour,
    commandType: command.type,
    commandJson: JSON.stringify(command),
  });
  state.commandJournal = state.commandJournal.slice(-100);
  return state;
}
```

- [ ] **Step 4: Define UI view state and top-level patches**

Create `packages/simulation/src/view.ts`:

```ts
import type { PortId } from '@archipelago/content';
import type {
  CargoHold,
  DeliveryContract,
  JournalEntry,
  LedgerEntry,
  MarketState,
  PlayerLocation,
  ShipInstance,
  WorldState,
} from './model';

export interface GameView {
  revision: number;
  nowHour: number;
  location: PlayerLocation;
  discoveredPortIds: PortId[];
  markets: Partial<Record<PortId, MarketState>>;
  player: {
    money: number;
    ship: ShipInstance;
    cargo: CargoHold;
  };
  contracts: DeliveryContract[];
  ledger: LedgerEntry[];
  journal: JournalEntry[];
}

export interface GameViewPatch {
  revision: number;
  changed: Partial<Omit<GameView, 'revision'>>;
}

export function toGameView(state: WorldState): GameView {
  const markets = Object.fromEntries(
    state.discoveredPortIds.map((portId) => [
      portId,
      structuredClone(state.markets[portId]),
    ]),
  ) as Partial<Record<PortId, MarketState>>;
  return {
    revision: state.revision,
    nowHour: state.nowHour,
    location: structuredClone(state.location),
    discoveredPortIds: [...state.discoveredPortIds],
    markets,
    player: structuredClone(state.player),
    contracts: structuredClone(state.contracts),
    ledger: structuredClone(state.ledger),
    journal: structuredClone(state.journal),
  };
}

export function diffGameView(
  previous: GameView,
  next: GameView,
): GameViewPatch {
  const changed: GameViewPatch['changed'] = {};
  const keys: (keyof Omit<GameView, 'revision'>)[] = [
    'nowHour',
    'location',
    'discoveredPortIds',
    'markets',
    'player',
    'contracts',
    'ledger',
    'journal',
  ];
  for (const key of keys) {
    if (JSON.stringify(previous[key]) !== JSON.stringify(next[key])) {
      Object.assign(changed, { [key]: next[key] });
    }
  }
  return { revision: next.revision, changed };
}
```

- [ ] **Step 5: Add full versioned snapshot validation**

Create `packages/simulation/src/snapshot.ts`:

```ts
import {
  GOOD_IDS,
  PORT_IDS,
  SHIP_CLASS_IDS,
} from '@archipelago/content';
import { z } from 'zod';
import { assertWorldInvariants } from './invariants';
import {
  CONTENT_VERSION,
  SCHEMA_VERSION,
  SIMULATION_VERSION,
  type WorldState,
} from './model';

const GoodIdSchema = z.enum(GOOD_IDS);
const PortIdSchema = z.enum(PORT_IDS);
const CargoPositionSchema = z.object({
  quantity: z.int().nonnegative(),
  averageCost: z.int().nonnegative(),
});
const CargoSchema = z.record(GoodIdSchema, CargoPositionSchema);
const MarketVectorSchema = z.record(
  GoodIdSchema,
  z.int().nonnegative(),
);
const MarketFlowVectorSchema = z.record(GoodIdSchema, z.int());
const MarketSchema = z.object({
  stock: MarketVectorSchema,
  lastNetFlow: MarketFlowVectorSchema,
  lastSettlementDay: z.int().nonnegative(),
});
const VoyageSchema = z.object({
  from: PortIdSchema,
  to: PortIdSchema,
  routeId: z.string().min(1),
  departureHour: z.int().nonnegative(),
  arrivalHour: z.int().positive(),
  cost: z.int().nonnegative(),
});
const LocationSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('docked'), portId: PortIdSchema }),
  z.object({ kind: z.literal('at-sea'), voyage: VoyageSchema }),
]);
const ContractSchema = z.object({
  id: z.string().min(1),
  sourcePortId: PortIdSchema,
  destinationPortId: PortIdSchema,
  goodId: GoodIdSchema,
  quantity: z.int().positive(),
  reward: z.int().positive(),
  deadlineHour: z.int().positive(),
  status: z.enum(['offered', 'accepted', 'completed', 'failed']),
});
const LedgerSchema = z.object({
  id: z.string().min(1),
  hour: z.int().nonnegative(),
  portId: PortIdSchema,
  goodId: GoodIdSchema,
  side: z.enum(['buy', 'sell', 'contract']),
  quantity: z.int().positive(),
  total: z.int().nonnegative(),
  realizedProfit: z.int(),
});
const JournalSchema = z.object({
  id: z.string().min(1),
  hour: z.int().nonnegative(),
  level: z.enum(['interrupt', 'banner', 'log']),
  message: z.string().min(1),
});
const CommandJournalSchema = z.object({
  revision: z.int().positive(),
  hour: z.int().nonnegative(),
  commandType: z.enum([
    'TRADE',
    'DEPART',
    'ADVANCE_TO_EVENT',
    'ACCEPT_CONTRACT',
    'COMPLETE_CONTRACT',
    'BUY_SHIP',
  ]),
  commandJson: z.string().min(2),
});

const WorldStateSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  simulationVersion: z.literal(SIMULATION_VERSION),
  contentVersion: z.literal(CONTENT_VERSION),
  seed: z.int(),
  rngState: z.int().nonnegative(),
  revision: z.int().nonnegative(),
  nowHour: z.int().nonnegative(),
  location: LocationSchema,
  discoveredPortIds: z.array(PortIdSchema).min(1),
  markets: z.record(PortIdSchema, MarketSchema),
  player: z.object({
    money: z.int().nonnegative(),
    ship: z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      classId: z.enum(SHIP_CLASS_IDS),
    }),
    cargo: CargoSchema,
  }),
  contracts: z.array(ContractSchema),
  commandJournal: z.array(CommandJournalSchema).max(100),
  ledger: z.array(LedgerSchema),
  journal: z.array(JournalSchema),
});

export function parseSnapshot(input: unknown): WorldState {
  const state = WorldStateSchema.parse(input) as WorldState;
  assertWorldInvariants(state);
  return state;
}
```

- [ ] **Step 6: Validate every worker message and response**

Create `packages/simulation/src/protocol.ts`:

```ts
import {
  GOOD_IDS,
  PORT_IDS,
  SHIP_CLASS_IDS,
} from '@archipelago/content';
import { z } from 'zod';
import type { DomainErrorCode } from './errors';
import type { WorldState } from './model';
import type { TradeQuote } from './trade';
import type { GameView, GameViewPatch } from './view';

const TradeIntentSchema = z.object({
  goodId: z.enum(GOOD_IDS),
  side: z.enum(['buy', 'sell']),
  quantity: z.int().positive(),
});

const CommandSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('TRADE'), intent: TradeIntentSchema }),
  z.object({
    type: z.literal('DEPART'),
    destination: z.enum(PORT_IDS),
  }),
  z.object({ type: z.literal('ADVANCE_TO_EVENT') }),
  z.object({
    type: z.literal('ACCEPT_CONTRACT'),
    contractId: z.string().min(1),
  }),
  z.object({
    type: z.literal('COMPLETE_CONTRACT'),
    contractId: z.string().min(1),
  }),
  z.object({
    type: z.literal('BUY_SHIP'),
    classId: z.enum(SHIP_CLASS_IDS),
  }),
]);

export const WorkerRequestSchema = z.discriminatedUnion('type', [
  z.object({
    requestId: z.string().min(1),
    type: z.literal('INITIALIZE'),
    seed: z.int().optional(),
    snapshot: z.unknown().optional(),
  }),
  z.object({
    requestId: z.string().min(1),
    type: z.literal('COMMAND'),
    command: CommandSchema,
  }),
  z.object({
    requestId: z.string().min(1),
    type: z.literal('QUOTE_TRADE'),
    intent: TradeIntentSchema,
  }),
  z.object({
    requestId: z.string().min(1),
    type: z.literal('SNAPSHOT'),
  }),
]);

export type WorkerRequest = z.infer<typeof WorkerRequestSchema>;

export type WorkerResponse =
  | { requestId: string; type: 'READY'; view: GameView }
  | { requestId: string; type: 'PATCH'; patch: GameViewPatch }
  | { requestId: string; type: 'TRADE_QUOTE'; quote: TradeQuote }
  | { requestId: string; type: 'SNAPSHOT'; snapshot: WorldState }
  | {
      requestId: string;
      type: 'ERROR';
      code: DomainErrorCode | 'INVALID_REQUEST' | 'NOT_INITIALIZED';
      message: string;
    };
```

- [ ] **Step 7: Implement the session controller**

Create `packages/simulation/src/session.ts`:

```ts
import { createWorld } from './create-world';
import { DomainError } from './errors';
import { executeCommand } from './commands';
import type { WorldState } from './model';
import {
  WorkerRequestSchema,
  type WorkerRequest,
  type WorkerResponse,
} from './protocol';
import { parseSnapshot } from './snapshot';
import { quoteTrade } from './trade';
import {
  diffGameView,
  toGameView,
  type GameView,
} from './view';

export class SimulationSession {
  private state: WorldState | null = null;
  private view: GameView | null = null;

  handle(input: WorkerRequest | unknown): WorkerResponse {
    const parsed = WorkerRequestSchema.safeParse(input);
    if (!parsed.success) {
      return {
        requestId:
          typeof input === 'object' &&
          input !== null &&
          'requestId' in input &&
          typeof input.requestId === 'string'
            ? input.requestId
            : 'invalid',
        type: 'ERROR',
        code: 'INVALID_REQUEST',
        message: parsed.error.message,
      };
    }
    const request = parsed.data;

    try {
      if (request.type === 'INITIALIZE') {
        this.state =
          request.snapshot === undefined
            ? createWorld(request.seed ?? 1)
            : parseSnapshot(request.snapshot);
        this.view = toGameView(this.state);
        return { requestId: request.requestId, type: 'READY', view: this.view };
      }
      if (!this.state || !this.view) {
        return {
          requestId: request.requestId,
          type: 'ERROR',
          code: 'NOT_INITIALIZED',
          message: 'Initialize the simulation before using it',
        };
      }
      if (request.type === 'QUOTE_TRADE') {
        return {
          requestId: request.requestId,
          type: 'TRADE_QUOTE',
          quote: quoteTrade(this.state, request.intent),
        };
      }
      if (request.type === 'SNAPSHOT') {
        return {
          requestId: request.requestId,
          type: 'SNAPSHOT',
          snapshot: structuredClone(this.state),
        };
      }

      const previousView = this.view;
      this.state = executeCommand(this.state, request.command);
      this.view = toGameView(this.state);
      return {
        requestId: request.requestId,
        type: 'PATCH',
        patch: diffGameView(previousView, this.view),
      };
    } catch (error) {
      return {
        requestId: request.requestId,
        type: 'ERROR',
        code: error instanceof DomainError ? error.code : 'INVALID_REQUEST',
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
```

Append to `packages/simulation/src/index.ts`:

```ts
export * from './commands';
export * from './protocol';
export * from './session';
export * from './snapshot';
export * from './view';
```

- [ ] **Step 8: Add the thin Web Worker adapter**

Add these dependencies to `apps/web/package.json`:

```json
    "@archipelago/content": "workspace:*",
    "@archipelago/simulation": "workspace:*",
```

Add this reference to `apps/web/tsconfig.json`:

```json
  "references": [
    { "path": "../../packages/content" },
    { "path": "../../packages/simulation" }
  ]
```

Create `apps/web/src/simulation.worker.ts`:

```ts
/// <reference lib="webworker" />
import { SimulationSession } from '@archipelago/simulation';

const session = new SimulationSession();

self.addEventListener('message', (event: MessageEvent<unknown>) => {
  self.postMessage(session.handle(event.data));
});
```

- [ ] **Step 9: Verify protocol, serialization, and worker build**

Run:

```bash
rtk pnpm install
rtk pnpm test packages/simulation/src/session.test.ts
rtk pnpm test packages/simulation/src
rtk pnpm typecheck
rtk pnpm build
```

Expected: session and simulation tests pass, TypeScript exits `0`, and Vite emits a separate worker asset.

- [ ] **Step 10: Commit the worker boundary**

Run:

```bash
rtk git add packages/simulation apps/web/package.json apps/web/tsconfig.json apps/web/src/simulation.worker.ts pnpm-lock.yaml
rtk git commit -m "feat: isolate simulation behind worker protocol"
```

Expected: a focused worker-boundary commit.

### Task 11: Persist Atomic Rotating Saves and Validated Backups

**Files:**

- Create: `apps/web/src/persistence/database.ts`
- Create: `apps/web/src/persistence/save-repository.ts`
- Create: `apps/web/src/persistence/backup.ts`
- Test: `apps/web/src/persistence/save-repository.test.ts`

- [ ] **Step 1: Write failing autosave and backup tests**

Create `apps/web/src/persistence/save-repository.test.ts`:

```ts
// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { createWorld } from '@archipelago/simulation';
import { afterEach, describe, expect, it } from 'vitest';
import { exportLatestBackup, importBackup } from './backup';
import { createGameDatabase, type GameDatabase } from './database';
import { SaveRepository } from './save-repository';

let database: GameDatabase | null = null;

afterEach(async () => {
  database?.close();
  if (database) await database.delete();
  database = null;
});

describe('SaveRepository', () => {
  it('commits the newest snapshot before retaining ten autosaves', async () => {
    database = createGameDatabase(`save-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);

    for (let revision = 0; revision < 11; revision += 1) {
      const state = createWorld(42);
      state.revision = revision;
      await repository.saveAutosave(state);
    }

    const saves = await repository.listAutosaves();
    expect(saves).toHaveLength(10);
    expect(saves.map((save) => save.revision)).toEqual([
      10, 9, 8, 7, 6, 5, 4, 3, 2, 1,
    ]);
    expect((await repository.loadLatest())?.revision).toBe(10);
  });

  it('round-trips an exact validated backup', async () => {
    database = createGameDatabase(`backup-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const expected = createWorld(77);
    expected.revision = 4;
    await repository.saveAutosave(expected);

    const backup = await exportLatestBackup(repository);
    await database.saves.clear();
    const imported = await importBackup(backup, repository);

    expect(imported).toEqual(expected);
    expect(await repository.loadLatest()).toEqual(expected);
  });

  it('rejects a backup whose checksum does not match', async () => {
    database = createGameDatabase(`corrupt-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const blob = new Blob([
      JSON.stringify({
        format: 'archipelago-ledger-backup',
        version: 1,
        checksum: 'wrong',
        snapshot: createWorld(5),
      }),
    ]);

    await expect(importBackup(blob, repository)).rejects.toThrow(/checksum/i);
    expect(await repository.loadLatest()).toBeNull();
  });
});
```

- [ ] **Step 2: Run the persistence tests to verify they fail**

Run:

```bash
rtk pnpm test apps/web/src/persistence/save-repository.test.ts
```

Expected: FAIL because the persistence modules do not exist.

- [ ] **Step 3: Define the versioned Dexie database**

Create `apps/web/src/persistence/database.ts`:

```ts
import Dexie, { type EntityTable } from 'dexie';
import type { WorldState } from '@archipelago/simulation';

export interface SaveRecord {
  id: string;
  kind: 'autosave' | 'suspend';
  revision: number;
  createdAt: number;
  complete: 1;
  checksum: string;
  snapshot: WorldState;
}

export class GameDatabase extends Dexie {
  saves!: EntityTable<SaveRecord, 'id'>;

  constructor(name = 'archipelago-ledger') {
    super(name);
    this.version(1).stores({
      saves: 'id, kind, revision, createdAt, complete',
    });
  }
}

export const createGameDatabase = (name?: string): GameDatabase =>
  new GameDatabase(name);
```

- [ ] **Step 4: Implement checksummed atomic autosaves**

Create `apps/web/src/persistence/save-repository.ts`:

```ts
import type { WorldState } from '@archipelago/simulation';
import type { GameDatabase, SaveRecord } from './database';

const MAX_AUTOSAVES = 10;

export async function sha256(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export class SaveRepository {
  constructor(private readonly database: GameDatabase) {}

  async saveAutosave(snapshot: WorldState): Promise<void> {
    const record: SaveRecord = {
      id: `autosave-${snapshot.revision}-${crypto.randomUUID()}`,
      kind: 'autosave',
      revision: snapshot.revision,
      createdAt: Date.now(),
      complete: 1,
      checksum: await sha256(snapshot),
      snapshot: structuredClone(snapshot),
    };

    await this.database.transaction(
      'rw',
      this.database.saves,
      async () => {
        await this.database.saves.add(record);
        const saves = (
          await this.database.saves.where('kind').equals('autosave').toArray()
        ).sort(
          (left, right) =>
            right.revision - left.revision ||
            right.createdAt - left.createdAt,
        );
        const expired = saves.slice(MAX_AUTOSAVES).map((save) => save.id);
        if (expired.length > 0) {
          await this.database.saves.bulkDelete(expired);
        }
      },
    );
  }

  async saveSuspend(snapshot: WorldState): Promise<void> {
    await this.database.saves.put({
      id: 'suspend',
      kind: 'suspend',
      revision: snapshot.revision,
      createdAt: Date.now(),
      complete: 1,
      checksum: await sha256(snapshot),
      snapshot: structuredClone(snapshot),
    });
  }

  async listAutosaves(): Promise<SaveRecord[]> {
    return (
      await this.database.saves.where('kind').equals('autosave').toArray()
    ).sort(
      (left, right) =>
        right.revision - left.revision ||
        right.createdAt - left.createdAt,
    );
  }

  async loadLatest(): Promise<WorldState | null> {
    const autosave = (await this.listAutosaves())[0];
    const suspend = await this.database.saves.get('suspend');
    const record =
      !autosave ||
      (suspend &&
        (suspend.revision > autosave.revision ||
          (suspend.revision === autosave.revision &&
            suspend.createdAt > autosave.createdAt)))
        ? suspend
        : autosave;
    if (!record) return null;
    if ((await sha256(record.snapshot)) !== record.checksum) {
      throw new Error(`Save checksum mismatch for ${record.id}`);
    }
    return structuredClone(record.snapshot);
  }

  async clearAll(): Promise<void> {
    await this.database.saves.clear();
  }
}
```

- [ ] **Step 5: Implement exact backup export/import**

Create `apps/web/src/persistence/backup.ts`:

```ts
import { parseSnapshot, type WorldState } from '@archipelago/simulation';
import { z } from 'zod';
import { SaveRepository, sha256 } from './save-repository';

const BackupEnvelopeSchema = z.object({
  format: z.literal('archipelago-ledger-backup'),
  version: z.literal(1),
  checksum: z.string().regex(/^[a-f0-9]{64}$/),
  snapshot: z.unknown(),
});

export async function exportLatestBackup(
  repository: SaveRepository,
): Promise<Blob> {
  const snapshot = await repository.loadLatest();
  if (!snapshot) throw new Error('No save exists to export');
  return new Blob(
    [
      JSON.stringify({
        format: 'archipelago-ledger-backup',
        version: 1,
        checksum: await sha256(snapshot),
        snapshot,
      }),
    ],
    { type: 'application/json' },
  );
}

export async function importBackup(
  blob: Blob,
  repository: SaveRepository,
): Promise<WorldState> {
  const envelope = BackupEnvelopeSchema.parse(
    JSON.parse(await blob.text()) as unknown,
  );
  const snapshot = parseSnapshot(envelope.snapshot);
  if ((await sha256(snapshot)) !== envelope.checksum) {
    throw new Error('Backup checksum mismatch');
  }
  await repository.saveAutosave(snapshot);
  return snapshot;
}
```

- [ ] **Step 6: Verify autosave rotation and recovery**

Run:

```bash
rtk pnpm test apps/web/src/persistence/save-repository.test.ts
rtk pnpm typecheck
```

Expected: all three persistence tests pass and TypeScript exits `0`.

- [ ] **Step 7: Commit persistence**

Run:

```bash
rtk git add apps/web/src/persistence
rtk git commit -m "feat: add atomic local save recovery"
```

Expected: a focused persistence commit.

### Task 12: Connect React to the Worker and Build the Responsive Shell

**Files:**

- Create: `apps/web/src/game/simulation-client.ts`
- Create: `apps/web/src/game/game-controller.ts`
- Create: `apps/web/src/game/game-context.tsx`
- Create: `apps/web/src/app/Navigation.tsx`
- Modify: `apps/web/src/app/App.tsx`
- Modify: `apps/web/src/app/App.test.tsx`
- Modify: `apps/web/src/main.tsx`
- Create: `apps/web/src/screens/MapScreen.tsx`
- Create: `apps/web/src/screens/PortScreen.tsx`
- Create: `apps/web/src/screens/FleetScreen.tsx`
- Create: `apps/web/src/screens/LedgerScreen.tsx`
- Create: `apps/web/src/screens/JournalScreen.tsx`
- Create: `apps/web/src/styles/tokens.css`
- Create: `apps/web/src/styles/app.css`

- [ ] **Step 1: Write the failing shell navigation test**

Replace `apps/web/src/app/App.test.tsx` with:

```tsx
// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';

const actions = {
  command: vi.fn(),
  quoteTrade: vi.fn(),
  exportBackup: vi.fn(),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};

describe('App shell', () => {
  it('moves between five fully labeled destinations', async () => {
    const user = userEvent.setup();
    render(<App view={toGameView(createWorld(42))} actions={actions} />);

    expect(
      screen.getByRole('heading', { name: 'Regional map' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Fleet' }));
    expect(
      screen.getByRole('heading', { name: 'Fleet' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Ledger' }));
    expect(
      screen.getByRole('heading', { name: 'Ledger' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Journal' }));
    expect(
      screen.getByRole('heading', { name: 'Journal' }),
    ).toBeVisible();
  });
});
```

- [ ] **Step 2: Run the shell test to verify it fails**

Run:

```bash
rtk pnpm test apps/web/src/app/App.test.tsx
```

Expected: FAIL because `App` does not accept worker-backed view state or render navigation.

- [ ] **Step 3: Implement the typed worker client**

Create `apps/web/src/game/simulation-client.ts`:

```ts
import type {
  GameCommand,
  GameView,
  TradeIntent,
  TradeQuote,
  WorkerRequest,
  WorkerResponse,
  WorldState,
} from '@archipelago/simulation';
import SimulationWorker from '../simulation.worker?worker';

type Listener = () => void;

export interface WorkerLike {
  postMessage(message: WorkerRequest): void;
  addEventListener(
    type: 'message',
    listener: (event: MessageEvent<WorkerResponse>) => void,
  ): void;
  removeEventListener(
    type: 'message',
    listener: (event: MessageEvent<WorkerResponse>) => void,
  ): void;
  terminate(): void;
}

export class SimulationClient {
  private readonly pending = new Map<
    string,
    {
      resolve: (response: WorkerResponse) => void;
      reject: (error: Error) => void;
    }
  >();
  private readonly listeners = new Set<Listener>();
  private view: GameView | null = null;
  private requestSequence = 0;

  constructor(private readonly worker: WorkerLike) {
    worker.addEventListener('message', this.onMessage);
  }

  getView = (): GameView | null => this.view;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async initialize(seed: number, snapshot: WorldState | null): Promise<void> {
    const request: WorkerRequest =
      snapshot === null
        ? {
            requestId: this.nextRequestId(),
            type: 'INITIALIZE',
            seed,
          }
        : {
            requestId: this.nextRequestId(),
            type: 'INITIALIZE',
            snapshot,
          };
    const response = await this.send(request);
    if (response.type !== 'READY') throw new Error('Expected READY response');
  }

  async command(command: GameCommand): Promise<void> {
    const response = await this.send({
      requestId: this.nextRequestId(),
      type: 'COMMAND',
      command,
    });
    if (response.type !== 'PATCH') throw new Error('Expected PATCH response');
  }

  async quoteTrade(intent: TradeIntent): Promise<TradeQuote> {
    const response = await this.send({
      requestId: this.nextRequestId(),
      type: 'QUOTE_TRADE',
      intent,
    });
    if (response.type !== 'TRADE_QUOTE') {
      throw new Error('Expected TRADE_QUOTE response');
    }
    return response.quote;
  }

  async snapshot(): Promise<WorldState> {
    const response = await this.send({
      requestId: this.nextRequestId(),
      type: 'SNAPSHOT',
    });
    if (response.type !== 'SNAPSHOT') {
      throw new Error('Expected SNAPSHOT response');
    }
    return response.snapshot;
  }

  destroy(): void {
    this.worker.removeEventListener('message', this.onMessage);
    this.worker.terminate();
    for (const pending of this.pending.values()) {
      pending.reject(new Error('Simulation client destroyed'));
    }
    this.pending.clear();
  }

  private readonly onMessage = (
    event: MessageEvent<WorkerResponse>,
  ): void => {
    const response = event.data;
    if (response.type === 'READY') {
      this.view = response.view;
      this.emit();
    } else if (response.type === 'PATCH') {
      if (!this.view) throw new Error('Patch received before READY');
      this.view = {
        ...this.view,
        ...response.patch.changed,
        revision: response.patch.revision,
      };
      this.emit();
    }

    const pending = this.pending.get(response.requestId);
    if (!pending) return;
    this.pending.delete(response.requestId);
    if (response.type === 'ERROR') {
      pending.reject(new Error(`${response.code}: ${response.message}`));
    } else {
      pending.resolve(response);
    }
  };

  private emit(): void {
    for (const listener of this.listeners) listener();
  }

  private nextRequestId(): string {
    this.requestSequence += 1;
    return `request-${this.requestSequence}`;
  }

  private send(request: WorkerRequest): Promise<WorkerResponse> {
    return new Promise((resolve, reject) => {
      this.pending.set(request.requestId, { resolve, reject });
      this.worker.postMessage(request);
    });
  }
}

export const createBrowserSimulationClient = (): SimulationClient =>
  new SimulationClient(new SimulationWorker());
```

- [ ] **Step 4: Orchestrate resume, commands, autosaves, and backups**

Create `apps/web/src/game/game-controller.ts`:

```ts
import type {
  GameCommand,
  GameView,
  TradeIntent,
  TradeQuote,
} from '@archipelago/simulation';
import { exportLatestBackup, importBackup } from '../persistence/backup';
import { SaveRepository } from '../persistence/save-repository';
import { SimulationClient } from './simulation-client';

export class GameController {
  private initialization: Promise<void> | null = null;

  constructor(
    private readonly client: SimulationClient,
    private readonly saves: SaveRepository,
  ) {}

  getView = (): GameView | null => this.client.getView();
  subscribe = (listener: () => void): (() => void) =>
    this.client.subscribe(listener);

  initialize(seed = 1): Promise<void> {
    this.initialization ??= this.initializeOnce(seed);
    return this.initialization;
  }

  private async initializeOnce(seed: number): Promise<void> {
    const snapshot = await this.saves.loadLatest();
    await this.client.initialize(seed, snapshot);
    const stable = await this.client.snapshot();
    if (snapshot === null) await this.saves.saveAutosave(stable);
    await this.saves.saveSuspend(stable);
  }

  async command(command: GameCommand): Promise<void> {
    await this.client.command(command);
    const snapshot = await this.client.snapshot();
    await this.saves.saveAutosave(snapshot);
    await this.saves.saveSuspend(snapshot);
  }

  async startNewGame(seed = 1): Promise<void> {
    await this.saves.clearAll();
    await this.client.initialize(seed, null);
    const snapshot = await this.client.snapshot();
    await this.saves.saveAutosave(snapshot);
    await this.saves.saveSuspend(snapshot);
  }

  quoteTrade(intent: TradeIntent): Promise<TradeQuote> {
    return this.client.quoteTrade(intent);
  }

  exportBackup(): Promise<Blob> {
    return exportLatestBackup(this.saves);
  }

  async importBackup(blob: Blob): Promise<void> {
    const snapshot = await importBackup(blob, this.saves);
    await this.client.initialize(snapshot.seed, snapshot);
  }

  destroy(): void {
    this.client.destroy();
  }
}
```

- [ ] **Step 5: Expose stable React context state and actions**

Create `apps/web/src/game/game-context.tsx`:

```tsx
import type {
  GameCommand,
  GameView,
  TradeIntent,
  TradeQuote,
} from '@archipelago/simulation';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { GameController } from './game-controller';

export interface GameActions {
  command(command: GameCommand): Promise<void>;
  quoteTrade(intent: TradeIntent): Promise<TradeQuote>;
  exportBackup(): Promise<Blob>;
  importBackup(blob: Blob): Promise<void>;
  startNewGame(): Promise<void>;
}

interface GameContextValue {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  view: GameView | null;
  actions: GameActions;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({
  controller,
  children,
}: {
  controller: GameController;
  children: ReactNode;
}) {
  const [status, setStatus] =
    useState<GameContextValue['status']>('loading');
  const [error, setError] = useState<string | null>(null);
  const view = useSyncExternalStore(
    controller.subscribe,
    controller.getView,
    controller.getView,
  );

  useEffect(() => {
    let active = true;
    void controller
      .initialize()
      .then(() => {
        if (active) setStatus('ready');
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : 'Startup failed');
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [controller]);

  const actions = useMemo<GameActions>(
    () => ({
      command: (command) => controller.command(command),
      quoteTrade: (intent) => controller.quoteTrade(intent),
      exportBackup: () => controller.exportBackup(),
      importBackup: async (blob) => {
        setStatus('loading');
        try {
          await controller.importBackup(blob);
          setError(null);
          setStatus('ready');
        } catch (reason) {
          setError(
            reason instanceof Error ? reason.message : 'Import failed',
          );
          setStatus('error');
        }
      },
      startNewGame: async () => {
        setStatus('loading');
        try {
          await controller.startNewGame();
          setError(null);
          setStatus('ready');
        } catch (reason) {
          setError(
            reason instanceof Error ? reason.message : 'Reset failed',
          );
          setStatus('error');
        }
      },
    }),
    [controller],
  );

  return (
    <GameContext.Provider value={{ status, error, view, actions }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame requires GameProvider');
  return value;
}
```

- [ ] **Step 6: Build the five-destination shell and read-only screens**

Create `apps/web/src/app/Navigation.tsx`:

```tsx
export type ScreenId = 'map' | 'port' | 'fleet' | 'ledger' | 'journal';

const destinations: { id: ScreenId; label: string }[] = [
  { id: 'map', label: 'Map' },
  { id: 'port', label: 'Port' },
  { id: 'fleet', label: 'Fleet' },
  { id: 'ledger', label: 'Ledger' },
  { id: 'journal', label: 'Journal' },
];

export function Navigation({
  active,
  onChange,
}: {
  active: ScreenId;
  onChange: (screen: ScreenId) => void;
}) {
  return (
    <nav aria-label="Primary">
      <ul className="primary-nav">
        {destinations.map((destination) => (
          <li key={destination.id}>
            <button
              type="button"
              aria-current={active === destination.id ? 'page' : undefined}
              onClick={() => onChange(destination.id)}
            >
              {destination.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
```

Create `apps/web/src/screens/MapScreen.tsx`:

```tsx
import { PORTS_BY_ID } from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';

export function MapScreen({ view }: { view: GameView }) {
  return (
    <section aria-labelledby="map-heading">
      <h2 id="map-heading">Regional map</h2>
      <p>Known ports</p>
      <ul>
        {view.discoveredPortIds.map((portId) => (
          <li key={portId}>{PORTS_BY_ID[portId].name}</li>
        ))}
      </ul>
    </section>
  );
}
```

Create `apps/web/src/screens/PortScreen.tsx`:

```tsx
import {
  GOODS,
  PORTS_BY_ID,
} from '@archipelago/content';
import {
  priceAtStock,
  type GameCommand,
  type GameView,
} from '@archipelago/simulation';

export function PortScreen({ view }: { view: GameView }) {
  if (view.location.kind !== 'docked') {
    return (
      <section aria-labelledby="port-heading">
        <h2 id="port-heading">At sea</h2>
        <p>Advance to the next arrival to use port services.</p>
      </section>
    );
  }
  const portId = view.location.portId;
  const market = view.markets[portId];
  if (!market) throw new Error(`Missing known market ${portId}`);

  return (
    <section aria-labelledby="port-heading">
      <h2 id="port-heading">{PORTS_BY_ID[portId].name}</h2>
      <table>
        <caption>Current market</caption>
        <thead>
          <tr>
            <th scope="col">Good</th>
            <th scope="col">Stock</th>
            <th scope="col">Buy</th>
            <th scope="col">Sell</th>
          </tr>
        </thead>
        <tbody>
          {GOODS.map((good) => (
            <tr key={good.id}>
              <th scope="row">{good.name}</th>
              <td>{market.stock[good.id]}</td>
              <td>{priceAtStock(good.id, market.stock[good.id], 'buy')}</td>
              <td>{priceAtStock(good.id, market.stock[good.id], 'sell')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
```

Create `apps/web/src/screens/FleetScreen.tsx`:

```tsx
import {
  GOODS_BY_ID,
  SHIP_CLASSES_BY_ID,
} from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';

export function FleetScreen({ view }: { view: GameView }) {
  const ship = SHIP_CLASSES_BY_ID[view.player.ship.classId];
  const cargo = Object.entries(view.player.cargo).filter(
    ([, position]) => position.quantity > 0,
  );
  return (
    <section aria-labelledby="fleet-heading">
      <h2 id="fleet-heading">Fleet</h2>
      <h3>{view.player.ship.name}</h3>
      <p>{ship.name}</p>
      <p>Cargo capacity: {ship.cargoCapacity}</p>
      {cargo.length === 0 ? (
        <p>Cargo hold is empty.</p>
      ) : (
        <ul>
          {cargo.map(([goodId, position]) => (
            <li key={goodId}>
              {GOODS_BY_ID[goodId as keyof typeof GOODS_BY_ID].name}:{' '}
              {position.quantity} at average {position.averageCost}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
```

Create `apps/web/src/screens/LedgerScreen.tsx`:

```tsx
import { GOODS_BY_ID } from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';

export function LedgerScreen({ view }: { view: GameView }) {
  return (
    <section aria-labelledby="ledger-heading">
      <h2 id="ledger-heading">Ledger</h2>
      <p>Cash: {view.player.money} crowns</p>
      {view.ledger.length === 0 ? (
        <p>No transactions recorded.</p>
      ) : (
        <ol reversed>
          {[...view.ledger].reverse().map((entry) => (
            <li key={entry.id}>
              {entry.side} {entry.quantity}{' '}
              {GOODS_BY_ID[entry.goodId].name} for {entry.total}; realized{' '}
              {entry.realizedProfit}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
```

Create `apps/web/src/screens/JournalScreen.tsx`:

```tsx
import type { GameView } from '@archipelago/simulation';
import type { GameActions } from '../game/game-context';

export function JournalScreen({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
  async function downloadBackup(): Promise<void> {
    const blob = await actions.exportBackup();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `archipelago-ledger-r${view.revision}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section aria-labelledby="journal-heading">
      <h2 id="journal-heading">Journal</h2>
      <ol reversed>
        {[...view.journal].reverse().map((entry) => (
          <li key={entry.id} data-level={entry.level}>
            Hour {entry.hour}: {entry.message}
          </li>
        ))}
      </ol>
      <h3>Backup</h3>
      <button type="button" onClick={() => void downloadBackup()}>
        Export latest save
      </button>
      <label>
        Import a backup
        <input
          type="file"
          accept="application/json,.json"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void actions.importBackup(file);
          }}
        />
      </label>
    </section>
  );
}
```

Replace `apps/web/src/app/App.tsx` with:

```tsx
import type { GameView } from '@archipelago/simulation';
import { useState } from 'react';
import type { GameActions } from '../game/game-context';
import { FleetScreen } from '../screens/FleetScreen';
import { JournalScreen } from '../screens/JournalScreen';
import { LedgerScreen } from '../screens/LedgerScreen';
import { MapScreen } from '../screens/MapScreen';
import { PortScreen } from '../screens/PortScreen';
import { Navigation, type ScreenId } from './Navigation';

export function App({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
  const [screen, setScreen] = useState<ScreenId>('map');
  const content = {
    map: <MapScreen view={view} />,
    port: <PortScreen view={view} />,
    fleet: <FleetScreen view={view} />,
    ledger: <LedgerScreen view={view} />,
    journal: <JournalScreen view={view} actions={actions} />,
  } satisfies Record<ScreenId, React.ReactNode>;

  return (
    <div className="app-shell">
      <header className="status-bar">
        <div>
          <h1>Archipelago Ledger</h1>
          <p>Day {Math.floor(view.nowHour / 24) + 1}</p>
        </div>
        <strong>{view.player.money} crowns</strong>
      </header>
      <main className="screen">{content[screen]}</main>
      <Navigation active={screen} onChange={setScreen} />
      <span className="visually-hidden" data-actions-ready={Boolean(actions)}>
        Game actions ready
      </span>
    </div>
  );
}
```

- [ ] **Step 7: Add startup/recovery handling and instantiate the controller**

Replace `apps/web/src/main.tsx` with:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { GameController } from './game/game-controller';
import { GameProvider, useGame } from './game/game-context';
import { createBrowserSimulationClient } from './game/simulation-client';
import { createGameDatabase } from './persistence/database';
import { SaveRepository } from './persistence/save-repository';
import './styles/tokens.css';
import './styles/app.css';

const database = createGameDatabase();
const controller = new GameController(
  createBrowserSimulationClient(),
  new SaveRepository(database),
);
window.addEventListener('pagehide', () => controller.destroy(), {
  once: true,
});
if (import.meta.hot) {
  import.meta.hot.dispose(() => controller.destroy());
}

function GameRoot() {
  const { status, error, view, actions } = useGame();
  if (status === 'error') {
    return (
      <main>
        <h1>Save recovery needed</h1>
        <p role="alert">{error}</p>
        <button type="button" onClick={() => void actions.startNewGame()}>
          Start a new local game
        </button>
        <label>
          Import a backup
          <input
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) void actions.importBackup(file);
            }}
          />
        </label>
      </main>
    );
  }
  if (status === 'loading' || !view) {
    return <main aria-busy="true">Loading your latest safe harbor…</main>;
  }
  return <App view={view} actions={actions} />;
}

const root = document.querySelector<HTMLDivElement>('#root');
if (!root) throw new Error('Missing #root application element');

createRoot(root).render(
  <StrictMode>
    <GameProvider controller={controller}>
      <GameRoot />
    </GameProvider>
  </StrictMode>,
);
```

- [ ] **Step 8: Add semantic responsive tokens and layouts**

Create `apps/web/src/styles/tokens.css`:

```css
:root {
  color-scheme: dark;
  --color-sea-950: #071722;
  --color-sea-900: #10283b;
  --color-sea-700: #1f5167;
  --color-foam: #d8f0e8;
  --color-parchment: #f4d9a6;
  --color-coral: #e16f5c;
  --color-brass: #d6a84f;
  --color-focus: #7ee7ff;
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --radius: 0.5rem;
  --touch-target: 3rem;
  font-family:
    Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
    'Segoe UI', sans-serif;
  background: var(--color-sea-950);
  color: var(--color-foam);
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 20rem;
  min-height: 100dvh;
  background:
    linear-gradient(#071722dd, #071722f5),
    radial-gradient(circle at 20% 10%, #1f5167 0, transparent 48%);
}

button,
input,
select {
  min-height: var(--touch-target);
  font: inherit;
}

button:focus-visible,
input:focus-visible,
select:focus-visible {
  outline: 0.2rem solid var(--color-focus);
  outline-offset: 0.15rem;
}

@media (prefers-contrast: more) {
  :root {
    --color-foam: #ffffff;
    --color-parchment: #ffe7b8;
    --color-focus: #ffffff;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}
```

Create `apps/web/src/styles/app.css`:

```css
.app-shell {
  display: grid;
  grid-template-rows: auto 1fr auto;
  min-height: 100dvh;
}

.status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: max(var(--space-3), env(safe-area-inset-top)) var(--space-4)
    var(--space-3);
  background: var(--color-sea-900);
  border-bottom: 1px solid var(--color-sea-700);
}

.status-bar h1,
.status-bar p {
  margin: 0;
}

.status-bar h1 {
  color: var(--color-parchment);
  font-size: clamp(1rem, 4vw, 1.35rem);
}

.screen {
  width: min(100%, 75rem);
  margin-inline: auto;
  padding: var(--space-4);
  overflow: auto;
}

.primary-nav {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  margin: 0;
  padding: var(--space-2) var(--space-2)
    max(var(--space-2), env(safe-area-inset-bottom));
  list-style: none;
  background: var(--color-sea-900);
  border-top: 1px solid var(--color-sea-700);
}

.primary-nav button {
  width: 100%;
  color: var(--color-foam);
  background: transparent;
  border: 0;
  border-radius: var(--radius);
}

.primary-nav button[aria-current='page'] {
  color: var(--color-sea-950);
  background: var(--color-brass);
  font-weight: 700;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: var(--space-2);
  text-align: left;
  border-bottom: 1px solid var(--color-sea-700);
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

@media (min-width: 50rem) {
  .app-shell {
    grid-template-columns: 11rem 1fr;
    grid-template-rows: auto 1fr;
  }

  .status-bar {
    grid-column: 1 / -1;
  }

  .primary-nav {
    grid-row: 2;
    grid-template-columns: 1fr;
    align-content: start;
    border-top: 0;
    border-right: 1px solid var(--color-sea-700);
  }
}
```

- [ ] **Step 9: Verify the worker-backed shell**

Run:

```bash
rtk pnpm test apps/web/src/app/App.test.tsx
rtk pnpm test
rtk pnpm lint
rtk pnpm typecheck
rtk pnpm build
```

Expected: the five-destination test passes; all unit tests, lint, typecheck, and build exit `0`.

- [ ] **Step 10: Commit the application shell**

Run:

```bash
rtk git add apps/web/src
rtk git commit -m "feat: connect responsive shell to simulation worker"
```

Expected: a focused client/controller/shell commit.

### Task 13: Make Port Trading, Contracts, and Ship Progression Playable

**Files:**

- Create: `apps/web/src/trade/TradeSheet.tsx`
- Test: `apps/web/src/trade/TradeSheet.test.tsx`
- Modify: `apps/web/src/screens/PortScreen.tsx`
- Modify: `apps/web/src/app/App.tsx`
- Modify: `apps/web/src/styles/app.css`

- [ ] **Step 1: Write the failing quoted-trade interaction test**

Create `apps/web/src/trade/TradeSheet.test.tsx`:

```tsx
// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TradeSheet } from './TradeSheet';

describe('TradeSheet', () => {
  it('shows a complete marginal quote before confirmation', async () => {
    const user = userEvent.setup();
    const quoteTrade = vi.fn().mockResolvedValue({
      intent: { goodId: 'grain', side: 'buy', quantity: 2 },
      portId: 'azurehaven',
      unitPrices: [10, 11],
      firstUnitPrice: 10,
      lastUnitPrice: 11,
      total: 21,
      slippagePercent: 10,
      capacityAfter: 2,
      averageCostAfter: 11,
      warning: 'Price changes 10% across this order',
    });
    const command = vi.fn().mockResolvedValue(undefined);

    render(
      <TradeSheet
        goodId="grain"
        side="buy"
        onClose={vi.fn()}
        actions={{
          command,
          quoteTrade,
          exportBackup: vi.fn(),
          importBackup: vi.fn(),
          startNewGame: vi.fn(),
        }}
      />,
    );

    await user.clear(screen.getByRole('spinbutton', { name: 'Quantity' }));
    await user.type(
      screen.getByRole('spinbutton', { name: 'Quantity' }),
      '2',
    );

    expect(await screen.findByText('Total: 21 crowns')).toBeVisible();
    expect(
      screen.getByText('First unit 10; last unit 11'),
    ).toBeVisible();
    expect(
      screen.getByText('Price changes 10% across this order'),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Confirm purchase' }));
    expect(command).toHaveBeenCalledWith({
      type: 'TRADE',
      intent: { goodId: 'grain', side: 'buy', quantity: 2 },
    });
  });
});
```

- [ ] **Step 2: Run the trade-sheet test to verify it fails**

Run:

```bash
rtk pnpm test apps/web/src/trade/TradeSheet.test.tsx
```

Expected: FAIL because `TradeSheet` does not exist.

- [ ] **Step 3: Implement an accessible quote-before-confirmation dialog**

Create `apps/web/src/trade/TradeSheet.tsx`:

```tsx
import { GOODS_BY_ID, type GoodId } from '@archipelago/content';
import type { TradeQuote } from '@archipelago/simulation';
import {
  useEffect,
  useId,
  useState,
  type FormEvent,
} from 'react';
import type { GameActions } from '../game/game-context';

export function TradeSheet({
  goodId,
  side,
  actions,
  onClose,
}: {
  goodId: GoodId;
  side: 'buy' | 'sell';
  actions: GameActions;
  onClose: () => void;
}) {
  const headingId = useId();
  const [quantityInput, setQuantityInput] = useState('1');
  const [quote, setQuote] = useState<TradeQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const quantity = Number.parseInt(quantityInput, 10);

  useEffect(() => {
    let active = true;
    setQuote(null);
    setError(null);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError('Quantity must be a positive whole number');
      return;
    }
    void actions
      .quoteTrade({ goodId, side, quantity })
      .then((nextQuote) => {
        if (active) setQuote(nextQuote);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Quote failed');
        }
      });
    return () => {
      active = false;
    };
  }, [actions, goodId, quantity, side]);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!quote) return;
    setSubmitting(true);
    setError(null);
    try {
      await actions.command({
        type: 'TRADE',
        intent: { goodId, side, quantity },
      });
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Trade failed');
      setSubmitting(false);
    }
  }

  return (
    <dialog open aria-labelledby={headingId} className="trade-sheet">
      <form onSubmit={(event) => void submit(event)}>
        <h2 id={headingId}>
          {side === 'buy' ? 'Buy' : 'Sell'} {GOODS_BY_ID[goodId].name}
        </h2>
        <label>
          Quantity
          <input
            type="number"
            min="1"
            step="1"
            value={quantityInput}
            onChange={(event) => setQuantityInput(event.currentTarget.value)}
          />
        </label>
        {error ? <p role="alert">{error}</p> : null}
        {!error && !quote ? <p aria-live="polite">Calculating quote…</p> : null}
        {quote ? (
          <div aria-live="polite" className="quote">
            <p>Total: {quote.total} crowns</p>
            <p>
              First unit {quote.firstUnitPrice}; last unit{' '}
              {quote.lastUnitPrice}
            </p>
            <p>Cargo used after trade: {quote.capacityAfter}</p>
            <p>Average held cost after trade: {quote.averageCostAfter}</p>
            {quote.warning ? (
              <p className="warning">{quote.warning}</p>
            ) : null}
          </div>
        ) : null}
        <div className="sticky-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={!quote || submitting}>
            {side === 'buy' ? 'Confirm purchase' : 'Confirm sale'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
```

- [ ] **Step 4: Expose market, contract, and shipyard commands at the port**

Replace `apps/web/src/screens/PortScreen.tsx` with:

```tsx
import {
  GOODS,
  PORTS_BY_ID,
  SHIP_CLASSES,
  SHIP_CLASSES_BY_ID,
  type GoodId,
} from '@archipelago/content';
import {
  priceAtStock,
  type GameView,
} from '@archipelago/simulation';
import { useState } from 'react';
import type { GameActions } from '../game/game-context';
import { TradeSheet } from '../trade/TradeSheet';

interface SelectedTrade {
  goodId: GoodId;
  side: 'buy' | 'sell';
}

export function PortScreen({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
  const [selectedTrade, setSelectedTrade] =
    useState<SelectedTrade | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function runCommand(command: GameCommand): Promise<void> {
    setActionError(null);
    try {
      await actions.command(command);
    } catch (reason) {
      setActionError(
        reason instanceof Error ? reason.message : 'Port action failed',
      );
    }
  }

  if (view.location.kind !== 'docked') {
    return (
      <section aria-labelledby="port-heading">
        <h2 id="port-heading">At sea</h2>
        <p>Advance to the next arrival to use port services.</p>
      </section>
    );
  }

  const portId = view.location.portId;
  const market = view.markets[portId];
  if (!market) throw new Error(`Missing known market ${portId}`);
  const localContracts = view.contracts.filter(
    (contract) =>
      (contract.status === 'offered' &&
        contract.sourcePortId === portId) ||
      (contract.status === 'accepted' &&
        contract.destinationPortId === portId),
  );
  const currentShip = SHIP_CLASSES_BY_ID[view.player.ship.classId];

  return (
    <section aria-labelledby="port-heading">
      <h2 id="port-heading">{PORTS_BY_ID[portId].name}</h2>
      {actionError ? <p role="alert">{actionError}</p> : null}

      <div className="table-scroll">
        <table>
          <caption>Current market</caption>
          <thead>
            <tr>
              <th scope="col">Good</th>
              <th scope="col">Stock</th>
              <th scope="col">Buy</th>
              <th scope="col">Sell</th>
              <th scope="col">Trade</th>
            </tr>
          </thead>
          <tbody>
            {GOODS.map((good) => (
              <tr key={good.id}>
                <th scope="row">{good.name}</th>
                <td>{market.stock[good.id]}</td>
                <td>
                  {priceAtStock(good.id, market.stock[good.id], 'buy')}
                </td>
                <td>
                  {priceAtStock(good.id, market.stock[good.id], 'sell')}
                </td>
                <td className="button-pair">
                  <button
                    type="button"
                    aria-label={`Buy ${good.name}`}
                    onClick={() =>
                      setSelectedTrade({ goodId: good.id, side: 'buy' })
                    }
                  >
                    Buy
                  </button>
                  <button
                    type="button"
                    aria-label={`Sell ${good.name}`}
                    disabled={view.player.cargo[good.id].quantity === 0}
                    onClick={() =>
                      setSelectedTrade({ goodId: good.id, side: 'sell' })
                    }
                  >
                    Sell
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section aria-labelledby="contracts-heading">
        <h3 id="contracts-heading">Contract board</h3>
        {localContracts.length === 0 ? (
          <p>No actionable contracts at this port.</p>
        ) : (
          <ul className="cards">
            {localContracts.map((contract) => (
              <li key={contract.id}>
                <p>
                  Deliver {contract.quantity} {contract.goodId} from{' '}
                  {PORTS_BY_ID[contract.sourcePortId].name} to{' '}
                  {PORTS_BY_ID[contract.destinationPortId].name} by hour{' '}
                  {contract.deadlineHour}.
                </p>
                <p>Reward: {contract.reward} crowns</p>
                <button
                  type="button"
                  disabled={
                    contract.status === 'accepted' &&
                    view.player.cargo[contract.goodId].quantity <
                      contract.quantity
                  }
                  onClick={() =>
                    void runCommand(
                      contract.status === 'offered'
                        ? {
                            type: 'ACCEPT_CONTRACT',
                            contractId: contract.id,
                          }
                        : {
                            type: 'COMPLETE_CONTRACT',
                            contractId: contract.id,
                          },
                    )
                  }
                >
                  {contract.status === 'offered'
                    ? 'Accept contract'
                    : 'Complete contract'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="shipyard-heading">
        <h3 id="shipyard-heading">Shipyard</h3>
        <p>
          Current vessel: {currentShip.name}, capacity{' '}
          {currentShip.cargoCapacity}.
        </p>
        <ul className="cards">
          {SHIP_CLASSES.filter(
            (shipClass) => shipClass.id !== currentShip.id,
          ).map((shipClass) => {
            const tradeIn = Math.floor(currentShip.purchasePrice / 2);
            const total = Math.max(
              0,
              shipClass.purchasePrice - tradeIn,
            );
            return (
              <li key={shipClass.id}>
                <p>
                  {shipClass.name}: {shipClass.cargoCapacity} cargo,{' '}
                  {shipClass.speedRating} speed.
                </p>
                <button
                  type="button"
                  disabled={view.player.money < total}
                  onClick={() =>
                    void runCommand({
                      type: 'BUY_SHIP',
                      classId: shipClass.id,
                    })
                  }
                >
                  Buy {shipClass.name} for {total}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {selectedTrade ? (
        <TradeSheet
          {...selectedTrade}
          actions={actions}
          onClose={() => setSelectedTrade(null)}
        />
      ) : null}
    </section>
  );
}
```

In `apps/web/src/app/App.tsx`, replace the `port` entry with:

```tsx
    port: <PortScreen view={view} actions={actions} />,
```

- [ ] **Step 5: Style the focused mobile interaction**

Append to `apps/web/src/styles/app.css`:

```css
.table-scroll {
  overflow-x: auto;
}

.button-pair {
  display: flex;
  gap: var(--space-2);
}

.cards {
  display: grid;
  gap: var(--space-3);
  padding: 0;
  list-style: none;
}

.cards > li,
.quote {
  padding: var(--space-3);
  background: var(--color-sea-900);
  border: 1px solid var(--color-sea-700);
  border-radius: var(--radius);
}

.trade-sheet {
  width: min(100% - 1rem, 32rem);
  max-height: calc(100dvh - 1rem);
  margin: auto auto 0;
  padding: var(--space-4);
  color: var(--color-foam);
  background: var(--color-sea-900);
  border: 1px solid var(--color-brass);
  border-radius: var(--radius) var(--radius) 0 0;
}

.trade-sheet::backdrop {
  background: #000a;
}

.trade-sheet label {
  display: grid;
  gap: var(--space-2);
}

.trade-sheet input {
  width: 100%;
}

.sticky-actions {
  position: sticky;
  bottom: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
  padding-top: var(--space-3);
  background: var(--color-sea-900);
}

.warning,
[role='alert'] {
  color: var(--color-parchment);
  border-left: 0.25rem solid var(--color-coral);
  padding-left: var(--space-2);
}

@media (min-width: 50rem) {
  .cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .trade-sheet {
    margin: auto;
    border-radius: var(--radius);
  }
}
```

- [ ] **Step 6: Verify the complete port interaction**

Run:

```bash
rtk pnpm test apps/web/src/trade/TradeSheet.test.tsx
rtk pnpm test apps/web/src/app/App.test.tsx
rtk pnpm lint
rtk pnpm typecheck
rtk pnpm build
```

Expected: trade-sheet and shell tests pass; lint, typecheck, and build exit `0`.

- [ ] **Step 7: Commit playable port actions**

Run:

```bash
rtk git add apps/web/src
rtk git commit -m "feat: add playable port trade and progression"
```

Expected: a focused port-interaction commit.

### Task 14: Render the PixiJS Map and Make Travel Playable

**Files:**

- Create: `apps/web/src/map/create-map-scene.ts`
- Test: `apps/web/src/screens/MapScreen.test.tsx`
- Modify: `packages/simulation/src/protocol.ts`
- Modify: `packages/simulation/src/session.ts`
- Modify: `apps/web/src/game/simulation-client.ts`
- Modify: `apps/web/src/game/game-controller.ts`
- Modify: `apps/web/src/game/game-context.tsx`
- Modify: `apps/web/src/screens/MapScreen.tsx`
- Modify: `apps/web/src/app/App.tsx`
- Modify: `apps/web/src/styles/app.css`

- [ ] **Step 1: Add voyage quotes to the worker protocol**

In `packages/simulation/src/protocol.ts`, import `VoyageQuote`:

```ts
import type { VoyageQuote } from './travel';
```

Add this member to `WorkerRequestSchema`:

```ts
  z.object({
    requestId: z.string().min(1),
    type: z.literal('QUOTE_VOYAGE'),
    destination: z.enum(PORT_IDS),
  }),
```

Add this member to `WorkerResponse`:

```ts
  | { requestId: string; type: 'VOYAGE_QUOTE'; quote: VoyageQuote }
```

In `packages/simulation/src/session.ts`, import `quoteVoyage`:

```ts
import { quoteVoyage } from './travel';
```

Add this branch immediately after the `QUOTE_TRADE` branch:

```ts
      if (request.type === 'QUOTE_VOYAGE') {
        return {
          requestId: request.requestId,
          type: 'VOYAGE_QUOTE',
          quote: quoteVoyage(this.state, request.destination),
        };
      }
```

- [ ] **Step 2: Expose voyage quotes through the client and context**

In `apps/web/src/game/simulation-client.ts`, import `PortId` and `VoyageQuote`:

```ts
import type { PortId } from '@archipelago/content';
import type { VoyageQuote } from '@archipelago/simulation';
```

Add this method to `SimulationClient`:

```ts
  async quoteVoyage(destination: PortId): Promise<VoyageQuote> {
    const response = await this.send({
      requestId: this.nextRequestId(),
      type: 'QUOTE_VOYAGE',
      destination,
    });
    if (response.type !== 'VOYAGE_QUOTE') {
      throw new Error('Expected VOYAGE_QUOTE response');
    }
    return response.quote;
  }
```

In `apps/web/src/game/game-controller.ts`, import `PortId` and `VoyageQuote`, then add:

```ts
  quoteVoyage(destination: PortId): Promise<VoyageQuote> {
    return this.client.quoteVoyage(destination);
  }
```

In `apps/web/src/game/game-context.tsx`, import `PortId` and `VoyageQuote`, add this method to `GameActions`:

```ts
  quoteVoyage(destination: PortId): Promise<VoyageQuote>;
```

Add this member to the memoized `actions` object:

```ts
      quoteVoyage: (destination) => controller.quoteVoyage(destination),
```

Update the mock `actions` objects in `apps/web/src/app/App.test.tsx` and `apps/web/src/trade/TradeSheet.test.tsx` with:

```ts
  quoteVoyage: vi.fn(),
```

- [ ] **Step 3: Write the failing travel-preview screen test**

Create `apps/web/src/screens/MapScreen.test.tsx`:

```tsx
// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MapScreen } from './MapScreen';

vi.mock('../map/create-map-scene', () => ({
  createMapScene: vi.fn().mockResolvedValue({ destroy: vi.fn() }),
}));

describe('MapScreen', () => {
  it('previews and confirms a voyage without drag-only interaction', async () => {
    const user = userEvent.setup();
    const quoteVoyage = vi.fn().mockResolvedValue({
      routeId: 'azurehaven-coral-reach',
      from: 'azurehaven',
      to: 'coral-reach',
      hours: 12,
      cost: 3,
      risk: 'low',
      discoversPort: true,
    });
    const command = vi.fn().mockResolvedValue(undefined);

    render(
      <MapScreen
        view={toGameView(createWorld(42))}
        actions={{
          command,
          quoteTrade: vi.fn(),
          quoteVoyage,
          exportBackup: vi.fn(),
          importBackup: vi.fn(),
          startNewGame: vi.fn(),
        }}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Plot route to Coral Reach' }),
    );
    expect(await screen.findByText('12 hours · 3 crowns · low risk')).toBeVisible();
    expect(screen.getByText('This voyage discovers a new port.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Depart' }));
    expect(command).toHaveBeenCalledWith({
      type: 'DEPART',
      destination: 'coral-reach',
    });
  });
});
```

- [ ] **Step 4: Run the map test to verify it fails**

Run:

```bash
rtk pnpm test apps/web/src/screens/MapScreen.test.tsx
```

Expected: FAIL because `MapScreen` has no travel preview or actions.

- [ ] **Step 5: Build an ownership-safe PixiJS 8 scene**

Create `apps/web/src/map/create-map-scene.ts`:

```ts
import {
  PORTS,
  PORTS_BY_ID,
  ROUTES,
  type PortId,
} from '@archipelago/content';
import { Application, Container, Graphics, Text } from 'pixi.js';

export interface MapScene {
  destroy(): void;
}

export async function createMapScene(
  host: HTMLElement,
  discoveredPortIds: readonly PortId[],
  onSelectPort: (portId: PortId) => void,
): Promise<MapScene> {
  const app = new Application();
  await app.init({
    antialias: false,
    autoDensity: true,
    background: '#10283b',
    resolution: Math.min(window.devicePixelRatio, 2),
    resizeTo: host,
  });
  app.canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(app.canvas);

  const world = new Container();
  app.stage.addChild(world);

  const water = new Graphics()
    .rect(0, 0, 800, 500)
    .fill({ color: 0x10283b });
  world.addChild(water);

  const routes = new Graphics();
  for (const route of ROUTES) {
    const from = PORTS_BY_ID[route.from];
    const to = PORTS_BY_ID[route.to];
    routes
      .moveTo(from.x * 800, from.y * 500)
      .lineTo(to.x * 800, to.y * 500);
  }
  routes.stroke({ color: 0x5f8c99, width: 3, alpha: 0.75 });
  world.addChild(routes);

  for (const port of PORTS) {
    const discovered = discoveredPortIds.includes(port.id);
    const marker = new Graphics()
      .circle(0, 0, discovered ? 11 : 8)
      .fill({ color: discovered ? 0xd6a84f : 0xd8f0e8 })
      .stroke({ color: 0x071722, width: 3 });
    marker.position.set(port.x * 800, port.y * 500);
    marker.eventMode = 'static';
    marker.cursor = 'pointer';
    marker.on('pointertap', () => onSelectPort(port.id));
    world.addChild(marker);

    const label = new Text({
      text: port.name,
      style: {
        fill: discovered ? '#f4d9a6' : '#d8f0e8',
        fontFamily: 'system-ui',
        fontSize: 16,
        fontWeight: '600',
      },
    });
    label.position.set(port.x * 800 + 15, port.y * 500 - 10);
    world.addChild(label);
  }

  const resize = (): void => {
    world.scale.set(app.screen.width / 800, app.screen.height / 500);
  };
  resize();
  app.renderer.on('resize', resize);

  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      app.renderer.off('resize', resize);
      app.destroy(
        { removeView: true },
        { children: true, texture: false, textureSource: false },
      );
    },
  };
}
```

- [ ] **Step 6: Implement accessible travel controls beside the canvas**

Replace `apps/web/src/screens/MapScreen.tsx` with:

```tsx
import {
  PORTS_BY_ID,
  ROUTES,
  type PortId,
} from '@archipelago/content';
import type {
  GameCommand,
  GameView,
  VoyageQuote,
} from '@archipelago/simulation';
import { useEffect, useRef, useState } from 'react';
import type { GameActions } from '../game/game-context';
import {
  createMapScene,
  type MapScene,
} from '../map/create-map-scene';

export function MapScreen({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<PortId | null>(null);
  const [quote, setQuote] = useState<VoyageQuote | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runCommand(command: GameCommand): Promise<void> {
    setError(null);
    try {
      await actions.command(command);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Voyage failed');
    }
  }

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let scene: MapScene | null = null;
    void createMapScene(host, view.discoveredPortIds, setSelected).then(
      (created) => {
        if (disposed) created.destroy();
        else scene = created;
      },
    );
    return () => {
      disposed = true;
      scene?.destroy();
    };
  }, [view.discoveredPortIds]);

  useEffect(() => {
    if (!selected || view.location.kind !== 'docked') {
      setQuote(null);
      return;
    }
    let active = true;
    setError(null);
    void actions
      .quoteVoyage(selected)
      .then((nextQuote) => {
        if (active) setQuote(nextQuote);
      })
      .catch((reason: unknown) => {
        if (active) {
          setQuote(null);
          setError(reason instanceof Error ? reason.message : 'Route failed');
        }
      });
    return () => {
      active = false;
    };
  }, [actions, selected, view.location.kind]);

  if (view.location.kind === 'at-sea') {
    const voyage = view.location.voyage;
    return (
      <section aria-labelledby="map-heading">
        <h2 id="map-heading">Regional map</h2>
        <p>
          Sailing from {PORTS_BY_ID[voyage.from].name} to{' '}
          {PORTS_BY_ID[voyage.to].name}; arrival at hour{' '}
          {voyage.arrivalHour}.
        </p>
        <button
          type="button"
          onClick={() =>
            void runCommand({ type: 'ADVANCE_TO_EVENT' })
          }
        >
          Advance to arrival
        </button>
      </section>
    );
  }

  const currentPortId = view.location.portId;
  const destinations = ROUTES.flatMap((route) => {
    if (route.from === currentPortId) return [route.to];
    if (route.to === currentPortId) return [route.from];
    return [];
  });

  return (
    <section aria-labelledby="map-heading">
      <h2 id="map-heading">Regional map</h2>
      <div ref={hostRef} className="map-canvas" />
      <div className="map-controls">
        <h3>Direct routes from {PORTS_BY_ID[currentPortId].name}</h3>
        <ul className="cards">
          {destinations.map((portId) => (
            <li key={portId}>
              <button
                type="button"
                onClick={() => setSelected(portId)}
                aria-pressed={selected === portId}
              >
                Plot route to {PORTS_BY_ID[portId].name}
              </button>
            </li>
          ))}
        </ul>
        {error ? <p role="alert">{error}</p> : null}
        {quote ? (
          <div className="route-preview">
            <p>
              {quote.hours} hours · {quote.cost} crowns · {quote.risk} risk
            </p>
            {quote.discoversPort ? (
              <p>This voyage discovers a new port.</p>
            ) : null}
            <button
              type="button"
              onClick={() =>
                void runCommand({
                  type: 'DEPART',
                  destination: quote.to,
                })
              }
            >
              Depart
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
```

In `apps/web/src/app/App.tsx`, replace the `map` entry with:

```tsx
    map: <MapScreen view={view} actions={actions} />,
```

- [ ] **Step 7: Size the map for portrait and desktop**

Append to `apps/web/src/styles/app.css`:

```css
.map-canvas {
  width: 100%;
  min-height: 18rem;
  aspect-ratio: 8 / 5;
  overflow: hidden;
  border: 1px solid var(--color-sea-700);
  border-radius: var(--radius);
  image-rendering: pixelated;
}

.map-canvas canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.map-controls,
.route-preview {
  margin-top: var(--space-4);
}

.route-preview {
  padding: var(--space-3);
  background: var(--color-sea-900);
  border-left: 0.25rem solid var(--color-brass);
}

@media (orientation: landscape) and (max-height: 35rem) {
  .map-canvas {
    min-height: 12rem;
    max-height: 60dvh;
  }
}
```

- [ ] **Step 8: Verify protocol, Pixi lifecycle, and travel UI**

Run:

```bash
rtk pnpm test packages/simulation/src/session.test.ts
rtk pnpm test apps/web/src/screens/MapScreen.test.tsx
rtk pnpm test
rtk pnpm lint
rtk pnpm typecheck
rtk pnpm build
```

Expected: protocol, map, and complete unit suites pass; lint, typecheck, and build exit `0`.

- [ ] **Step 9: Commit the playable map**

Run:

```bash
rtk git add packages/simulation apps/web/src
rtk git commit -m "feat: add accessible Pixi travel map"
```

Expected: a focused map/travel UI commit.

### Task 15: Make the Slice Installable and Offline

**Files:**

- Create: `apps/web/public/icons/app-icon.svg`
- Create: `apps/web/src/pwa.ts`
- Create: `apps/web/src/persistence/StorageStatus.tsx`
- Test: `apps/web/src/persistence/StorageStatus.test.tsx`
- Modify: `apps/web/vite.config.ts`
- Modify: `apps/web/src/main.tsx`
- Modify: `apps/web/src/screens/JournalScreen.tsx`

- [ ] **Step 1: Write the failing persistent-storage explanation test**

Create `apps/web/src/persistence/StorageStatus.test.tsx`:

```tsx
// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { StorageStatus } from './StorageStatus';

describe('StorageStatus', () => {
  it('explains browser risk and requests persistence only on user action', async () => {
    const user = userEvent.setup();
    const persisted = vi.fn().mockResolvedValue(false);
    const persist = vi.fn().mockResolvedValue(true);
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { persisted, persist },
    });

    render(<StorageStatus />);

    expect(
      await screen.findByText(/browser may clear local saves/i),
    ).toBeVisible();
    expect(persist).not.toHaveBeenCalled();
    await user.click(
      screen.getByRole('button', { name: 'Protect local saves' }),
    );
    expect(persist).toHaveBeenCalledOnce();
    expect(await screen.findByText('Local storage is protected.')).toBeVisible();
  });
});
```

- [ ] **Step 2: Run the storage test to verify it fails**

Run:

```bash
rtk pnpm test apps/web/src/persistence/StorageStatus.test.tsx
```

Expected: FAIL because `StorageStatus` does not exist.

- [ ] **Step 3: Implement plain-language persistent-storage status**

Create `apps/web/src/persistence/StorageStatus.tsx`:

```tsx
import { useEffect, useState } from 'react';

type PersistenceState = 'checking' | 'unsupported' | 'temporary' | 'protected';

export function StorageStatus() {
  const [state, setState] = useState<PersistenceState>('checking');

  useEffect(() => {
    let active = true;
    if (!navigator.storage?.persisted) {
      setState('unsupported');
      return;
    }
    void navigator.storage.persisted().then((persisted) => {
      if (active) setState(persisted ? 'protected' : 'temporary');
    });
    return () => {
      active = false;
    };
  }, []);

  async function requestPersistence(): Promise<void> {
    if (!navigator.storage?.persist) {
      setState('unsupported');
      return;
    }
    setState((await navigator.storage.persist()) ? 'protected' : 'temporary');
  }

  if (state === 'checking') {
    return <p aria-live="polite">Checking local save protection…</p>;
  }
  if (state === 'protected') {
    return <p aria-live="polite">Local storage is protected.</p>;
  }
  if (state === 'unsupported') {
    return (
      <p>
        This browser cannot promise persistent storage. Export backups from
        this device regularly.
      </p>
    );
  }
  return (
    <div>
      <p>
        This browser may clear local saves when storage is low. Protection
        reduces that risk but does not replace exported backups.
      </p>
      <button type="button" onClick={() => void requestPersistence()}>
        Protect local saves
      </button>
    </div>
  );
}
```

Import and render `StorageStatus` at the end of
`apps/web/src/screens/JournalScreen.tsx`:

```tsx
import { StorageStatus } from '../persistence/StorageStatus';
```

```tsx
      <h3>Save safety</h3>
      <StorageStatus />
```

- [ ] **Step 4: Add an original scalable application icon**

Create `apps/web/public/icons/app-icon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#10283b"/>
  <path d="M72 340c60-40 104-36 154 1 51 38 94 38 214-13v86H72z" fill="#1f5167"/>
  <path d="M250 82v236h24V82z" fill="#d6a84f"/>
  <path d="M274 100v156l124-34z" fill="#f4d9a6"/>
  <path d="M250 120v122l-105-30z" fill="#e16f5c"/>
  <path d="M124 302h270l-45 72H174z" fill="#d8f0e8"/>
  <circle cx="256" cy="256" r="208" fill="none" stroke="#d6a84f" stroke-width="20"/>
</svg>
```

- [ ] **Step 5: Configure the generated service worker and manifest**

Replace `apps/web/vite.config.ts` with:

```ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/app-icon.svg'],
      manifest: {
        name: 'Archipelago Ledger',
        short_name: 'Ledger',
        description: 'A local-first maritime trading strategy game.',
        theme_color: '#10283b',
        background_color: '#071722',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/icons/app-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,svg,woff2}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  worker: {
    format: 'es',
  },
});
```

Create `apps/web/src/pwa.ts`:

```ts
import { registerSW } from 'virtual:pwa-register';

export const updateServiceWorker = registerSW({
  immediate: true,
  onRegisterError(error) {
    console.error('Service worker registration failed', error);
  },
});
```

Add this side-effect import after the style imports in `apps/web/src/main.tsx`:

```ts
import './pwa';
```

Add `apps/web/src/vite-env.d.ts`:

```ts
/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
```

- [ ] **Step 6: Verify storage UX and generated offline assets**

Run:

```bash
rtk pnpm test apps/web/src/persistence/StorageStatus.test.tsx
rtk pnpm lint
rtk pnpm typecheck
rtk pnpm build
rtk rg -n "Archipelago Ledger" apps/web/dist/manifest.webmanifest
rtk file apps/web/dist/sw.js
```

Expected: the storage test passes; quality commands exit `0`; the generated manifest contains the game name; `sw.js` exists.

- [ ] **Step 7: Commit the offline shell**

Run:

```bash
rtk git add apps/web
rtk git commit -m "feat: add installable offline game shell"
```

Expected: a focused PWA and storage-safety commit.

### Task 16: Prove Balance, Persistence, Accessibility, and the Complete Loop

**Files:**

- Create: `scripts/balance-vertical-slice.mjs`
- Create: `scripts/check-build-budget.mjs`
- Create: `tests/e2e/trading-loop.spec.ts`
- Create: `tests/e2e/keyboard.spec.ts`
- Create: `tests/e2e/persistence.spec.ts`
- Create: `tests/e2e/performance.spec.ts`
- Create: `tests/e2e/pwa.spec.ts`
- Create: `docs/design/economy-model.csv`
- Create: `docs/design/trading-vertical-slice-wireframes.md`
- Create: `apps/web/public/art/style-test.svg`
- Create: `docs/architecture/simulation.md`
- Create: `docs/architecture/save-schema.md`
- Create: `docs/validation/trading-vertical-slice.md`
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`

- [ ] **Step 1: Lock the Phase 0 artifacts and repeatable 1,000-seed economy harness**

Replace root `package.json` with the complete result:

```json
{
  "name": "archipelago-ledger",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@11.7.0",
  "engines": {
    "node": ">=22.12.0"
  },
  "scripts": {
    "benchmark:balance": "tsx scripts/balance-vertical-slice.mjs",
    "build": "pnpm -r --if-present build",
    "check:bundle": "node scripts/check-build-budget.mjs",
    "dev": "pnpm --filter @archipelago/web dev",
    "format:check": "prettier --check .",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "typecheck": "tsc -b",
    "verify": "pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm check:bundle && pnpm test:e2e"
  },
  "devDependencies": {
    "@eslint/js": "10.0.1",
    "@playwright/test": "1.62.0",
    "@testing-library/jest-dom": "7.0.0",
    "@testing-library/react": "16.3.2",
    "@testing-library/user-event": "14.6.1",
    "@types/node": "26.1.1",
    "@types/react": "19.2.17",
    "@types/react-dom": "19.2.3",
    "@vitejs/plugin-react": "6.0.4",
    "eslint": "10.8.0",
    "fake-indexeddb": "6.2.5",
    "globals": "17.8.0",
    "jsdom": "30.0.0",
    "prettier": "3.9.6",
    "typescript": "7.0.2",
    "typescript-eslint": "8.65.0",
    "tsx": "4.23.1",
    "vite": "8.1.5",
    "vitest": "4.1.10"
  }
}
```

Create `docs/design/economy-model.csv`:

```csv
port_id,good_id,initial_stock,daily_production,daily_consumption,target_stock,base_price
azurehaven,grain,120,8,5,90,12
azurehaven,preserved-food,58,2,4,70,22
azurehaven,timber,78,5,2,65,18
azurehaven,cotton,32,1,2,55,28
azurehaven,hemp,48,3,2,55,24
azurehaven,spirits,28,0,2,40,48
bellwater,grain,48,1,5,90,12
bellwater,preserved-food,92,7,3,70,22
bellwater,timber,42,1,3,65,18
bellwater,cotton,82,6,2,55,28
bellwater,hemp,30,0,2,55,24
bellwater,spirits,45,2,2,40,48
coral-reach,grain,62,2,4,90,12
coral-reach,preserved-food,46,1,4,70,22
coral-reach,timber,110,8,3,65,18
coral-reach,cotton,28,0,2,55,28
coral-reach,hemp,86,6,2,55,24
coral-reach,spirits,18,0,3,40,48
driftwood,grain,36,0,6,90,12
driftwood,preserved-food,42,1,5,70,22
driftwood,timber,52,2,4,65,18
driftwood,cotton,92,7,2,55,28
driftwood,hemp,62,2,3,55,24
driftwood,spirits,66,5,2,40,48
ember-cay,grain,72,3,4,90,12
ember-cay,preserved-food,34,0,5,70,22
ember-cay,timber,28,0,5,65,18
ember-cay,cotton,52,2,2,55,28
ember-cay,hemp,96,8,2,55,24
ember-cay,spirits,22,1,3,40,48
windward,grain,40,0,5,90,12
windward,preserved-food,76,5,3,70,22
windward,timber,34,1,4,65,18
windward,cotton,38,1,3,55,28
windward,hemp,28,0,3,55,24
windward,spirits,88,7,2,40,48
```

Create `docs/design/trading-vertical-slice-wireframes.md`:

````markdown
# Trading Vertical Slice Wireframes

## Portrait map, 360×800

```text
┌──────────────────────────────────┐
│ Archipelago Ledger   500 crowns │
│ Day 1                            │
├──────────────────────────────────┤
│ Regional map                     │
│ ┌──────────────────────────────┐ │
│ │  ● Bellwater      ● Windward│ │
│ │ ╱         ╲       ╱          │ │
│ │● Azurehaven ● Coral Reach    │ │
│ │               ╲  ● Driftwood│ │
│ │                  ╲ ● Ember   │ │
│ └──────────────────────────────┘ │
│ Direct routes from Azurehaven    │
│ [Plot route to Bellwater]        │
│ [Plot route to Coral Reach]      │
├──────────────────────────────────┤
│ Map  Port  Fleet  Ledger Journal │
└──────────────────────────────────┘
```

## Portrait trade sheet

```text
┌──────────────────────────────────┐
│ Azurehaven market                │
│ Grain  Stock 120  Buy 9  Sell 8 │
│                         [Buy]    │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ Buy Grain                   │ │
│ │ Quantity [ 5 ]              │ │
│ │ Total: 47 crowns            │ │
│ │ First unit 9; last unit 10  │ │
│ │ Cargo used after trade: 5   │ │
│ │ [Cancel] [Confirm purchase] │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

## Desktop shell

```text
┌────────────────────────────────────────────────────────────┐
│ Archipelago Ledger   Day 1                     500 crowns │
├────────────┬───────────────────────────────────────────────┤
│ Map        │ Regional map                                  │
│ Port       │                                               │
│ Fleet      │ Canvas / focused screen                       │
│ Ledger     │                                               │
│ Journal    │ Context panel or route preview                │
└────────────┴───────────────────────────────────────────────┘
```

All canvas selections have adjacent labeled buttons. The trade sheet is a
modal dialog with a sticky confirmation row; no required action depends on
hover, color alone, dragging, or sub-44-pixel controls.
````

Create `apps/web/public/art/style-test.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" shape-rendering="crispEdges">
  <rect width="320" height="180" fill="#10283b"/>
  <path d="M0 132h320v48H0z" fill="#1f5167"/>
  <path d="M0 148h320v8H0zm24-24h32v8H24zm88 36h40v8h-40zm120-24h48v8h-48z" fill="#d8f0e8" opacity=".55"/>
  <path d="M40 116h112l-16 24H64z" fill="#d8f0e8"/>
  <path d="M88 36h8v80h-8z" fill="#d6a84f"/>
  <path d="M96 44v56h48z" fill="#f4d9a6"/>
  <path d="M88 52v48H48z" fill="#e16f5c"/>
  <path d="M208 84h64v52h-64z" fill="#f4d9a6"/>
  <path d="M200 84l40-32 40 32z" fill="#e16f5c"/>
  <path d="M232 108h16v28h-16z" fill="#10283b"/>
  <path d="M288 68h8v68h-8zm-8 0h24v8h-24z" fill="#d6a84f"/>
</svg>
```

Create `scripts/balance-vertical-slice.mjs`:

```js
import {
  GOOD_IDS,
  ROUTES,
  SHIP_CLASSES_BY_ID,
} from '@archipelago/content';
import {
  advanceToNextEvent,
  applyTrade,
  assertWorldInvariants,
  createWorld,
  depart,
  priceAtStock,
  quoteTrade,
} from '@archipelago/simulation';

const RUNS = 1_000;
const LEGS = 20;
let profitableRuns = 0;
let invariantFailures = 0;
let viableOpeningRoutes = 0;

function directDestinations(portId) {
  return ROUTES.flatMap((route) => {
    if (route.from === portId) return [route.to];
    if (route.to === portId) return [route.from];
    return [];
  });
}

for (let seed = 1; seed <= RUNS; seed += 1) {
  let state = createWorld(seed);
  if (seed === 1) {
    const source = state.location.portId;
    for (const destination of directDestinations(source)) {
      const hasMargin = GOOD_IDS.some(
        (goodId) =>
          priceAtStock(
            goodId,
            state.markets[destination].stock[goodId],
            'sell',
          ) >
          priceAtStock(
            goodId,
            state.markets[source].stock[goodId],
            'buy',
          ),
      );
      if (hasMargin) viableOpeningRoutes += 1;
    }
  }

  try {
    for (let leg = 0; leg < LEGS; leg += 1) {
      if (state.location.kind !== 'docked') {
        state = advanceToNextEvent(state);
      }
      const source = state.location.portId;
      const capacity =
        SHIP_CLASSES_BY_ID[state.player.ship.classId].cargoCapacity;
      const candidates = directDestinations(source).flatMap((destination) =>
        GOOD_IDS.map((goodId) => {
          const buy = priceAtStock(
            goodId,
            state.markets[source].stock[goodId],
            'buy',
          );
          const sell = priceAtStock(
            goodId,
            state.markets[destination].stock[goodId],
            'sell',
          );
          return { destination, goodId, buy, margin: sell - buy };
        }),
      );
      candidates.sort(
        (left, right) =>
          right.margin - left.margin ||
          left.destination.localeCompare(right.destination) ||
          left.goodId.localeCompare(right.goodId),
      );
      const best = candidates[0];
      if (!best) throw new Error(`No route from ${source}`);
      const quantity = Math.min(
        5,
        capacity,
        state.markets[source].stock[best.goodId],
        Math.floor(state.player.money / Math.max(1, best.buy)),
      );

      if (best.margin > 0 && quantity > 0) {
        quoteTrade(state, {
          goodId: best.goodId,
          side: 'buy',
          quantity,
        });
        state = applyTrade(state, {
          goodId: best.goodId,
          side: 'buy',
          quantity,
        });
      }

      state = depart(state, best.destination);
      state = advanceToNextEvent(state);
      const held = state.player.cargo[best.goodId].quantity;
      if (held > 0) {
        state = applyTrade(state, {
          goodId: best.goodId,
          side: 'sell',
          quantity: held,
        });
      }
      assertWorldInvariants(state);
    }
    if (state.player.money > 500) profitableRuns += 1;
  } catch {
    invariantFailures += 1;
  }
}

const report = {
  runs: RUNS,
  legsPerRun: LEGS,
  invariantFailures,
  profitableRuns,
  viableOpeningRoutes,
};
console.log(JSON.stringify(report, null, 2));

if (
  invariantFailures !== 0 ||
  profitableRuns < 600 ||
  viableOpeningRoutes < 2
) {
  process.exitCode = 1;
}
```

Create `scripts/check-build-budget.mjs`:

```js
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../apps/web/dist/', import.meta.url));
const maximumBytes = 12 * 1024 * 1024;
const files = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else files.push(path);
  }
}

await walk(root);
const measurements = await Promise.all(
  files.map(async (path) => {
    const contents = await readFile(path);
    return {
      path: relative(root, path),
      rawBytes: contents.byteLength,
      gzipBytes: gzipSync(contents).byteLength,
    };
  }),
);
const rawBytes = measurements.reduce(
  (total, file) => total + file.rawBytes,
  0,
);
const gzipBytes = measurements.reduce(
  (total, file) => total + file.gzipBytes,
  0,
);

console.log(
  JSON.stringify(
    {
      files: measurements.length,
      rawBytes,
      gzipBytes,
      maximumBytes,
      largest: measurements.sort(
        (left, right) => right.gzipBytes - left.gzipBytes,
      )[0],
    },
    null,
    2,
  ),
);

if (gzipBytes > maximumBytes) process.exitCode = 1;
```

- [ ] **Step 2: Run the balance harness and tune content only if its thresholds fail**

Run:

```bash
rtk pnpm install
rtk pnpm benchmark:balance
rtk pnpm build
rtk pnpm check:bundle
```

Expected: all commands exit `0`; `runs` is `1000`, `invariantFailures` is `0`, `profitableRuns` is at least `600`, at least two direct opening routes have a positive margin, and compressed production assets total no more than 12 MB. If a balance threshold fails, change only the numeric values in `packages/content/src/world.ts`, rerun the full simulation suite, and record that same content change in this task’s commit.

- [ ] **Step 3: Write the complete browser trading journey**

Create `tests/e2e/trading-loop.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

test('buy, sail, discover, sell, and resume', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Port' }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('spinbutton', { name: 'Quantity' }).fill('1');
  await expect(dialog.getByText(/Total: \d+ crowns/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Confirm purchase' }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: 'Map' }).click();
  await page
    .getByRole('button', { name: 'Plot route to Coral Reach' })
    .click();
  await expect(page.getByText(/12 hours · \d+ crowns · low risk/)).toBeVisible();
  await page.getByRole('button', { name: 'Depart' }).click();
  await page.getByRole('button', { name: 'Advance to arrival' }).click();
  await expect(page.getByText('Coral Reach')).toBeVisible();

  await page.getByRole('button', { name: 'Port' }).click();
  await page.getByRole('button', { name: 'Sell Grain' }).click();
  await dialog.getByRole('spinbutton', { name: 'Quantity' }).fill('1');
  await dialog.getByRole('button', { name: 'Confirm sale' }).click();
  await page.getByRole('button', { name: 'Ledger' }).click();
  await expect(page.getByText(/sell 1 Grain/)).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Ledger' }).click();
  await expect(page.getByText(/sell 1 Grain/)).toBeVisible();
});
```

- [ ] **Step 4: Write the keyboard-only 360-pixel critical path**

Create `tests/e2e/keyboard.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

test('critical trade path works without pointer input', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Port' }).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Azurehaven' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Buy Grain' }).focus();
  await page.keyboard.press('Enter');
  const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
  await quantity.focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('1');
  await expect(page.getByText(/Total: \d+ crowns/)).toBeVisible();
  await page.getByRole('button', { name: 'Confirm purchase' }).focus();
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'Fleet' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Grain: 1/)).toBeVisible();
  await expect(page.locator('body')).not.toHaveCSS('overflow-x', 'scroll');
});
```

- [ ] **Step 5: Verify corrupted latest saves recover from an older revision**

Create `tests/e2e/persistence.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

test('a corrupt newest revision does not replace the prior valid save', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Port' }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  await page.getByRole('button', { name: 'Confirm purchase' }).click();

  await page.evaluate(async () => {
    const request = indexedDB.open('archipelago-ledger');
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction('saves', 'readwrite');
    const store = transaction.objectStore('saves');
    const records = await new Promise<Record<string, unknown>[]>(
      (resolve, reject) => {
        const getAll = store.getAll();
        getAll.onsuccess = () =>
          resolve(getAll.result as Record<string, unknown>[]);
        getAll.onerror = () => reject(getAll.error);
      },
    );
    for (const record of records) {
      if (record.revision === 1) {
        record.checksum = '0'.repeat(64);
        store.put(record);
      }
    }
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  });

  await page.reload();
  await expect(page.getByText('500 crowns')).toBeVisible();
  await expect(page.getByText('Save recovery needed')).toBeHidden();
});
```

- [ ] **Step 6: Measure shell, autosave, and main-thread budgets**

Create `tests/e2e/performance.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

test('production journey stays within initial interaction budgets', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const target = window as Window & { __longTasks?: number[] };
    target.__longTasks = [];
    try {
      const observer = new PerformanceObserver((list) => {
        target.__longTasks?.push(
          ...list.getEntries().map((entry) => entry.duration),
        );
      });
      observer.observe({ entryTypes: ['longtask'] });
    } catch {
      target.__longTasks = [];
    }
  });

  const shellStarted = performance.now();
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();
  expect(performance.now() - shellStarted).toBeLessThan(3_000);

  await page.getByRole('button', { name: 'Port' }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  const confirm = page.getByRole('button', { name: 'Confirm purchase' });
  await expect(confirm).toBeEnabled();
  const saveStarted = performance.now();
  await confirm.click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(performance.now() - saveStarted).toBeLessThan(250);

  const longTasks = await page.evaluate(
    () => (window as Window & { __longTasks?: number[] }).__longTasks ?? [],
  );
  expect(Math.max(0, ...longTasks)).toBeLessThanOrEqual(50);
});
```

- [ ] **Step 7: Verify installed offline reload**

Create `tests/e2e/pwa.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

test('installed shell reloads without a network', async ({
  context,
  page,
}) => {
  await page.goto('/');
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();
  await context.setOffline(false);
});
```

- [ ] **Step 8: Document the deterministic and save contracts**

Create `docs/architecture/simulation.md`:

```markdown
# Simulation Contract

The Web Worker is authoritative. UI code may read `GameView`, request quotes,
and submit `GameCommand`; it never receives a mutable reference to `WorldState`.

One ordered tuple determines a run:

1. `contentVersion`
2. `simulationVersion`
3. initial `seed`
4. ordered accepted commands

Time advances in integer hours. Markets settle at every 24-hour boundary.
Visual interpolation and frame rate never advance simulation time. A command
either returns one complete valid next state or leaves the prior state intact.

Every stable command increments `revision` once. `READY` carries a complete
view; subsequent `PATCH` responses replace only changed top-level view fields.
Autosaves occur only after a successful command and a validated snapshot.

## Vertical-slice boundaries

The slice supports manual trade, direct-route travel, discovery, one active
ship, ship-class replacement, and delivery contracts. Production, route
automation, combat, politics, and background progress while closed are outside
this simulation version.
```

Create `docs/architecture/save-schema.md`:

```markdown
# Save Schema Contract

Schema version `1` stores complete `WorldState` snapshots in IndexedDB database
`archipelago-ledger`, table `saves`.

Each record contains:

- stable record ID and kind (`autosave` or `suspend`);
- world revision and creation timestamp;
- completion marker;
- SHA-256 checksum of the snapshot JSON;
- the schema-, simulation-, and content-versioned snapshot.

Autosave writes and retention cleanup share one Dexie read/write transaction.
The new complete revision is inserted before saves older than the newest ten
are removed. Resume examines the suspend record and autosaves in descending
revision/time order, verifies checksums, parses the full Zod schema, and uses
the newest valid candidate. A corrupt candidate is retained for diagnosis but
is never loaded over an older valid revision.

Backup files use JSON envelope format `archipelago-ledger-backup`, version `1`.
Import validates the envelope, checksum, version tuple, nested snapshot schema,
and simulation invariants before adding a new autosave. Import never clears an
existing valid record.
```

Create `docs/validation/trading-vertical-slice.md`:

````markdown
# Trading Vertical Slice Acceptance

The slice is releasable only when all of these gates pass from a clean checkout:

```bash
rtk pnpm benchmark:balance
rtk pnpm verify
rtk git diff --check
```

The balance harness must cover 1,000 seeds and 20 voyage legs per seed, report
zero invariant failures, produce profit in at least 600 runs, and expose at
least two positive-margin direct routes from the initial port.

Playwright runs the same complete game in a 360×800 mobile viewport and desktop
Chromium. Acceptance covers quoted marginal prices, manual buy/sell, direct
travel, discovery, exact arrival pauses, IndexedDB resume, corrupt-newest-save
fallback, keyboard-only trade, 48-pixel controls, service-worker control, and
offline reload.

Performance review uses a production build. The initial compressed application
and required assets must stay below 12 MB. Long-task observation during the
trading journey must show no UI task above 50 ms; simulation timing remains
outside the main thread. Autosave duration must remain below 250 ms in the
browser trace.
````

- [ ] **Step 9: Add valid-save fallback before running browser recovery**

Replace `loadLatest` in
`apps/web/src/persistence/save-repository.ts` with:

```ts
  async loadLatest(): Promise<WorldState | null> {
    const candidates = [
      ...(await this.listAutosaves()),
      ...(await this.database.saves.where('kind').equals('suspend').toArray()),
    ].sort(
      (left, right) =>
        right.revision - left.revision ||
        right.createdAt - left.createdAt,
    );

    let checksumFailure: Error | null = null;
    for (const record of candidates) {
      if ((await sha256(record.snapshot)) !== record.checksum) {
        checksumFailure = new Error(`Save checksum mismatch for ${record.id}`);
        continue;
      }
      try {
        return parseSnapshot(structuredClone(record.snapshot));
      } catch (error) {
        checksumFailure =
          error instanceof Error ? error : new Error('Save validation failed');
      }
    }

    if (checksumFailure && candidates.length > 0) throw checksumFailure;
    return null;
  }
```

Add this import:

```ts
import { parseSnapshot, type WorldState } from '@archipelago/simulation';
```

Remove the now-redundant separate `WorldState` type import.

- [ ] **Step 10: Run the complete quality and acceptance gate**

Run:

```bash
rtk pnpm benchmark:balance
rtk pnpm verify
rtk git diff --check
rtk git status --short
```

Expected:

- balance covers 1,000 seeds with zero invariant failures;
- formatting and lint pass;
- all content, simulation, persistence, React, and map tests pass;
- TypeScript and the production/PWA build pass;
- all five Playwright specifications pass in mobile and desktop projects;
- `git diff --check` prints no output;
- `git status --short` lists only Task 16 files.

- [ ] **Step 11: Commit the verified vertical slice**

Run:

```bash
rtk git add package.json pnpm-lock.yaml scripts tests docs/architecture docs/design docs/validation apps/web/public/art apps/web/src/persistence/save-repository.ts packages/content/src/world.ts
rtk git commit -m "test: verify trading vertical slice"
```

Expected: Task 16 acceptance code, documentation, any balance-only content tuning, and the save fallback are committed together.

- [ ] **Step 12: Confirm clean final evidence**

Run:

```bash
rtk pnpm verify
rtk git diff --check
rtk git status --short --branch
rtk git log --oneline --decorate -16
```

Expected: `pnpm verify` passes again from committed state, diff check is empty, the branch is clean, and the log shows one focused commit per task on `feature/trading-vertical-slice`.

## Follow-on Plan Boundaries

Write separate implementation plans, in this order, only after the vertical
slice exit gate is met:

1. **Enterprise layer:** 12 ports, 10–12 goods, warehouses, five production
   chains, captains, route automation, analytics, and reputation.
2. **Risk and conflict:** piracy, escorts, tactical simultaneous-round naval
   combat, auto-resolve parity, capture, repair, crew, and security contracts.
3. **Political sandbox:** 24 ports, four factions, permits, embargoes, wars,
   privateering, eight ranks, and scenario ambitions.
4. **Release services and polish:** onboarding, localization, audio,
   performance tiers, optional accounts/cloud saves, and verified challenge
   seeds.

Every follow-on plan must preserve:

- deterministic command replay and versioned content;
- integer money and inventory;
- worker-owned authoritative simulation;
- local play without an account;
- accessible DOM controls beside canvas interactions;
- rotating local revisions and non-destructive conflict handling;
- the explicit exclusions against a shared live economy, land warfare, city
  conquest, real-time twitch combat, and live-service monetization.
