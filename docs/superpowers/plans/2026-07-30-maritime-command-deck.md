# Maritime Command Deck Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current page-oriented shell with an Age-of-Empires-inspired Maritime Command Deck that preserves every existing game command while adding URL-restorable navigation, a persistent desktop HUD, a purpose-built mobile shell, contextual actions, and a Captain's Log intelligence surface.

**Architecture:** Keep the simulation worker, `GameView`, persistence, and screen-level command APIs unchanged. Add a small browser URL adapter for workspace and selected-port UI state, then compose the existing workspace screens inside `CommandDeckShell`. `ResourceBar`, `NavigationRail`, `IntelligencePanel`, and `CommandDeck` own distinct HUD regions. Desktop uses a four-region CSS grid; mobile replaces both side rails with a compact top strip, four-item bottom navigation, a sticky context deck, and modal drawers. Derived intelligence and market comparisons remain pure selectors over immutable `GameView` data.

**Tech Stack:** React 19.2, TypeScript 6, Tailwind CSS 4, Vitest 4, Testing Library, Playwright 1.62, existing `@archipelago/content` and `@archipelago/simulation` packages.

**Source design:** `docs/superpowers/specs/2026-07-30-game-expansion-roadmap-design.md`, sections 3, 4, 8, and 10.

---

## Scope

This is Milestone 1 only. It changes navigation and presentation, not the simulation or save schema.

Deliver:

- a desktop top resource bar, left navigation rail, right intelligence panel, and bottom command deck;
- a compact mobile resource strip, Map/Port/Fleet/More navigation, Captain's Log drawer, and sticky command sheet;
- URL-backed workspace and selected-port state;
- contextual Shipyard access instead of a permanent primary destination;
- Captain's Log and save-recovery tools instead of a permanent Journal destination;
- market comparisons, contract urgency, voyage state, and recent events in the intelligence surface;
- a skip link, focus restoration, keyboard shortcuts, 48 CSS-pixel targets, polite save-status announcements, reduced-motion support, and high-contrast support.

Preserve:

- every existing `GameActions` method and `GameCommand`;
- all current trading, route, contract, ship purchase, ledger, backup, IndexedDB, PWA, keyboard, and touch journeys;
- the current Pixi map until Milestone 3;
- the current static `Saved locally` and `Guest` labels until Milestone 2 supplies real account and synchronization state.

Explicitly defer:

- Supabase authentication, dynamic synchronization state, campaign claiming, and cloud conflicts;
- Three.js, GLB assets, map camera controls, ship models, and town models;
- piracy, combat commands, condition, crew, morale, and ammunition;
- simulation model or save-schema changes;
- new icon artwork. Reuse the existing icons and visible text labels.

## Repository Rules

- Prefix every repository command with `rtk`.
- Run one React test file with `rtk pnpm exec vitest run <path>`.
- Run one browser test with `rtk pnpm exec playwright test <path>`.
- Run the full gate with `rtk pnpm verify`.
- Keep jsdom test headers as:

```ts
// @vitest-environment jsdom
import '../test/setup';
```

- Use the existing screen test fixture:

```ts
const view = toGameView(createWorld(42));
```

- Preserve the current `GameActions` test double:

```ts
const actions = {
  command: vi.fn(),
  quoteTrade: vi.fn(),
  quoteVoyage: vi.fn(),
  exportBackup: vi.fn(),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};
```

- Commit only the files named by each task. Do not add `.superpowers/` or untracked ship archives/models.

---

## Target File Structure

### Create

- `apps/web/src/app/screen-state.ts` — validated URL snapshot, subscription, navigation, and link helpers.
- `apps/web/src/app/screen-state.test.ts` — parsing, history, selection, and popstate coverage.
- `apps/web/src/app/ScreenLink.tsx` — accessible same-document navigation links.
- `apps/web/src/app/ResourceBar.tsx` — desktop resource bar and compact mobile strip.
- `apps/web/src/app/ResourceBar.test.tsx` — location, cargo, save, and profile states.
- `apps/web/src/app/BackupControls.tsx` — extracted import/export and local-storage recovery controls.
- `apps/web/src/app/MoreDrawer.tsx` — mobile secondary navigation, help, backup, and profile access.
- `apps/web/src/app/MoreDrawer.test.tsx` — drawer navigation and recovery coverage.
- `apps/web/src/app/Navigation.test.tsx` — desktop/mobile destination semantics.
- `apps/web/src/app/intelligence.ts` — pure objective, deadline, voyage, event, and market selectors.
- `apps/web/src/app/intelligence.test.ts` — deterministic intelligence derivation.
- `apps/web/src/app/IntelligencePanel.tsx` — desktop intelligence rail.
- `apps/web/src/app/CaptainsLogDrawer.tsx` — mobile form of the intelligence rail.
- `apps/web/src/app/IntelligencePanel.test.tsx` — selected-market and event rendering.
- `apps/web/src/app/use-voyage-quote.ts` — selected-port quote lifecycle shared by map and deck.
- `apps/web/src/app/CommandDeck.tsx` — workspace- and selection-specific commands.
- `apps/web/src/app/CommandDeck.test.tsx` — availability, navigation, and command dispatch.
- `apps/web/src/app/CommandDeckShell.tsx` — responsive HUD composition and focus management.
- `tests/e2e/command-deck.spec.ts` — desktop/mobile layout, URL restore, focus, and context actions.

### Modify

- `apps/web/src/app/App.tsx` — use URL route state and render workspace panels inside the new shell.
- `apps/web/src/app/App.test.tsx` — assert the new navigation, URL, drawers, and focus contract.
- `apps/web/src/app/Navigation.tsx` — split five-item desktop rail from four-item mobile navigation.
- `apps/web/src/components/KeyboardShortcutsModal.tsx` — advertise the five primary shortcuts.
- `apps/web/src/screens/MapScreen.tsx` — receive selected port and quote instead of owning them.
- `apps/web/src/screens/MapScreen.test.tsx` — cover controlled selection and quote presentation.
- `apps/web/src/screens/PortScreen.tsx` — add the market anchor for context actions.
- `apps/web/src/screens/FleetScreen.tsx` — add the cargo anchor for context actions.
- `apps/web/src/screens/FleetScreen.test.tsx` — verify cargo context targeting.
- `apps/web/src/styles/index.css` — HUD frame, safe areas, drawers, focus, contrast, and motion.
- `tests/e2e/keyboard.spec.ts` — use link semantics and verify restored focus.
- `tests/e2e/trading-loop.spec.ts` — use new primary/context navigation.
- `tests/e2e/persistence.spec.ts` — preserve the active URL workspace across reload.

### Delete after replacement

- `apps/web/src/app/Footer.tsx` — permanent shortcut footer is removed.
- `apps/web/src/app/StatusBar.tsx` — superseded by `ResourceBar`.
- `apps/web/src/screens/JournalScreen.tsx` — events move to Captain's Log; recovery moves to `BackupControls`.

---

### Task 1: Add URL-backed workspace and selected-port state

**Files:**

- Create: `apps/web/src/app/screen-state.ts`
- Create: `apps/web/src/app/screen-state.test.ts`
- Create: `apps/web/src/app/ScreenLink.tsx`

- [ ] **Step 1: Write the failing URL-state tests**

Create `apps/web/src/app/screen-state.test.ts`:

```ts
// @vitest-environment jsdom
import '../test/setup';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildScreenHref,
  navigateToScreen,
  parseScreenState,
  useScreenState,
} from './screen-state';

describe('screen state', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('defaults invalid or missing workspace values to map', () => {
    expect(parseScreenState('')).toEqual({
      screen: 'map',
      selectedPortId: null,
    });
    expect(parseScreenState('?screen=unknown')).toEqual({
      screen: 'map',
      selectedPortId: null,
    });
  });

  it('parses a contextual workspace and selected port', () => {
    expect(parseScreenState('?screen=shipyard&port=bellwater')).toEqual({
      screen: 'shipyard',
      selectedPortId: 'bellwater',
    });
  });

  it('preserves unrelated query parameters in generated links', () => {
    window.history.replaceState(null, '', '/?seed=42');
    expect(buildScreenHref('fleet')).toBe('/?seed=42&screen=fleet');
  });

  it('updates subscribers and responds to browser history', () => {
    const { result } = renderHook(() => useScreenState());

    act(() => navigateToScreen({ screen: 'port' }));
    expect(result.current.screen).toBe('port');
    expect(window.location.search).toContain('screen=port');

    act(() => {
      window.history.pushState(null, '', '/?screen=fleet');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(result.current.screen).toBe('fleet');
  });
});
```

- [ ] **Step 2: Run the focused test and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/screen-state.test.ts
```

Expected: FAIL because `screen-state.ts` does not exist.

- [ ] **Step 3: Implement the URL adapter**

Create `apps/web/src/app/screen-state.ts`:

```ts
import { PORTS_BY_ID, type PortId } from '@archipelago/content';
import { useMemo, useSyncExternalStore } from 'react';

export const PRIMARY_SCREEN_IDS = [
  'map',
  'port',
  'fleet',
  'contracts',
  'ledger',
] as const;

export const SCREEN_IDS = [...PRIMARY_SCREEN_IDS, 'shipyard'] as const;

export type PrimaryScreenId = (typeof PRIMARY_SCREEN_IDS)[number];
export type ScreenId = (typeof SCREEN_IDS)[number];

export interface ScreenState {
  screen: ScreenId;
  selectedPortId: PortId | null;
}

const SCREEN_CHANGE_EVENT = 'archipelago:screenchange';

function isScreenId(value: string | null): value is ScreenId {
  return SCREEN_IDS.some((screen) => screen === value);
}

function isPortId(value: string | null): value is PortId {
  return value !== null && value in PORTS_BY_ID;
}

export function parseScreenState(search: string): ScreenState {
  const params = new URLSearchParams(search);
  const requestedScreen = params.get('screen');
  const requestedPort = params.get('port');
  return {
    screen: isScreenId(requestedScreen) ? requestedScreen : 'map',
    selectedPortId: isPortId(requestedPort) ? requestedPort : null,
  };
}

function getSnapshot(): string {
  return window.location.search;
}

function getServerSnapshot(): string {
  return '';
}

function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener('popstate', onStoreChange);
  window.addEventListener(SCREEN_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('popstate', onStoreChange);
    window.removeEventListener(SCREEN_CHANGE_EVENT, onStoreChange);
  };
}

export function useScreenState(): ScreenState {
  const search = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => parseScreenState(search), [search]);
}

function updateUrl(next: Partial<ScreenState>): URL {
  const url = new URL(window.location.href);
  if (next.screen) url.searchParams.set('screen', next.screen);
  if ('selectedPortId' in next) {
    if (next.selectedPortId) url.searchParams.set('port', next.selectedPortId);
    else url.searchParams.delete('port');
  }
  return url;
}

export function navigateToScreen(
  next: Partial<ScreenState> & Pick<ScreenState, 'screen'>,
  mode: 'push' | 'replace' = 'push',
  hash = '',
): void {
  const url = updateUrl(next);
  url.hash = hash;
  window.history[mode === 'push' ? 'pushState' : 'replaceState'](
    null,
    '',
    url,
  );
  window.dispatchEvent(new Event(SCREEN_CHANGE_EVENT));
}

export function selectPort(selectedPortId: PortId | null): void {
  const url = updateUrl({ selectedPortId });
  window.history.replaceState(null, '', url);
  window.dispatchEvent(new Event(SCREEN_CHANGE_EVENT));
}

export function buildScreenHref(screen: ScreenId, hash = ''): string {
  const url = updateUrl({ screen });
  url.hash = hash;
  return `${url.pathname}${url.search}${url.hash}`;
}
```

Keep `getSnapshot` primitive and stable. Do not return a freshly allocated object from `useSyncExternalStore`.

- [ ] **Step 4: Implement accessible same-document links**

Create `apps/web/src/app/ScreenLink.tsx`:

```tsx
import type { MouseEvent, ReactNode } from 'react';
import {
  buildScreenHref,
  navigateToScreen,
  type ScreenId,
} from './screen-state';

export function ScreenLink({
  screen,
  children,
  className,
  current,
  onNavigate,
  hash,
}: {
  screen: ScreenId;
  children: ReactNode;
  className?: string;
  current?: boolean;
  onNavigate?: () => void;
  hash?: string;
}) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>): void {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    navigateToScreen({ screen }, 'push', hash);
    onNavigate?.();
    if (hash) {
      window.setTimeout(
        () => document.querySelector<HTMLElement>(hash)?.scrollIntoView?.(),
        0,
      );
    }
  }

  return (
    <a
      href={buildScreenHref(screen, hash)}
      onClick={handleClick}
      aria-current={current ? 'page' : undefined}
      className={className}
    >
      {children}
    </a>
  );
}
```

- [ ] **Step 5: Re-run the focused test**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/screen-state.test.ts
```

Expected: PASS (4 tests).

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/app/screen-state.ts apps/web/src/app/screen-state.test.ts apps/web/src/app/ScreenLink.tsx
rtk git commit -m "feat: add URL-backed game workspace state"
```

---

### Task 2: Make map selection and voyage quotes shell-owned

**Files:**

- Create: `apps/web/src/app/use-voyage-quote.ts`
- Create: `apps/web/src/app/use-voyage-quote.test.ts`
- Modify: `apps/web/src/screens/MapScreen.tsx`
- Modify: `apps/web/src/screens/MapScreen.test.tsx`

- [ ] **Step 1: Add failing controlled-map tests**

Update `MapScreen.test.tsx` so every render passes:

```tsx
selectedPortId={null}
quote={null}
quoteError={null}
onSelectPort={vi.fn()}
```

Rewrite `previews and confirms a voyage` to pass
`selectedPortId="coral-reach"` and this quote directly:

```ts
const quote: VoyageQuote = {
  routeId: 'azurehaven-coral-reach',
  from: 'azurehaven',
  to: 'coral-reach',
  hours: 12,
  cost: 3,
  risk: 'low',
  discoversPort: true,
};
```

It must still assert the summary, discovery copy, and dispatched `DEPART`
command. Remove `clears the previous quote while a new route is being quoted`
from `MapScreen.test.tsx`; the same behavior moves to
`use-voyage-quote.test.ts`.

Add:

```ts
it('emits selected ports instead of owning shell selection', async () => {
  const user = userEvent.setup();
  const onSelectPort = vi.fn();
  const view = toGameView(createWorld(42));

  render(
    <MapScreen
      view={view}
      actions={actions}
      selectedPortId={null}
      quote={null}
      quoteError={null}
      onSelectPort={onSelectPort}
    />,
  );

  await user.click(screen.getByRole('button', { name: 'Plot route to Nassau' }));
  expect(onSelectPort).toHaveBeenCalledWith('bellwater');
  expect(actions.quoteVoyage).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Run the test and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/screens/MapScreen.test.tsx
```

Expected: FAIL because the new controlled props do not exist.

- [ ] **Step 3: Add the shared quote hook**

Create `apps/web/src/app/use-voyage-quote.ts`:

```ts
import type { PortId } from '@archipelago/content';
import type { GameView, VoyageQuote } from '@archipelago/simulation';
import { useEffect, useState } from 'react';
import type { GameActions } from '../game/game-context';

export function useVoyageQuote(
  view: GameView,
  actions: GameActions,
  selectedPortId: PortId | null,
): { quote: VoyageQuote | null; quoteError: string | null } {
  const [quote, setQuote] = useState<VoyageQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  useEffect(() => {
    setQuote(null);
    setQuoteError(null);
    if (
      !selectedPortId ||
      view.location.kind !== 'docked' ||
      selectedPortId === view.location.portId
    ) {
      return;
    }

    let active = true;
    void actions
      .quoteVoyage(selectedPortId)
      .then((nextQuote) => {
        if (active) setQuote(nextQuote);
      })
      .catch((reason: unknown) => {
        if (active) {
          setQuoteError(
            reason instanceof Error ? reason.message : 'Route failed',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [actions, selectedPortId, view.location, view.revision]);

  return { quote, quoteError };
}
```

Create `use-voyage-quote.test.ts` with jsdom setup. Use `renderHook`,
`rerender`, and `waitFor` to prove that a docked selected port calls
`actions.quoteVoyage`, changing the selected port immediately clears the old
quote, a rejected quote exposes its message, and an at-sea view performs no
quote request. Also prove that selecting the current docked port performs no
quote request. Use the two complete quote objects already present in
`MapScreen.test.tsx`.

- [ ] **Step 4: Refactor `MapScreen` to controlled selection**

Change the component contract to:

```ts
export function MapScreen({
  view,
  actions,
  selectedPortId,
  quote,
  quoteError,
  onSelectPort,
}: {
  view: GameView;
  actions: GameActions;
  selectedPortId: PortId | null;
  quote: VoyageQuote | null;
  quoteError: string | null;
  onSelectPort: (portId: PortId) => void;
})
```

Then:

- remove local `selected`, `quote`, and route-error state;
- keep a local renderer error named `mapError`;
- pass `onSelectPort` into `createMapScene`;
- change route buttons to `onClick={() => onSelectPort(portId)}`;
- change `aria-pressed` to `selectedPortId === portId`;
- render `mapError ?? quoteError` in the alert;
- keep the existing quote summary and Depart command unchanged.

Do not move `DEPART` into the hook. Both MapScreen and CommandDeck may present the same command, but the simulation worker remains authoritative.

- [ ] **Step 5: Run focused tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/use-voyage-quote.test.ts apps/web/src/screens/MapScreen.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
rtk git add apps/web/src/app/use-voyage-quote.ts apps/web/src/app/use-voyage-quote.test.ts apps/web/src/screens/MapScreen.tsx apps/web/src/screens/MapScreen.test.tsx
rtk git commit -m "refactor: lift map selection into the game shell"
```

---

### Task 3: Build the responsive resource bar

**Files:**

- Create: `apps/web/src/app/ResourceBar.tsx`
- Create: `apps/web/src/app/ResourceBar.test.tsx`

- [ ] **Step 1: Write failing resource-bar tests**

Create `apps/web/src/app/ResourceBar.test.tsx`:

```tsx
// @vitest-environment jsdom
import '../test/setup';
import { PORTS_BY_ID, SHIP_CLASSES_BY_ID } from '@archipelago/content';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ResourceBar } from './ResourceBar';

describe('ResourceBar', () => {
  it('shows location, day, money, cargo capacity, local save, and guest profile', () => {
    const view = toGameView(createWorld(42));
    view.player.cargo.grain.quantity = 12;
    render(<ResourceBar view={view} onOpenProfile={vi.fn()} />);

    if (view.location.kind !== 'docked') throw new Error('Expected docked');
    const capacity =
      SHIP_CLASSES_BY_ID[view.player.ship.classId].cargoCapacity;
    expect(
      screen.getByText(PORTS_BY_ID[view.location.portId].name),
    ).toBeVisible();
    expect(screen.getByText('Day 1')).toBeVisible();
    expect(screen.getByText(`${view.player.money} Réal`)).toBeVisible();
    expect(screen.getByLabelText(`Cargo 12 of ${capacity}`)).toBeVisible();
    expect(screen.getByText('Saved locally')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Captain profile: Guest' }))
      .toBeVisible();
  });
});
```

- [ ] **Step 2: Run the test and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/ResourceBar.test.tsx
```

Expected: FAIL because `ResourceBar.tsx` does not exist.

- [ ] **Step 3: Implement the component**

Create `ResourceBar.tsx` with these derived values:

```ts
const shipClass = SHIP_CLASSES_BY_ID[view.player.ship.classId];
const cargoUsed = Object.values(view.player.cargo).reduce(
  (total, position) => total + position.quantity,
  0,
);
const day = Math.floor(view.nowHour / 24) + 1;
const location =
  view.location.kind === 'docked'
    ? PORTS_BY_ID[view.location.portId].name
    : `To ${PORTS_BY_ID[view.location.voyage.to].name}`;
```

Render:

- `<header className="command-resource-bar">`;
- `.resource-location` with location and day;
- individual icon-and-text tokens for money and `Cargo {used}/{capacity}`;
- a visible `Saved locally` item wrapped in `<span aria-live="polite" aria-atomic="true">`;
- a `Captain profile: Guest` button that calls `onOpenProfile`;
- full labels at `lg` and compact but still accessible labels below `lg`.

Use actual text, not icon-only status. Give the cargo meter `aria-label={`Cargo ${cargoUsed} of ${shipClass.cargoCapacity}`}`.

- [ ] **Step 4: Run the test**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/ResourceBar.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
rtk git add apps/web/src/app/ResourceBar.tsx apps/web/src/app/ResourceBar.test.tsx
rtk git commit -m "feat: add command deck resource bar"
```

---

### Task 4: Replace equal navigation with desktop rail and mobile More

**Files:**

- Modify: `apps/web/src/app/Navigation.tsx`
- Create: `apps/web/src/app/Navigation.test.tsx`
- Create: `apps/web/src/app/BackupControls.tsx`
- Create: `apps/web/src/app/MoreDrawer.tsx`
- Create: `apps/web/src/app/MoreDrawer.test.tsx`
- Modify: `apps/web/src/components/KeyboardShortcutsModal.tsx`

- [ ] **Step 1: Write failing navigation/drawer tests**

Create `MoreDrawer.test.tsx` and cover:

```ts
it('offers secondary workspaces and save recovery', () => {
  render(
    <MoreDrawer
      open
      view={toGameView(createWorld(42))}
      actions={actions}
      onClose={vi.fn()}
      onOpenCaptainsLog={vi.fn()}
      onOpenPrices={vi.fn()}
      onOpenShortcuts={vi.fn()}
    />,
  );

  expect(screen.getByRole('link', { name: 'Contracts' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Ledger' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Shipyard' })).toBeVisible();
  expect(screen.getByRole('button', { name: "Captain's Log" })).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Export latest save' }),
  ).toBeVisible();
});
```

Add a `Navigation` test in the same file or a new co-located `Navigation.test.tsx` asserting:

- desktop Primary nav contains Map, Port, Fleet, Contracts, Ledger;
- it does not contain Shipyard or Journal;
- mobile nav contains Map, Port, Fleet, More;
- selected workspace has `aria-current="page"`.

- [ ] **Step 2: Run tests and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/MoreDrawer.test.tsx apps/web/src/app/Navigation.test.tsx
```

Expected: FAIL.

- [ ] **Step 3: Split navigation by viewport**

Replace `Navigation.tsx` exports with:

```ts
export function NavigationRail({
  active,
}: {
  active: ScreenId;
}): ReactNode;

export function MobileNavigation({
  active,
  onOpenMore,
}: {
  active: ScreenId;
  onOpenMore: () => void;
}): ReactNode;
```

Use `ScreenLink` for actual destinations. Use this desktop order:

```ts
const primaryDestinations = [
  ['map', 'Map', '/icons/map.png'],
  ['port', 'Port', '/icons/dock.png'],
  ['fleet', 'Fleet', '/icons/coin.png'],
  ['contracts', 'Contracts', '/icons/coin.png'],
  ['ledger', 'Ledger', '/icons/coin.png'],
] as const;
```

Render the rail with `aria-label="Primary"` and `className="command-navigation-rail"`. Render the mobile navigation with `aria-label="Mobile primary"` and `className="command-mobile-navigation"`. All links keep visible text at every width. More is a button, not a fake link.

- [ ] **Step 4: Extract backup controls**

Move `downloadBackup`, the export button, file import input, and `StorageStatus` from `JournalScreen.tsx` into `BackupControls.tsx`:

```tsx
import type { GameView } from '@archipelago/simulation';
import type { GameActions } from '../game/game-context';
import { StorageStatus } from '../persistence/StorageStatus';

export function BackupControls({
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
    <section aria-labelledby="backup-controls-heading">
      <h3 id="backup-controls-heading">Save recovery</h3>
      <button
        type="button"
        className="ledger-btn"
        onClick={() => void downloadBackup()}
      >
        <span className="ledger-btn-text">Export latest save</span>
      </button>
      <label className="mt-4 grid gap-2 justify-items-start">
        Import a backup
        <input
          type="file"
          accept="application/json,.json"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void actions.importBackup(file);
          }}
          className="border-0 bg-transparent px-0"
        />
      </label>
      <h4 className="mt-4">Save safety</h4>
      <StorageStatus />
    </section>
  );
}
```

- [ ] **Step 5: Build the More drawer**

Use the existing `Modal` component so Escape handling, backdrop, focus trapping, and focus return stay consistent. `MoreDrawer` contains:

1. Captain profile: `Guest`;
2. ScreenLink entries for Contracts and Ledger;
3. a Shipyard ScreenLink only while docked;
4. Captain's Log, Prices, and Keyboard shortcuts buttons;
5. `BackupControls`.

Use heading `More commands`. Call `onClose` through every navigation/button callback before opening its target modal.

- [ ] **Step 6: Update shortcut help**

Change `SHORTCUTS` to:

```ts
const SHORTCUTS = [
  { keys: '1', action: 'Open Map' },
  { keys: '2', action: 'Open Port' },
  { keys: '3', action: 'Open Fleet' },
  { keys: '4', action: 'Open Contracts' },
  { keys: '5', action: 'Open Ledger' },
  { keys: '?', action: 'Show this help' },
  { keys: 'Esc', action: 'Close dialogs and drawers' },
];
```

- [ ] **Step 7: Run focused tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/MoreDrawer.test.tsx apps/web/src/app/Navigation.test.tsx apps/web/src/components/Modal.test.tsx
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
rtk git add apps/web/src/app/Navigation.tsx apps/web/src/app/Navigation.test.tsx apps/web/src/app/BackupControls.tsx apps/web/src/app/MoreDrawer.tsx apps/web/src/app/MoreDrawer.test.tsx apps/web/src/components/KeyboardShortcutsModal.tsx
rtk git commit -m "feat: add responsive command navigation"
```

---

### Task 5: Add intelligence selectors and Captain's Log surfaces

**Files:**

- Create: `apps/web/src/app/intelligence.ts`
- Create: `apps/web/src/app/intelligence.test.ts`
- Create: `apps/web/src/app/IntelligencePanel.tsx`
- Create: `apps/web/src/app/CaptainsLogDrawer.tsx`
- Create: `apps/web/src/app/IntelligencePanel.test.tsx`

- [ ] **Step 1: Write failing selector tests**

Cover the following deterministic cases in `intelligence.test.ts`:

```ts
it('prioritizes the earliest accepted contract', () => {
  const view = toGameView(createWorld(42));
  const accepted = view.contracts
    .filter((contract) => contract.status === 'offered')
    .slice(0, 2);
  accepted[0]!.status = 'accepted';
  accepted[0]!.deadlineHour = view.nowHour + 72;
  accepted[1]!.status = 'accepted';
  accepted[1]!.deadlineHour = view.nowHour + 24;

  expect(buildIntelligence(view, null).objective).toContain(
    PORTS_BY_ID[accepted[1]!.destinationPortId].name,
  );
  expect(buildIntelligence(view, null).deadlines[0]?.contractId).toBe(
    accepted[1]!.id,
  );
});

it('compares a selected port with the current market', () => {
  const state = createWorld(42);
  const view = toGameView(state);
  view.discoveredPortIds.push('bellwater');
  view.markets.bellwater = structuredClone(state.markets.bellwater);
  const intelligence = buildIntelligence(view, 'bellwater');
  expect(intelligence.market?.portName).toBe('Nassau');
  expect(intelligence.market?.goods).toHaveLength(GOODS.length);
  expect(intelligence.market?.goods[0]).toEqual(
    expect.objectContaining({
      goodId: expect.any(String),
      selectedBuy: expect.any(Number),
      selectedSell: expect.any(Number),
      currentSell: expect.any(Number),
    }),
  );
});

it('ranks discovered sale opportunities for held cargo', () => {
  const state = createWorld(42);
  const view = toGameView(state);
  view.player.cargo.grain.quantity = 4;
  view.discoveredPortIds.push('bellwater');
  view.markets.bellwater = structuredClone(state.markets.bellwater);

  const intelligence = buildIntelligence(view, null);
  expect(intelligence.opportunities[0]).toEqual(
    expect.objectContaining({
      goodId: 'grain',
      portId: expect.any(String),
      unitSellPrice: expect.any(Number),
      projectedGross: expect.any(Number),
    }),
  );
});

it('reports an active voyage and returns the five newest events', () => {
  const state = depart(createWorld(42), 'bellwater');
  const view = toGameView(state);
  view.journal.push(
    ...Array.from({ length: 6 }, (_, index) => ({
      id: `test-event-${index}`,
      hour: view.nowHour + index,
      level: 'log' as const,
      message: `Event ${index}`,
    })),
  );

  const intelligence = buildIntelligence(view, null);
  expect(intelligence.voyage).toContain('Nassau');
  expect(intelligence.recentEvents).toHaveLength(5);
  expect(intelligence.recentEvents[0]?.message).toBe('Event 5');
});
```

Import `depart` with `createWorld` and `toGameView` from
`@archipelago/simulation`.

- [ ] **Step 2: Run the selector tests and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/intelligence.test.ts
```

Expected: FAIL because the selector does not exist.

- [ ] **Step 3: Implement pure intelligence derivation**

Define:

```ts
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
```

Implement `buildIntelligence(view, selectedPortId)` with these rules:

1. Sort accepted contracts by `deadlineHour`.
2. Objective is the earliest accepted delivery; otherwise the active voyage destination; otherwise `Build your trading company`.
3. Deadlines include every accepted contract and `deadlineHour - nowHour`.
4. Voyage names origin, destination, and formatted arrival when at sea; otherwise `null`.
5. Market comparison exists only when both the selected market and current docked market are discovered.
6. Each good uses existing `priceAtStock` for selected buy/sell and current sell.
7. Opportunities inspect held cargo only, choose its highest discovered-port
   sell price, sort by projected gross descending, and keep three.
8. Recent events are `[...view.journal].reverse().slice(0, 5)`.

Do not invent risk values. Milestone 4 supplies route danger; this milestone labels the current voyage and leaves the warning section empty when no real warning data exists.

- [ ] **Step 4: Build desktop and mobile presentation**

`IntelligencePanel` must render these named sections:

- `Objective`;
- `Deadlines` only when non-empty;
- `Voyage` only when active;
- `Market comparison: <port name>` when a selected discovered port is
  comparable;
- `Opportunities` when held cargo has discovered sale prices;
- `Captain's Log` with five newest journal events;
- a `Prices` button for the complete existing table.

Give the panel `aria-label="Intelligence"` and `className="command-intelligence-panel"`.

`CaptainsLogDrawer` uses `Modal`, heading `Captain's Log`, and the same `CommandIntelligence` object. It renders every available section rather than recomputing data.

- [ ] **Step 5: Add presentation tests**

Test:

- the desktop panel renders the selected port and signed price differences;
- the Captain's Log displays newest events first;
- Prices invokes `onOpenPrices`;
- the drawer closes with Escape through the existing `Modal`.

- [ ] **Step 6: Run focused tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/intelligence.test.ts apps/web/src/app/IntelligencePanel.test.tsx apps/web/src/components/Modal.test.tsx
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
rtk git add apps/web/src/app/intelligence.ts apps/web/src/app/intelligence.test.ts apps/web/src/app/IntelligencePanel.tsx apps/web/src/app/CaptainsLogDrawer.tsx apps/web/src/app/IntelligencePanel.test.tsx
rtk git commit -m "feat: add captain intelligence surfaces"
```

---

### Task 6: Add the contextual command deck

**Files:**

- Create: `apps/web/src/app/CommandDeck.tsx`
- Create: `apps/web/src/app/CommandDeck.test.tsx`
- Modify: `apps/web/src/screens/PortScreen.tsx`
- Modify: `apps/web/src/screens/PortScreen.test.tsx`
- Modify: `apps/web/src/screens/FleetScreen.tsx`
- Create: `apps/web/src/screens/FleetScreen.test.tsx`

- [ ] **Step 1: Write failing behavior tests**

Cover these states:

```ts
it('offers port services while docked', () => {
  render(
    <CommandDeck
      view={toGameView(createWorld(42))}
      actions={actions}
      screenState={{ screen: 'port', selectedPortId: null }}
      quote={null}
      onOpenPrices={vi.fn()}
    />,
  );
  expect(screen.getByRole('link', { name: 'Trade' })).toHaveAttribute(
    'href',
    expect.stringContaining('screen=port'),
  );
  expect(screen.getByRole('link', { name: 'Plot route' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Contracts' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Shipyard' })).toBeVisible();
});

it('departs for the selected quoted port', async () => {
  const user = userEvent.setup();
  const state = createWorld(42);
  const quote = quoteVoyage(state, 'bellwater');
  render(
    <CommandDeck
      view={toGameView(state)}
      actions={actions}
      screenState={{ screen: 'map', selectedPortId: 'bellwater' }}
      quote={quote}
      onOpenPrices={vi.fn()}
    />,
  );
  await user.click(screen.getByRole('button', { name: 'Sail to Nassau' }));
  expect(actions.command).toHaveBeenCalledWith({
    type: 'DEPART',
    destination: 'bellwater',
  });
});

it('offers arrival and fleet actions at sea', async () => {
  const user = userEvent.setup();
  const view = toGameView(depart(createWorld(42), 'bellwater'));
  render(
    <CommandDeck
      view={view}
      actions={actions}
      screenState={{ screen: 'map', selectedPortId: null }}
      quote={null}
      onOpenPrices={vi.fn()}
    />,
  );
  await user.click(screen.getByRole('button', { name: 'Advance to arrival' }));
  expect(actions.command).toHaveBeenCalledWith({ type: 'ADVANCE_TO_EVENT' });
  expect(screen.getByRole('link', { name: 'Fleet' })).toBeVisible();
});
```

Import `depart` and `quoteVoyage` from `@archipelago/simulation`. Reset all
action spies in `beforeEach`.

- [ ] **Step 2: Run the test and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/CommandDeck.test.tsx
```

Expected: FAIL because `CommandDeck.tsx` does not exist.

- [ ] **Step 3: Implement real context actions**

Use the following action matrix:

| Context | Actions |
| --- | --- |
| Docked Port workspace | Trade, Plot route, Contracts, Shipyard |
| Docked Map, no remote selection | Current port, Contracts, Fleet |
| Docked Map, quoted remote port | Sail to `<port>`, Compare prices, Contracts |
| Fleet workspace | Cargo, Plot route, Shipyard, Ledger |
| Contracts workspace | Port, Plot route, Fleet |
| Ledger workspace | Port, Fleet, Prices |
| At sea | Advance to arrival, Fleet, Contracts |

Implementation requirements:

- navigation actions use `ScreenLink`;
- Trade links to Port with `#market` and `PortScreen`'s market wrapper receives `id="market"`;
- Cargo links to Fleet with `#cargo` and the fleet cargo section receives `id="cargo"`;
- Sail and Advance dispatch existing commands through `useGameCommand`;
- Compare prices and Prices call `onOpenPrices`;
- do not render Repair, Details, or combat actions as disabled promises—those appear when their systems exist;
- show action errors inside `role="alert"`;
- use `className="command-deck"` and an accessible name `Context commands`;
- every control remains at least 48 by 48 CSS pixels.

- [ ] **Step 4: Run focused tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/CommandDeck.test.tsx apps/web/src/screens/PortScreen.test.tsx apps/web/src/screens/FleetScreen.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
rtk git add apps/web/src/app/CommandDeck.tsx apps/web/src/app/CommandDeck.test.tsx apps/web/src/screens/PortScreen.tsx apps/web/src/screens/PortScreen.test.tsx apps/web/src/screens/FleetScreen.tsx apps/web/src/screens/FleetScreen.test.tsx
rtk git commit -m "feat: add contextual game command deck"
```

---

### Task 7: Compose the shell and migrate the application

**Files:**

- Create: `apps/web/src/app/CommandDeckShell.tsx`
- Modify: `apps/web/src/app/App.tsx`
- Modify: `apps/web/src/app/App.test.tsx`
- Delete: `apps/web/src/app/Footer.tsx`
- Delete: `apps/web/src/app/StatusBar.tsx`
- Delete: `apps/web/src/screens/JournalScreen.tsx`

- [ ] **Step 1: Replace shell tests with the approved behavior**

Update `App.test.tsx` to assert:

1. initial map workspace and all four desktop HUD region landmarks;
2. `?screen=fleet` starts on Fleet;
3. clicking the Contracts link updates the URL and workspace;
4. selected map port writes `port=bellwater` and shows its Nassau voyage quote;
5. `1` through `5` navigate Map, Port, Fleet, Contracts, Ledger;
6. keyboard shortcuts do nothing while an input, textarea, select, or contenteditable element owns focus;
7. main workspace receives focus after client navigation;
8. More opens secondary mobile commands;
9. Captain's Log and Prices open and close;
10. the skip link targets `#game-workspace`.

Change all primary navigation queries from `button` to `link`.

- [ ] **Step 2: Run App tests and confirm RED**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/App.test.tsx
```

Expected: FAIL against the old shell.

- [ ] **Step 3: Implement `CommandDeckShell`**

Use this public contract:

```ts
export interface CommandDeckShellProps {
  view: GameView;
  actions: GameActions;
  screenState: ScreenState;
  intelligence: CommandIntelligence;
  quote: VoyageQuote | null;
  children: ReactNode;
}
```

The shell owns only transient overlays:

```ts
const [overlay, setOverlay] = useState<
  'more' | 'captains-log' | 'prices' | 'shortcuts' | null
>(null);
```

Its landmark order is:

```tsx
<div className="command-shell">
  <a className="skip-link" href="#game-workspace">
    Skip to workspace
  </a>
  <ResourceBar view={view} onOpenProfile={() => setOverlay('more')} />
  <NavigationRail active={screenState.screen} />
  <main
    id="game-workspace"
    ref={workspaceRef}
    tabIndex={-1}
    className="command-workspace"
  >
    <ErrorBoundary>{children}</ErrorBoundary>
  </main>
  <IntelligencePanel
    intelligence={intelligence}
    onOpenPrices={() => setOverlay('prices')}
  />
  <CommandDeck
    view={view}
    actions={actions}
    screenState={screenState}
    quote={quote}
    onOpenPrices={() => setOverlay('prices')}
  />
  <MobileNavigation
    active={screenState.screen}
    onOpenMore={() => setOverlay('more')}
  />
  {overlay === 'more' ? (
    <MoreDrawer
      open
      view={view}
      actions={actions}
      onClose={() => setOverlay(null)}
      onOpenCaptainsLog={() => setOverlay('captains-log')}
      onOpenPrices={() => setOverlay('prices')}
      onOpenShortcuts={() => setOverlay('shortcuts')}
    />
  ) : null}
  {overlay === 'captains-log' ? (
    <CaptainsLogDrawer
      intelligence={intelligence}
      onClose={() => setOverlay(null)}
      onOpenPrices={() => setOverlay('prices')}
    />
  ) : null}
  {overlay === 'prices' ? (
    <PricesModal view={view} onClose={() => setOverlay(null)} />
  ) : null}
  {overlay === 'shortcuts' ? (
    <KeyboardShortcutsModal onClose={() => setOverlay(null)} />
  ) : null}
</div>
```

Restore focus after client navigation without focusing on initial mount:

```ts
const previousScreen = useRef(screenState.screen);
useEffect(() => {
  if (previousScreen.current !== screenState.screen) {
    workspaceRef.current?.focus({ preventScroll: true });
    previousScreen.current = screenState.screen;
  }
}, [screenState.screen]);
```

Open shortcut help from the global `?` event and clean up the subscription:

```ts
useEffect(() => {
  const openShortcuts = () => setOverlay('shortcuts');
  window.addEventListener('archipelago:shortcuts', openShortcuts);
  return () =>
    window.removeEventListener('archipelago:shortcuts', openShortcuts);
}, []);
```

- [ ] **Step 4: Rewrite `App` as route-aware workspace composition**

Use:

```ts
const SCREEN_SHORTCUTS: Record<string, PrimaryScreenId> = {
  '1': 'map',
  '2': 'port',
  '3': 'fleet',
  '4': 'contracts',
  '5': 'ledger',
};
```

Then:

```ts
const screenState = useScreenState();
const selectedPortId = screenState.selectedPortId;
const { quote, quoteError } = useVoyageQuote(
  view,
  actions,
  selectedPortId,
);
const intelligence = useMemo(
  () => buildIntelligence(view, selectedPortId),
  [view, selectedPortId],
);
```

Keep a `Record<ScreenId, ReactNode>` for Map, Port, Fleet, Contracts, Ledger, and Shipyard. Pass the controlled map props from Task 2.

Keyboard handling must:

- ignore `event.defaultPrevented`, modifier keys, and repeat;
- ignore targets matching `input, textarea, select, [contenteditable="true"]`;
- navigate through `navigateToScreen`;
- dispatch a custom `archipelago:shortcuts` event for `?`, which the shell subscribes to with cleanup;
- call `preventDefault()` only when handling a known shortcut.

This keeps the global listener synchronized with URL state and avoids typing interference.

- [ ] **Step 5: Remove replaced components**

Delete:

- `Footer.tsx`;
- `StatusBar.tsx`;
- `JournalScreen.tsx`.

Before deletion, confirm all backup JSX exists in `BackupControls` and all journal display exists in `IntelligencePanel`/`CaptainsLogDrawer`.

- [ ] **Step 6: Run App and adjacent tests**

Run:

```bash
rtk pnpm exec vitest run apps/web/src/app/App.test.tsx apps/web/src/app/MoreDrawer.test.tsx apps/web/src/app/IntelligencePanel.test.tsx apps/web/src/app/CommandDeck.test.tsx
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
rtk git add apps/web/src/app/App.tsx apps/web/src/app/App.test.tsx apps/web/src/app/CommandDeckShell.tsx apps/web/src/app/Footer.tsx apps/web/src/app/StatusBar.tsx apps/web/src/screens/JournalScreen.tsx
rtk git commit -m "feat: compose maritime command deck shell"
```

---

### Task 8: Add responsive frame styling and accessibility acceptance

**Files:**

- Modify: `apps/web/src/styles/index.css`
- Create: `tests/e2e/command-deck.spec.ts`
- Modify: `tests/e2e/keyboard.spec.ts`
- Modify: `tests/e2e/trading-loop.spec.ts`
- Modify: `tests/e2e/persistence.spec.ts`

- [ ] **Step 1: Write the failing browser acceptance tests**

Create `tests/e2e/command-deck.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

test('desktop exposes the persistent four-region command deck', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop');
  await page.goto('/?screen=fleet');

  await expect(page.getByRole('banner')).toContainText('Saved locally');
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByLabel('Intelligence')).toBeVisible();
  await expect(page.getByLabel('Context commands')).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Mobile primary' }),
  ).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Fleet' })).toBeVisible();
});

test('mobile uses four destinations, drawers, and safe touch targets', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile');
  await page.goto('/');

  await expect(
    page.getByRole('navigation', { name: 'Mobile primary' }),
  ).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Primary' }),
  ).toBeHidden();
  await expect(page.getByLabel('Intelligence')).toBeHidden();

  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: "Captain's Log" }).click();
  await expect(
    page.getByRole('heading', { name: "Captain's Log" }),
  ).toBeVisible();

  const undersized = await page
    .locator('a:visible, button:visible, input:visible')
    .evaluateAll((controls) =>
      controls
        .map((control) => control.getBoundingClientRect())
        .filter(({ width, height }) => width < 48 || height < 48).length,
    );
  expect(undersized).toBe(0);
});

test('workspace and selected port restore from the URL', async ({ page }) => {
  await page.goto('/?screen=map&port=azurehaven');
  await expect(page.getByText('Market comparison: Tortuga')).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();
  await expect(page.getByText('Market comparison: Tortuga')).toBeVisible();
});
```

The configured Playwright project names are `desktop` and `mobile`.

- [ ] **Step 2: Run the new browser test and confirm RED**

Run:

```bash
rtk pnpm exec playwright test tests/e2e/command-deck.spec.ts
```

Expected: FAIL before CSS/layout integration.

- [ ] **Step 3: Add named HUD classes**

Add CSS using the existing tokens:

```css
.command-shell {
  min-height: 100dvh;
  display: grid;
  grid-template:
    'resources' auto
    'workspace' minmax(0, 1fr)
    'deck' auto
    'mobile-nav' auto / minmax(0, 1fr);
  padding-bottom: env(safe-area-inset-bottom);
}

.command-resource-bar {
  grid-area: resources;
}

.command-workspace {
  grid-area: workspace;
  min-width: 0;
  overflow: auto;
  scroll-padding-bottom: 9rem;
}

.command-navigation-rail,
.command-intelligence-panel {
  display: none;
}

.command-deck {
  grid-area: deck;
  position: sticky;
  bottom: calc(4rem + env(safe-area-inset-bottom));
  z-index: 40;
}

.command-mobile-navigation {
  grid-area: mobile-nav;
  position: sticky;
  bottom: 0;
  z-index: 50;
  padding-bottom: env(safe-area-inset-bottom);
}

@media (min-width: 64rem) {
  .command-shell {
    height: 100dvh;
    grid-template:
      'resources resources resources' auto
      'navigation workspace intelligence' minmax(0, 1fr)
      'navigation deck intelligence' auto /
      12rem minmax(0, 1fr) 20rem;
    padding-bottom: 0;
    overflow: hidden;
  }

  .command-navigation-rail {
    grid-area: navigation;
    display: block;
    overflow-y: auto;
  }

  .command-intelligence-panel {
    grid-area: intelligence;
    display: block;
    overflow-y: auto;
  }

  .command-mobile-navigation {
    display: none;
  }

  .command-deck {
    bottom: auto;
  }
}
```

Extend these structural rules with the approved wood/brass/parchment styling already present in `StatusBar`, `Navigation`, and `Footer`. Move styles; do not duplicate the old shell.

Add:

```css
.skip-link {
  position: fixed;
  top: 0.5rem;
  left: 0.5rem;
  z-index: 100;
  transform: translateY(-200%);
}

.skip-link:focus {
  transform: translateY(0);
}

.command-workspace:focus {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}
```

In `prefers-contrast: more`, remove decorative textures and strengthen frame/focus borders. In `prefers-reduced-motion: reduce`, retain the existing global override and prevent drawer slide transforms. Never hide required labels based on width.

- [ ] **Step 4: Update existing browser journeys**

In `keyboard.spec.ts` and `trading-loop.spec.ts`:

- use `getByRole('link', { name: 'Port', exact: true })`, Map, Fleet, and Ledger for primary navigation;
- use context-deck links where the mobile primary nav intentionally omits Contracts/Ledger;
- keep trade modal button selectors unchanged;
- preserve the 48-pixel check, expanding it to visible links and form controls;
- after keyboard navigation, assert `page.getByRole('main')` is focused.

In `persistence.spec.ts`, add:

```ts
await page.getByRole('link', { name: 'Ledger', exact: true }).click();
await expect(page).toHaveURL(/screen=ledger/);
await page.reload();
await expect(page.getByRole('heading', { name: 'Ledger' })).toBeVisible();
```

- [ ] **Step 5: Run browser acceptance**

Run:

```bash
rtk pnpm exec playwright test tests/e2e/command-deck.spec.ts tests/e2e/keyboard.spec.ts tests/e2e/trading-loop.spec.ts tests/e2e/persistence.spec.ts
```

Expected: PASS in desktop and 360×800 mobile projects.

- [ ] **Step 6: Run focused frontend verification**

Run:

```bash
rtk pnpm exec vitest run apps/web/src
rtk pnpm typecheck
rtk pnpm lint
```

Expected: all PASS with no TypeScript or ESLint errors.

- [ ] **Step 7: Commit**

```bash
rtk git add apps/web/src/styles/index.css tests/e2e/command-deck.spec.ts tests/e2e/keyboard.spec.ts tests/e2e/trading-loop.spec.ts tests/e2e/persistence.spec.ts
rtk git commit -m "test: verify responsive command deck journeys"
```

---

### Task 9: Complete the Milestone 1 gate

**Files:**

- Modify only if verification exposes a Milestone 1 regression.

- [ ] **Step 1: Confirm there are no stale shell references**

Run:

```bash
rtk rg -n "Footer|StatusBar|JournalScreen|screen: 'journal'|1-7" apps/web/src tests
```

Expected: no imports/usages of deleted components and no obsolete shortcut copy.

- [ ] **Step 2: Confirm this milestone did not cross system boundaries**

Run:

```bash
rtk git diff cd4c7d0..HEAD -- packages/simulation packages/content apps/web/src/persistence apps/web/src/game/game-controller.ts
```

Expected: no output. UI code may import public types/functions, but this milestone must not modify the simulation, content, persistence, or controller.

- [ ] **Step 3: Run formatting and whitespace checks**

Run:

```bash
rtk pnpm exec prettier --check apps/web/src tests/e2e docs/superpowers/plans/2026-07-30-maritime-command-deck.md
rtk git diff --check
```

Expected: PASS and no whitespace errors.

- [ ] **Step 4: Run the complete repository gate**

Run:

```bash
rtk pnpm verify
```

Expected:

- formatting passes;
- lint passes;
- TypeScript passes;
- all Vitest suites pass;
- production build passes;
- the current compressed application remains under the 12 MB bundle budget;
- all Playwright projects pass, including the complete trade/travel loop, persistence, PWA, keyboard, and command-deck acceptance.

- [ ] **Step 5: Inspect final scope**

Run:

```bash
rtk git status --short
rtk git log --oneline --decorate -10
```

Expected: only pre-existing untracked user assets remain; Milestone 1 changes are committed in focused conventional commits.

- [ ] **Step 6: Final milestone commit if verification required tracked fixes**

If verification required small tracked corrections:

```bash
rtk git add apps/web/src/app/CommandDeckShell.tsx tests/e2e/command-deck.spec.ts
rtk git commit -m "fix: complete command deck verification"
```

The two paths above apply only if those exact files changed. If verification
corrected other Milestone 1 files, stage those explicit paths instead. Never
stage all changes, and do not create an empty commit.

---

## Milestone 1 Exit Checklist

- [ ] Desktop exposes resource bar, primary rail, intelligence rail, workspace, and context deck simultaneously.
- [ ] Mobile exposes compact resources, Map/Port/Fleet/More, Captain's Log drawer, and sticky context actions without side rails.
- [ ] Workspace and selected-port state survive reload and browser back/forward.
- [ ] Shipyard is contextual and Journal is represented as Captain's Log.
- [ ] Every visible required navigation item has a text label.
- [ ] Every interactive mobile target is at least 48 CSS pixels.
- [ ] Keyboard shortcuts avoid text-entry controls and focus the new workspace.
- [ ] The skip link reaches the workspace.
- [ ] `Saved locally` is announced politely and `Guest` is visible in the captain profile.
- [ ] Market comparison, deadlines, voyage state, and five recent events derive only from `GameView`.
- [ ] No simulation, persistence schema, cloud behavior, Pixi map renderer, or asset pipeline changed.
- [ ] `rtk pnpm verify` and `rtk git diff --check` pass.

Stop here. Do not begin Player Accounts and Cloud Continuation until Milestone 1 is implemented, verified, and reviewed.
