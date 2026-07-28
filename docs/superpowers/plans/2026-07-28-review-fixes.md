# Review Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all confirmed bugs from the 2026-07-28 code/UI review of Archipelago Ledger (modal layering, contract expiry, stale quotes, a11y, lint), plus the safe refactors and performance hardening (history caps, save-pipeline dedupe).

**Architecture:** The app is a pnpm monorepo: `packages/simulation` (deterministic pure-TS game engine, no DOM), `packages/content` (static game data), `apps/web` (React 19 + Vite + Tailwind v4 frontend talking to the simulation over a Web Worker). Persistence is IndexedDB via Dexie; optional Supabase cloud sync. Tests: Vitest + Testing Library (jsdom, with `// @vitest-environment jsdom` pragma per file) and Playwright e2e.

**Tech Stack:** TypeScript, React 19, Tailwind CSS v4, Vitest 4, Playwright, Dexie, Zod.

**Key facts an implementer must know:**

- Run one unit test file: `pnpm exec vitest run <path>`
- Typecheck: `pnpm typecheck` · Lint: `pnpm lint` · Unit tests: `pnpm test`
- Run one e2e file: `pnpm exec playwright test <path>` (Playwright auto-starts the dev server per `playwright.config.ts`)
- Full gate: `pnpm verify` (format + lint + typecheck + test + build + bundle budget + e2e)
- jsdom unit tests start each test file with `// @vitest-environment jsdom` and `import '../test/setup';` (adjust relative depth). Persistence tests also `import 'fake-indexeddb/auto';`
- Screen tests build state with `toGameView(createWorld(42))` from `@archipelago/simulation` and mutate the view object directly
- Mocked `GameActions` shape used by every screen test: `{ command, quoteTrade, quoteVoyage, exportBackup, importBackup, startNewGame }` (all `vi.fn()`)
- Commit style: conventional commits (`fix:`, `feat:`, `refactor:`, `chore:`)

**Explicitly deferred (do NOT implement, by design):**

- Cloud-save authentication (review #16): needs a product decision (anonymous sign-in vs. removing the feature). The sync stays safely inert.
- New nav icon assets: requires artwork, not code. Labels are fixed instead (Task 12).
- PIXI map scene `update()` method instead of rebuild: perf follow-up; current rebuild is acceptable.
- `diffGameView` reference-compare optimization: does not work — every command `structuredClone`s the whole state, so all references change every time. History caps (Task 2) bound the real cost instead.
- Removing `lastSettlementDay` (write-only field): requires a save-schema version bump; not worth it.
- Design-level changes (status bar compression, market trend arrows, at-sea progress bar, port-discovery visibility): need a design pass, not a bug-fix plan.

---

### Task 1: Expire accepted contracts when a voyage completes

`advanceToNextEvent` in `packages/simulation/src/travel.ts` advances world time through the whole voyage but never calls `expireContracts` — only `depart()` does. Accepted contracts whose deadline passes mid-voyage stay in `accepted` limbo: the UI shows an enabled "Complete contract" button that then fails.

**Files:**
- Modify: `packages/simulation/src/travel.ts:99-121`
- Test: `packages/simulation/src/travel.test.ts`

- [ ] **Step 1: Write the failing test**

Replace the import line at the top of `packages/simulation/src/travel.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  acceptContract,
  advanceToNextEvent,
  createWorld,
  depart,
  quoteVoyage,
} from './index';
```

Add this test inside the existing `describe('voyages', ...)` block:

```ts
  it('fails accepted contracts whose deadline passed during the voyage', () => {
    let state = createWorld(11);
    const contract = state.contracts.find(
      (candidate) => candidate.sourcePortId === 'azurehaven',
    );
    if (!contract) throw new Error('Expected local contract');
    state = acceptContract(state, contract.id);

    const sailing = depart(state, 'coral-reach');
    if (sailing.location.kind !== 'at-sea') {
      throw new Error('Expected an active voyage');
    }
    // Force the deadline to fall inside the voyage window.
    const expiring = sailing.contracts.find(
      (candidate) => candidate.id === contract.id,
    );
    if (!expiring) throw new Error('Expected the accepted contract');
    expiring.deadlineHour = sailing.location.voyage.departureHour + 1;

    const arrived = advanceToNextEvent(sailing);

    expect(
      arrived.contracts.find((candidate) => candidate.id === contract.id)
        ?.status,
    ).toBe('failed');
    expect(
      arrived.journal.some(
        (entry) =>
          entry.level === 'interrupt' && entry.message.includes(contract.id),
      ),
    ).toBe(true);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run packages/simulation/src/travel.test.ts`
Expected: FAIL — the new test sees status `'accepted'` instead of `'failed'`.

- [ ] **Step 3: Write minimal implementation**

In `packages/simulation/src/travel.ts`, change the end of `advanceToNextEvent` from:

```ts
  assertWorldInvariants(state);
  return state;
}
```

to:

```ts
  assertWorldInvariants(state);
  return expireContracts(state);
}
```

(`expireContracts` is already imported at the top of the file.)

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec vitest run packages/simulation/src/travel.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add packages/simulation/src/travel.ts packages/simulation/src/travel.test.ts
git commit -m "fix: expire accepted contracts when a voyage completes"
```

---

### Task 2: Cap journal and ledger history growth

`commandJournal` is trimmed to 100 entries (`packages/simulation/src/commands.ts:48`), but `journal` and `ledger` grow forever. Every command pays for them: `toGameView` structured-clones them, `diffGameView` JSON-stringifies them, and every save/cloud payload includes them. Cap journal at 200 and ledger at 500 entries.

**Files:**
- Modify: `packages/simulation/src/model.ts`
- Modify: `packages/simulation/src/commands.ts:41-49`
- Test: `packages/simulation/src/commands.test.ts` (new)

- [ ] **Step 1: Write the failing test**

Create `packages/simulation/src/commands.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  createWorld,
  executeCommand,
  MAX_JOURNAL_ENTRIES,
  MAX_LEDGER_ENTRIES,
} from './index';

describe('executeCommand history caps', () => {
  it('trims journal and ledger to their retention limits', () => {
    let state = createWorld(42);
    state.player.money = 1_000_000;

    for (let index = 0; index < MAX_LEDGER_ENTRIES + 50; index += 1) {
      state = executeCommand(state, {
        type: 'TRADE',
        intent: {
          goodId: 'grain',
          side: index % 2 === 0 ? 'buy' : 'sell',
          quantity: 1,
        },
      });
    }

    expect(state.journal).toHaveLength(MAX_JOURNAL_ENTRIES);
    expect(state.ledger).toHaveLength(MAX_LEDGER_ENTRIES);
    expect(state.commandJournal).toHaveLength(100);
    expect(state.journal.at(-1)?.message).toContain('Sold');
    expect(state.commandJournal.at(-1)?.revision).toBe(state.revision);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run packages/simulation/src/commands.test.ts`
Expected: FAIL — `MAX_JOURNAL_ENTRIES is not exported` / import error.

- [ ] **Step 3: Write minimal implementation**

In `packages/simulation/src/model.ts`, add after the `SCHEMA_VERSION`/`SIMULATION_VERSION`/`CONTENT_VERSION` constants (line 10):

```ts
export const MAX_JOURNAL_ENTRIES = 200;
export const MAX_LEDGER_ENTRIES = 500;
```

In `packages/simulation/src/commands.ts`, add the import at the top:

```ts
import { MAX_JOURNAL_ENTRIES, MAX_LEDGER_ENTRIES } from './model';
```

and change the end of `executeCommand` from:

```ts
  state.commandJournal = state.commandJournal.slice(-100);
  return state;
}
```

to:

```ts
  state.commandJournal = state.commandJournal.slice(-100);
  state.journal = state.journal.slice(-MAX_JOURNAL_ENTRIES);
  state.ledger = state.ledger.slice(-MAX_LEDGER_ENTRIES);
  return state;
}
```

(`./model` is already imported for the `WorldState` type — merge the named imports into one statement.)

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec vitest run packages/simulation`
Expected: PASS — all simulation tests including the new one.

- [ ] **Step 5: Commit**

```bash
git add packages/simulation/src/model.ts packages/simulation/src/commands.ts packages/simulation/src/commands.test.ts
git commit -m "feat: cap journal and ledger history to retention limits"
```

---

### Task 3: Shared native-dialog `Modal` + TradeSheet migration (fixes z-index + Escape + focus)

Root cause of the worst UI bug: `Navigation` uses `z-50`, `PricesModal` `z-20`, `TradeSheet` `z-10`, so the nav paints **over** both dialogs (on phones it covers the trade sheet's Confirm button). The TradeSheet is also a non-modal `<dialog open>`: Escape doesn't close it, focus never enters it, and its "backdrop" is a decorative box-shadow.

Fix: a shared `Modal` component using the native `<dialog>` + `showModal()`. Top-layer rendering beats every z-index; the `cancel` event handles Escape; focus moves into the dialog automatically. The TradeSheet keeps its exact visual design.

**Files:**
- Create: `apps/web/src/components/Modal.tsx`
- Test: `apps/web/src/components/Modal.test.tsx` (new)
- Modify: `apps/web/src/trade/TradeSheet.tsx` (wrapper element only)
- Modify: `apps/web/src/styles/index.css` (add `dialog::backdrop` rule)

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/components/Modal.test.tsx`:

```tsx
// @vitest-environment jsdom
import '../test/setup';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

describe('Modal', () => {
  it('opens as a modal dialog labelled by its heading', () => {
    render(
      <Modal labelledBy="test-heading" onClose={vi.fn()}>
        <h2 id="test-heading">Test dialog</h2>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Test dialog' });
    expect(dialog).toBeVisible();
    expect(dialog).toHaveProperty('open', true);
  });

  it('closes on the native cancel event', () => {
    const onClose = vi.fn();
    render(
      <Modal labelledBy="test-heading" onClose={onClose}>
        <h2 id="test-heading">Test dialog</h2>
      </Modal>,
    );
    fireEvent(screen.getByRole('dialog'), new Event('cancel'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when Escape is pressed', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Modal labelledBy="test-heading" onClose={onClose}>
        <h2 id="test-heading">Test dialog</h2>
      </Modal>,
    );
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run apps/web/src/components/Modal.test.tsx`
Expected: FAIL — `Cannot find module './Modal'`.

- [ ] **Step 3: Write the Modal component**

Create `apps/web/src/components/Modal.tsx`:

```tsx
import { useEffect, useRef, type ReactNode } from 'react';

export function Modal({
  labelledBy,
  onClose,
  className,
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();

    const handleCancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    // jsdom does not dispatch the native `cancel` event for Escape, so listen
    // for the key as well. Both paths call the same idempotent onClose.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    dialog.addEventListener('cancel', handleCancel);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <dialog ref={dialogRef} aria-labelledby={labelledBy} className={className}>
      {children}
    </dialog>
  );
}
```

- [ ] **Step 4: Run Modal tests to verify they pass**

Run: `pnpm exec vitest run apps/web/src/components/Modal.test.tsx`
Expected: PASS (3 tests). If `dialog.showModal is not a function` appears, the jsdom version is too old — this repo pins jsdom 30 which supports it.

- [ ] **Step 5: Migrate TradeSheet onto Modal**

In `apps/web/src/trade/TradeSheet.tsx`, add the import:

```tsx
import { Modal } from '../components/Modal';
```

Replace the outer element — everything from `<dialog` through `</dialog>` — keeping the entire `<form>` and its contents unchanged:

```tsx
  return (
    <Modal
      labelledBy={headingId}
      onClose={onClose}
      className="fixed inset-x-0 top-auto bottom-0 mx-auto w-[min(100%-1rem,32rem)] max-h-[calc(100dvh-1rem)] overflow-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-700 p-4 text-foam shadow-[inset_0_0_0_2px_var(--color-wood-900)] lg:top-0 lg:my-auto lg:h-fit lg:max-h-[calc(100dvh-2rem)]"
    >
      <form onSubmit={(event) => void submit(event)}>
        {/* ...existing form content unchanged... */}
      </form>
    </Modal>
  );
```

Notes on what changed vs. the old `<dialog open>` class list (do not keep these):
- Removed `z-10` (top layer needs no z-index) and the fake backdrop `0_0_0_100vmax_rgb(0_0_0_/_0.6)` box-shadow.
- Added `inset-x-0 top-auto` because a modal dialog's UA styles and the Tailwind preflight leave vertical positioning to us.

- [ ] **Step 6: Add the backdrop rule**

Append to `apps/web/src/styles/index.css`:

```css
/* Native dialogs render in the top layer; the dim lives behind them. */
dialog::backdrop {
  background: rgb(0 0 0 / 0.6);
}
```

- [ ] **Step 7: Run TradeSheet and App tests**

Run: `pnpm exec vitest run apps/web/src/trade apps/web/src/app`
Expected: PASS — existing TradeSheet/App tests are unchanged and still green.

- [ ] **Step 8: Run the e2e trade flow against real Chromium**

Run: `pnpm exec playwright test tests/e2e/trading-loop.spec.ts tests/e2e/keyboard.spec.ts`
Expected: PASS — `getByRole('dialog')` matches the native dialog, and the purchase flow still works.

- [ ] **Step 9: Commit**

```bash
git add apps/web/src/components/Modal.tsx apps/web/src/components/Modal.test.tsx apps/web/src/trade/TradeSheet.tsx apps/web/src/styles/index.css
git commit -m "fix: render trade sheet as a native modal dialog above navigation"
```

---

### Task 4: Migrate PricesModal to `Modal`, fix contrast and screen-reader labels

The hand-rolled focus trap in `PricesModal` becomes unnecessary with the native dialog. The same change fixes the sidebar painting over the modal's left strip (z-20 < z-50). Also fixes: `text-red-300` on parchment (~1.5:1 contrast), green/red-only coding, and screen readers hearing bare "11 10" with no buy/sell meaning.

**Files:**
- Modify: `apps/web/src/app/PricesModal.tsx` (full rewrite)
- Test: `apps/web/src/app/App.test.tsx` (add one test)

- [ ] **Step 1: Write the failing test**

In `apps/web/src/app/App.test.tsx`, add `within` to the testing-library import:

```ts
import { render, screen, within } from '@testing-library/react';
```

Add this test at the end of the `describe('App shell', ...)` block:

```tsx
  it('labels buy and sell prices accessibly and marks the current port', async () => {
    const user = userEvent.setup();
    render(<App view={toGameView(createWorld(42))} actions={actions} />);

    await user.click(screen.getByRole('button', { name: 'Prices' }));
    const currentRowHeader = screen.getByRole('rowheader', {
      name: /Azurehaven/,
    });
    expect(currentRowHeader).toHaveTextContent('current port');
    const row = currentRowHeader.closest('tr');
    if (!row) throw new Error('Expected a table row');
    const firstPriceCell = within(row).getAllByRole('cell')[0];
    if (!firstPriceCell) throw new Error('Expected a price cell');
    expect(firstPriceCell).toHaveTextContent(/^Buy \d+ \/ Sell \d+$/);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run apps/web/src/app/App.test.tsx`
Expected: FAIL — no "current port" text / no "Buy "/"Sell " labels yet.

- [ ] **Step 3: Rewrite PricesModal**

Replace the entire contents of `apps/web/src/app/PricesModal.tsx` with:

```tsx
import { GOODS, PORTS_BY_ID } from '@archipelago/content';
import { priceAtStock, type GameView } from '@archipelago/simulation';
import { useId } from 'react';
import { Modal } from '../components/Modal';

export function PricesModal({
  view,
  onClose,
}: {
  view: GameView;
  onClose: () => void;
}) {
  const headingId = useId();
  const currentPortId =
    view.location.kind === 'docked' ? view.location.portId : null;
  const portIds = view.discoveredPortIds
    .slice()
    .sort((a, b) => PORTS_BY_ID[a].name.localeCompare(PORTS_BY_ID[b].name));

  return (
    <Modal
      labelledBy={headingId}
      onClose={onClose}
      className="fixed inset-x-0 top-0 bottom-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[min(100%-2rem,72rem)] overflow-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-700 p-1 text-foam shadow-[inset_0_0_0_2px_var(--color-wood-900),0_6px_0_rgb(0_0_0_/_0.4)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]"
    >
      <div className="flex items-center justify-between gap-4 border-b-(--spacing-frame-border) border-brass p-3 px-4">
        <h2
          id={headingId}
          className="m-0 text-parchment tracking-wide [text-shadow:0_2px_0_rgb(0_0_0_/_0.45)]"
        >
          Market prices
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close prices"
          className="ledger-btn px-5 py-3"
        >
          <span className="ledger-btn-text text-lg leading-none">✕</span>
        </button>
      </div>

      <div className="m-3 overflow-x-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-parchment to-[#e6c88f] p-1 shadow-[inset_0_0_0_2px_var(--color-wood-500),0_4px_0_rgb(0_0_0_/_0.35)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]">
        <table className="w-full border-collapse text-ink">
          <caption className="p-2 text-left font-bold tracking-wide">
            Buy and sell prices in discovered ports
          </caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="border-b-(--spacing-frame-border) border-wood-500 p-2 text-left"
              >
                Port
              </th>
              {GOODS.map((good) => (
                <th
                  key={good.id}
                  scope="col"
                  className="border-b-(--spacing-frame-border) border-wood-500 p-2 text-center whitespace-nowrap"
                >
                  {good.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {portIds.map((portId) => {
              const market = view.markets[portId];
              if (!market) return null;
              const isCurrent = portId === currentPortId;
              return (
                <tr
                  key={portId}
                  className={isCurrent ? 'bg-parchment-deep/40' : undefined}
                >
                  <th
                    scope="row"
                    className="border-b-2 border-parchment-deep p-2 text-left"
                  >
                    {PORTS_BY_ID[portId].name}
                    {isCurrent ? (
                      <span className="sr-only"> (current port)</span>
                    ) : null}
                  </th>
                  {GOODS.map((good) => {
                    const buy = priceAtStock(
                      good.id,
                      market.stock[good.id],
                      'buy',
                    );
                    const sell = priceAtStock(
                      good.id,
                      market.stock[good.id],
                      'sell',
                    );
                    return (
                      <td
                        key={good.id}
                        className="border-b-2 border-parchment-deep p-2 text-center whitespace-nowrap"
                      >
                        <span className="sr-only">Buy </span>
                        <span className="font-bold text-green-800">{buy}</span>
                        <span aria-hidden="true"> / </span>
                        <span className="sr-only">Sell </span>
                        <span className="font-bold text-red-800">{sell}</span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
```

What was deliberately removed: the `useEffect` focus trap, `closeRef`, `headingRef`, the fixed overlay div, and the per-cell `title` attributes (the sr-only labels replace them).

- [ ] **Step 4: Run App tests to verify they pass**

Run: `pnpm exec vitest run apps/web/src/app/App.test.tsx`
Expected: PASS (6 tests) — including the pre-existing "closes the prices modal with Escape" test, which now passes through the Modal component.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/app/PricesModal.tsx apps/web/src/app/App.test.tsx
git commit -m "fix: native prices dialog with readable, labeled prices"
```

---

### Task 5: Clear the stale voyage quote when the destination changes

In `MapScreen`, selecting a new destination leaves the **previous** destination's quote (with a working Depart button bound to `quote.to`) on screen until the new quote resolves. The player can depart to the wrong port.

**Files:**
- Modify: `apps/web/src/screens/MapScreen.tsx:64-85`
- Test: `apps/web/src/screens/MapScreen.test.tsx`

- [ ] **Step 1: Write the failing test**

In `apps/web/src/screens/MapScreen.test.tsx`, add a type import below the existing value import from `'@archipelago/simulation'`:

```ts
import type { VoyageQuote } from '@archipelago/simulation';
```

Add this test inside `describe('MapScreen', ...)`:

```tsx
  it('clears the previous quote while a new route is being quoted', async () => {
    const user = userEvent.setup();
    let resolveSecond: ((quote: VoyageQuote) => void) | undefined;
    const quoteVoyage = vi
      .fn()
      .mockResolvedValueOnce({
        routeId: 'azurehaven-bellwater',
        from: 'azurehaven',
        to: 'bellwater',
        hours: 18,
        cost: 3,
        risk: 'low',
        discoversPort: true,
      })
      .mockImplementationOnce(
        () =>
          new Promise<VoyageQuote>((resolve) => {
            resolveSecond = resolve;
          }),
      );

    render(
      <MapScreen
        view={toGameView(createWorld(42))}
        actions={{
          command: vi.fn(),
          quoteTrade: vi.fn(),
          quoteVoyage,
          exportBackup: vi.fn(),
          importBackup: vi.fn(),
          startNewGame: vi.fn(),
        }}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Plot route to Bellwater' }),
    );
    expect(await screen.findByText(/18 hours/)).toBeVisible();

    await user.click(
      screen.getByRole('button', { name: 'Plot route to Coral Reach' }),
    );
    expect(screen.queryByText(/18 hours/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Depart' }),
    ).not.toBeInTheDocument();

    resolveSecond?.({
      routeId: 'azurehaven-coral-reach',
      from: 'azurehaven',
      to: 'coral-reach',
      hours: 12,
      cost: 3,
      risk: 'low',
      discoversPort: true,
    });
    expect(await screen.findByText(/12 hours/)).toBeVisible();
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run apps/web/src/screens/MapScreen.test.tsx`
Expected: FAIL — the stale "18 hours" text is still in the document after selecting Coral Reach.

- [ ] **Step 3: Write minimal implementation**

In `apps/web/src/screens/MapScreen.tsx`, change the quote effect from:

```ts
  useEffect(() => {
    if (!selected || view.location.kind !== 'docked') {
      setQuote(null);
      return;
    }
```

to:

```ts
  useEffect(() => {
    setQuote(null);
    if (!selected || view.location.kind !== 'docked') {
      return;
    }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec vitest run apps/web/src/screens/MapScreen.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/screens/MapScreen.tsx apps/web/src/screens/MapScreen.test.tsx
git commit -m "fix: clear stale voyage quote when the destination changes"
```

---

### Task 6: `formatHour` helpers and readable times in StatusBar, MapScreen, JournalScreen

The UI shows raw world hours ("by hour 90", "arr. 126", "Hour 12:"). Add two pure helpers and adopt them in the three screens touched here; Contracts and Ledger get them in Tasks 8 and 10.

**Files:**
- Create: `apps/web/src/lib/format-hour.ts`
- Test: `apps/web/src/lib/format-hour.test.ts` (new)
- Modify: `apps/web/src/app/StatusBar.tsx:16-26`
- Modify: `apps/web/src/screens/MapScreen.tsx:92-95`
- Modify: `apps/web/src/screens/JournalScreen.tsx:32`

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/lib/format-hour.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { formatHour, formatHoursRemaining } from './format-hour';

describe('formatHour', () => {
  it('formats world hours as day and clock time', () => {
    expect(formatHour(0)).toBe('Day 1, 00:00');
    expect(formatHour(12)).toBe('Day 1, 12:00');
    expect(formatHour(90)).toBe('Day 4, 18:00');
  });
});

describe('formatHoursRemaining', () => {
  it('formats remaining hours compactly', () => {
    expect(formatHoursRemaining(100)).toBe('4d 4h left');
    expect(formatHoursRemaining(48)).toBe('2d left');
    expect(formatHoursRemaining(18)).toBe('18h left');
    expect(formatHoursRemaining(0)).toBe('overdue');
    expect(formatHoursRemaining(-3)).toBe('overdue');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run apps/web/src/lib/format-hour.test.ts`
Expected: FAIL — `Cannot find module './format-hour'`.

- [ ] **Step 3: Write the helpers**

Create `apps/web/src/lib/format-hour.ts`:

```ts
export function formatHour(hour: number): string {
  const day = Math.floor(hour / 24) + 1;
  const hourOfDay = hour % 24;
  return `Day ${day}, ${String(hourOfDay).padStart(2, '0')}:00`;
}

export function formatHoursRemaining(hours: number): string {
  if (hours <= 0) return 'overdue';
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  if (days === 0) return `${rest}h left`;
  return rest === 0 ? `${days}d left` : `${days}d ${rest}h left`;
}
```

- [ ] **Step 4: Run helper tests to verify they pass**

Run: `pnpm exec vitest run apps/web/src/lib/format-hour.test.ts`
Expected: PASS (2 tests)

- [ ] **Step 5: Adopt in StatusBar, MapScreen, JournalScreen**

`apps/web/src/app/StatusBar.tsx` — add the import and update `LocationLabel`:

```tsx
import { formatHour } from '../lib/format-hour';
```

```tsx
function LocationLabel({ view }: { view: GameView }) {
  if (view.location.kind === 'at-sea') {
    const { voyage } = view.location;
    return (
      <p>
        To {PORTS_BY_ID[voyage.to].name} · arrives{' '}
        {formatHour(voyage.arrivalHour)}
      </p>
    );
  }
  return <p>{PORTS_BY_ID[view.location.portId].name}</p>;
}
```

`apps/web/src/screens/MapScreen.tsx` — add the import and update the at-sea paragraph:

```tsx
import { formatHour } from '../lib/format-hour';
```

```tsx
        <p>
          Sailing from {PORTS_BY_ID[voyage.from].name} to{' '}
          {PORTS_BY_ID[voyage.to].name}; arrival{' '}
          {formatHour(voyage.arrivalHour)}.
        </p>
```

`apps/web/src/screens/JournalScreen.tsx` — add the import and change the list item:

```tsx
import { formatHour } from '../lib/format-hour';
```

```tsx
            {formatHour(entry.hour)}: {entry.message}
```

- [ ] **Step 6: Run all affected tests**

Run: `pnpm exec vitest run apps/web/src`
Expected: PASS — no existing test asserts on the old "Hour N" / "arr. N" strings.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/lib/format-hour.ts apps/web/src/lib/format-hour.test.ts apps/web/src/app/StatusBar.tsx apps/web/src/screens/MapScreen.tsx apps/web/src/screens/JournalScreen.tsx
git commit -m "feat: format world hours as day and clock time"
```

---

### Task 7: Extract the duplicated `runCommand` error handling into `useGameCommand`

`PortScreen`, `ContractsScreen`, and `MapScreen` each carry an identical `runCommand` + `actionError` useState block. Extract it once; Tasks 8 and 9 then build on the hook. This is a behavior-preserving refactor guarded by the existing screen tests.

**Files:**
- Create: `apps/web/src/game/use-game-command.ts`
- Test: `apps/web/src/game/use-game-command.test.tsx` (new)
- Modify: `apps/web/src/screens/PortScreen.tsx`
- Modify: `apps/web/src/screens/ContractsScreen.tsx`
- Modify: `apps/web/src/screens/MapScreen.tsx`

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/game/use-game-command.test.tsx`:

```tsx
// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { GameActions } from './game-context';
import { useGameCommand } from './use-game-command';

function Probe({ actions }: { actions: GameActions }) {
  const { actionError, runCommand } = useGameCommand(actions, 'Fallback');
  return (
    <div>
      {actionError ? <p role="alert">{actionError}</p> : null}
      <button
        type="button"
        onClick={() => void runCommand({ type: 'ADVANCE_TO_EVENT' })}
      >
        go
      </button>
    </div>
  );
}

describe('useGameCommand', () => {
  it('surfaces command errors and clears them on the next run', async () => {
    const user = userEvent.setup();
    const command = vi
      .fn()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue(undefined);
    const actions: GameActions = {
      command,
      quoteTrade: vi.fn(),
      quoteVoyage: vi.fn(),
      exportBackup: vi.fn(),
      importBackup: vi.fn(),
      startNewGame: vi.fn(),
    };

    render(<Probe actions={actions} />);
    await user.click(screen.getByRole('button', { name: 'go' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('boom');

    await user.click(screen.getByRole('button', { name: 'go' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('uses the fallback message for non-Error rejections', async () => {
    const user = userEvent.setup();
    const actions: GameActions = {
      command: vi.fn().mockRejectedValue('nope'),
      quoteTrade: vi.fn(),
      quoteVoyage: vi.fn(),
      exportBackup: vi.fn(),
      importBackup: vi.fn(),
      startNewGame: vi.fn(),
    };

    render(<Probe actions={actions} />);
    await user.click(screen.getByRole('button', { name: 'go' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Fallback');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run apps/web/src/game/use-game-command.test.tsx`
Expected: FAIL — `Cannot find module './use-game-command'`.

- [ ] **Step 3: Write the hook**

Create `apps/web/src/game/use-game-command.ts`:

```ts
import type { GameCommand } from '@archipelago/simulation';
import { useCallback, useState } from 'react';
import type { GameActions } from './game-context';

export function useGameCommand(actions: GameActions, fallbackMessage: string) {
  const [actionError, setActionError] = useState<string | null>(null);

  const runCommand = useCallback(
    async (command: GameCommand) => {
      setActionError(null);
      try {
        await actions.command(command);
      } catch (reason) {
        setActionError(
          reason instanceof Error ? reason.message : fallbackMessage,
        );
      }
    },
    [actions, fallbackMessage],
  );

  return { actionError, runCommand };
}
```

- [ ] **Step 4: Run hook tests to verify they pass**

Run: `pnpm exec vitest run apps/web/src/game/use-game-command.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Adopt in the three screens**

In `apps/web/src/screens/PortScreen.tsx`: delete the local `actionError` state and `runCommand` function, add the import, and replace with:

```tsx
import { useGameCommand } from '../game/use-game-command';
```

```tsx
  const [selectedTrade, setSelectedTrade] = useState<SelectedTrade | null>(
    null,
  );
  const { actionError, runCommand } = useGameCommand(
    actions,
    'Port action failed',
  );
```

In `apps/web/src/screens/ContractsScreen.tsx`: remove the `useState` import and the local `runCommand`/`actionError`, add the same import and:

```tsx
  const { actionError, runCommand } = useGameCommand(
    actions,
    'Contract action failed',
  );
```

In `apps/web/src/screens/MapScreen.tsx`: the local `error` state is shared between quote errors and command errors — split them. Keep `error` for quote/map failures; use the hook for commands:

```tsx
import { useGameCommand } from '../game/use-game-command';
```

```tsx
  const { actionError, runCommand } = useGameCommand(actions, 'Voyage failed');
```

Delete the local `runCommand` function. In the render, keep the existing `{error ? <p role="alert">{error}</p> : null}` and add next to it:

```tsx
        {actionError ? <p role="alert">{actionError}</p> : null}
```

- [ ] **Step 6: Run all screen tests**

Run: `pnpm exec vitest run apps/web/src/screens`
Expected: PASS — existing behavior is unchanged.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/game/use-game-command.ts apps/web/src/game/use-game-command.test.tsx apps/web/src/screens/PortScreen.tsx apps/web/src/screens/ContractsScreen.tsx apps/web/src/screens/MapScreen.tsx
git commit -m "refactor: extract shared useGameCommand error handling"
```

---

### Task 8: ContractsScreen — "Offered" vs "Active" sections with progress and deadlines

Today an accepted contract is invisible unless you're standing at its destination port. Split the board into "Offered at this port" and "Active contracts" (shown anywhere, with cargo progress `Aboard: X/Y`, formatted deadline, and a sail-to hint).

**Files:**
- Modify: `apps/web/src/screens/ContractsScreen.tsx` (full rewrite)
- Test: `apps/web/src/screens/ContractsScreen.test.tsx`

- [ ] **Step 1: Write the failing tests**

Add these two tests inside `describe('ContractsScreen', ...)` in `apps/web/src/screens/ContractsScreen.test.tsx`:

```tsx
  it('lists accepted contracts from anywhere with cargo progress and time left', () => {
    const view = dockedView(42);
    view.nowHour = 10;
    view.contracts = [
      {
        id: 'c-9',
        sourcePortId: 'bellwater',
        destinationPortId: 'driftwood',
        goodId: 'grain',
        quantity: 5,
        reward: 90,
        deadlineHour: 58,
        status: 'accepted',
      },
    ];
    view.player.cargo.grain.quantity = 3;

    render(<ContractsScreen view={view} actions={actions} />);
    expect(
      screen.getByText((text) => text.includes('Deliver 5 Grain to Driftwood')),
    ).toBeVisible();
    expect(screen.getByText(/Aboard: 3\/5/)).toBeVisible();
    expect(screen.getByText(/2d left/)).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Complete contract' }),
    ).not.toBeInTheDocument();
  });

  it('completes an accepted contract at its destination', async () => {
    const user = userEvent.setup();
    const view = dockedView(42);
    if (view.location.kind !== 'docked') throw new Error('test expects docked');
    view.contracts = [
      {
        id: 'c-7',
        sourcePortId: 'bellwater',
        destinationPortId: view.location.portId,
        goodId: 'grain',
        quantity: 5,
        reward: 90,
        deadlineHour: 58,
        status: 'accepted',
      },
    ];
    view.player.cargo.grain.quantity = 5;

    render(<ContractsScreen view={view} actions={actions} />);
    await user.click(
      screen.getByRole('button', { name: 'Complete contract' }),
    );
    expect(actions.command).toHaveBeenCalledWith({
      type: 'COMPLETE_CONTRACT',
      contractId: 'c-7',
    });
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm exec vitest run apps/web/src/screens/ContractsScreen.test.tsx`
Expected: FAIL — no "Aboard: 3/5" progress and no away-from-destination listing exists.

- [ ] **Step 3: Rewrite ContractsScreen**

Replace the entire contents of `apps/web/src/screens/ContractsScreen.tsx` with:

```tsx
import {
  GOODS_BY_ID,
  PORTS_BY_ID,
  SHIP_CLASSES_BY_ID,
} from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';
import type { GameActions } from '../game/game-context';
import { useGameCommand } from '../game/use-game-command';
import { formatHour, formatHoursRemaining } from '../lib/format-hour';

const cardClass =
  'border-b-wood-900 border-r-wood-900 border-2 border-wood-300 bg-gradient-to-b from-wood-700 to-wood-900 p-3 text-foam shadow-[inset_0_0_0_1px_rgb(247_227_161_/_0.15)] rounded-frame';

export function ContractsScreen({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
  const { actionError, runCommand } = useGameCommand(
    actions,
    'Contract action failed',
  );

  if (view.location.kind === 'at-sea') {
    return (
      <section aria-labelledby="contracts-heading">
        <h2 id="contracts-heading">Contracts</h2>
        <p>Contracts can only be managed while docked in port.</p>
      </section>
    );
  }

  const portId = view.location.portId;
  const offeredHere = view.contracts.filter(
    (contract) =>
      contract.status === 'offered' && contract.sourcePortId === portId,
  );
  const activeContracts = view.contracts.filter(
    (contract) => contract.status === 'accepted',
  );

  return (
    <section aria-labelledby="contracts-heading">
      <h2 id="contracts-heading">Contract board</h2>
      <p>Current port: {PORTS_BY_ID[portId].name}</p>

      {actionError ? <p role="alert">{actionError}</p> : null}

      {offeredHere.length === 0 && activeContracts.length === 0 ? (
        <p>No actionable contracts at this port.</p>
      ) : null}

      {offeredHere.length > 0 ? (
        <>
          <h3>Offered at this port</h3>
          <ul className="grid list-none gap-3 p-0 lg:grid-cols-2">
            {offeredHere.map((contract) => (
              <li key={contract.id} className={cardClass}>
                <p>
                  Deliver {contract.quantity}{' '}
                  {GOODS_BY_ID[contract.goodId].name} to{' '}
                  {PORTS_BY_ID[contract.destinationPortId].name} by{' '}
                  {formatHour(contract.deadlineHour)} (
                  {formatHoursRemaining(contract.deadlineHour - view.nowHour)}
                  ).
                </p>
                <p>Reward: {contract.reward} crowns</p>
                <button
                  type="button"
                  className="ledger-btn"
                  onClick={() =>
                    void runCommand({
                      type: 'ACCEPT_CONTRACT',
                      contractId: contract.id,
                    })
                  }
                >
                  <span className="ledger-btn-text">Accept contract</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {activeContracts.length > 0 ? (
        <>
          <h3>Active contracts</h3>
          <ul className="grid list-none gap-3 p-0 lg:grid-cols-2">
            {activeContracts.map((contract) => {
              const atDestination = contract.destinationPortId === portId;
              const aboard = view.player.cargo[contract.goodId].quantity;
              return (
                <li key={contract.id} className={cardClass}>
                  <p>
                    Deliver {contract.quantity}{' '}
                    {GOODS_BY_ID[contract.goodId].name} to{' '}
                    {PORTS_BY_ID[contract.destinationPortId].name} by{' '}
                    {formatHour(contract.deadlineHour)} (
                    {formatHoursRemaining(
                      contract.deadlineHour - view.nowHour,
                    )}
                    ).
                  </p>
                  <p>
                    Reward: {contract.reward} crowns · Aboard: {aboard}/
                    {contract.quantity}
                  </p>
                  {atDestination ? (
                    <button
                      type="button"
                      className="ledger-btn"
                      disabled={aboard < contract.quantity}
                      onClick={() =>
                        void runCommand({
                          type: 'COMPLETE_CONTRACT',
                          contractId: contract.id,
                        })
                      }
                    >
                      <span className="ledger-btn-text">Complete contract</span>
                    </button>
                  ) : (
                    <p>
                      Sail to {PORTS_BY_ID[contract.destinationPortId].name} to
                      complete.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      <section aria-labelledby="fleet-status-heading" className="mt-4">
        <h3 id="fleet-status-heading">Fleet status</h3>
        <p>
          Current vessel: {view.player.ship.name} (
          {SHIP_CLASSES_BY_ID[view.player.ship.classId].name})
        </p>
      </section>
    </section>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm exec vitest run apps/web/src/screens/ContractsScreen.test.tsx`
Expected: PASS (4 tests) — including the two pre-existing ones ("No actionable contracts…", accept flow).

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/screens/ContractsScreen.tsx apps/web/src/screens/ContractsScreen.test.tsx
git commit -m "feat: show active contracts with progress and readable deadlines"
```

---

### Task 9: PortScreen disabled states + TradeSheet "Max" button and money preview

Three UX fixes around trading:
1. Buy is disabled when the port has zero stock (today it opens a sheet that errors).
2. Ship purchases are disabled when the current cargo can't fit the smaller ship (today the command fails after the click).
3. The TradeSheet gains a "Max" button (binary-searched against affordability via the real `quoteTrade`) and a "Money after trade" preview.

**Files:**
- Modify: `apps/web/src/screens/PortScreen.tsx`
- Modify: `apps/web/src/trade/TradeSheet.tsx` (props + Max + preview)
- Test: `apps/web/src/screens/PortScreen.test.tsx` (new)
- Test: `apps/web/src/trade/TradeSheet.test.tsx`

- [ ] **Step 1: Write the failing PortScreen test**

Create `apps/web/src/screens/PortScreen.test.tsx`:

```tsx
// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PortScreen } from './PortScreen';

const actions = {
  command: vi.fn(),
  quoteTrade: vi.fn(),
  quoteVoyage: vi.fn(),
  exportBackup: vi.fn(),
  importBackup: vi.fn(),
  startNewGame: vi.fn(),
};

describe('PortScreen', () => {
  it('disables buying goods the port has no stock of', () => {
    const view = toGameView(createWorld(42));
    if (view.location.kind !== 'docked') throw new Error('docked expected');
    const market = view.markets[view.location.portId];
    if (!market) throw new Error('market expected');
    market.stock.grain = 0;

    render(<PortScreen view={view} actions={actions} />);
    expect(screen.getByRole('button', { name: 'Buy Grain' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Buy Timber' })).toBeEnabled();
  });

  it('disables buying a ship that cannot hold the current cargo', () => {
    const view = toGameView(createWorld(42));
    view.player.ship.classId = 'sloop';
    view.player.cargo.grain.quantity = 30;
    view.player.money = 10_000;

    render(<PortScreen view={view} actions={actions} />);
    expect(screen.getByRole('button', { name: /Buy Cutter/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Buy Brig/ })).toBeEnabled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run apps/web/src/screens/PortScreen.test.tsx`
Expected: FAIL — both buttons are enabled today.

- [ ] **Step 3: Write the failing TradeSheet Max/preview test**

In `apps/web/src/trade/TradeSheet.test.tsx`, first update the testing-library import to add `waitFor`:

```tsx
import { render, screen, waitFor } from '@testing-library/react';
```

Update the existing test's `render` call to include the two new props (the component won't compile without them):

```tsx
    render(
      <TradeSheet
        goodId="grain"
        side="buy"
        money={500}
        maxByCapacity={20}
        onClose={vi.fn()}
        actions={{
          command,
          quoteTrade,
          quoteVoyage: vi.fn(),
          exportBackup: vi.fn(),
          importBackup: vi.fn(),
          startNewGame: vi.fn(),
        }}
      />,
    );
```

Then add this test:

```tsx
  it('offers a Max button capped by affordability and previews money after trade', async () => {
    const user = userEvent.setup();
    const quoteTrade = vi.fn().mockImplementation((intent) => {
      const total = intent.quantity * 11;
      if (total > 25) {
        return Promise.reject(new Error('INSUFFICIENT_MONEY: not enough'));
      }
      return Promise.resolve({
        intent,
        portId: 'azurehaven',
        unitPrices: Array.from({ length: intent.quantity }, () => 11),
        firstUnitPrice: 11,
        lastUnitPrice: 11,
        total,
        slippagePercent: 0,
        capacityAfter: intent.quantity,
        averageCostAfter: 11,
        warning: null,
      });
    });

    render(
      <TradeSheet
        goodId="grain"
        side="buy"
        money={25}
        maxByCapacity={20}
        onClose={vi.fn()}
        actions={{
          command: vi.fn(),
          quoteTrade,
          quoteVoyage: vi.fn(),
          exportBackup: vi.fn(),
          importBackup: vi.fn(),
          startNewGame: vi.fn(),
        }}
      />,
    );

    const maxButton = await screen.findByRole('button', { name: 'Max' });
    await waitFor(() => expect(maxButton).toBeEnabled());
    await user.click(maxButton);
    expect(screen.getByRole('spinbutton', { name: 'Quantity' })).toHaveValue(2);
    expect(await screen.findByText('Total: 22 crowns')).toBeVisible();
    expect(screen.getByText('Money after trade: 3 crowns')).toBeVisible();
  });
```

- [ ] **Step 4: Run TradeSheet test to verify it fails**

Run: `pnpm exec vitest run apps/web/src/trade/TradeSheet.test.tsx`
Expected: FAIL — no "Max" button, and the component errors on the missing props.

- [ ] **Step 5: Update TradeSheet with money/maxByCapacity props, Max button, and preview**

Replace the entire contents of `apps/web/src/trade/TradeSheet.tsx` with:

```tsx
import { GOODS_BY_ID, type GoodId } from '@archipelago/content';
import type { TradeQuote } from '@archipelago/simulation';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { Modal } from '../components/Modal';
import type { GameActions } from '../game/game-context';

export function TradeSheet({
  goodId,
  side,
  money,
  maxByCapacity,
  actions,
  onClose,
}: {
  goodId: GoodId;
  side: 'buy' | 'sell';
  money: number;
  maxByCapacity: number;
  actions: GameActions;
  onClose: () => void;
}) {
  const headingId = useId();
  const [quantityInput, setQuantityInput] = useState('1');
  const [quote, setQuote] = useState<TradeQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [maxAffordable, setMaxAffordable] = useState<number | null>(null);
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

  useEffect(() => {
    let active = true;
    setMaxAffordable(null);

    async function computeMaxAffordable(): Promise<number> {
      if (side === 'sell') return maxByCapacity;
      let low = 0;
      let high = maxByCapacity;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        try {
          // quoteTrade rejects unaffordable buys with INSUFFICIENT_MONEY;
          // both the rejection and an over-budget total lower the ceiling.
          const next = await actions.quoteTrade({
            goodId,
            side,
            quantity: mid,
          });
          if (next.total <= money) low = mid;
          else high = mid - 1;
        } catch {
          high = mid - 1;
        }
        if (!active) return 0;
      }
      return low;
    }

    void computeMaxAffordable().then((max) => {
      if (active) setMaxAffordable(max);
    });
    return () => {
      active = false;
    };
  }, [actions, goodId, maxByCapacity, money, side]);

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
    <Modal
      labelledBy={headingId}
      onClose={onClose}
      className="fixed inset-x-0 top-auto bottom-0 mx-auto w-[min(100%-1rem,32rem)] max-h-[calc(100dvh-1rem)] overflow-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-700 p-4 text-foam shadow-[inset_0_0_0_2px_var(--color-wood-900)] lg:top-0 lg:my-auto lg:h-fit lg:max-h-[calc(100dvh-2rem)]"
    >
      <form onSubmit={(event) => void submit(event)}>
        <h2 id={headingId}>
          {side === 'buy' ? 'Buy' : 'Sell'} {GOODS_BY_ID[goodId].name}
        </h2>
        <div className="flex items-end gap-2">
          <label className="grid flex-1 gap-2">
            Quantity
            <input
              type="number"
              min="1"
              step="1"
              value={quantityInput}
              onChange={(event) => setQuantityInput(event.currentTarget.value)}
              className="w-full border-2 border-brass bg-sea-950 px-2 py-2 text-foam rounded-frame"
            />
          </label>
          <button
            type="button"
            className="ledger-btn px-3 py-2"
            disabled={!maxAffordable}
            onClick={() => setQuantityInput(String(maxAffordable))}
          >
            <span className="ledger-btn-text text-xs">Max</span>
          </button>
        </div>
        {error ? <p role="alert">{error}</p> : null}
        {!error && !quote ? <p aria-live="polite">Calculating quote…</p> : null}
        {quote ? (
          <div
            aria-live="polite"
            className="border-b-wood-900 border-r-wood-900 border-2 border-wood-300 p-3 text-foam shadow-[inset_0_0_0_1px_rgb(247_227_161_/_0.15)] rounded-frame bg-gradient-to-b from-wood-700 to-wood-900"
          >
            <p>Total: {quote.total} crowns</p>
            <p>
              Money after trade:{' '}
              {side === 'buy' ? money - quote.total : money + quote.total}{' '}
              crowns
            </p>
            <p>
              First unit {quote.firstUnitPrice}; last unit {quote.lastUnitPrice}
            </p>
            <p>Cargo used after trade: {quote.capacityAfter}</p>
            <p>Average held cost after trade: {quote.averageCostAfter}</p>
            {quote.warning ? (
              <p className="border-l-4 border-coral pl-2 text-parchment">
                {quote.warning}
              </p>
            ) : null}
          </div>
        ) : null}
        <div className="sticky bottom-0 grid grid-cols-2 gap-3 bg-wood-700 pt-3">
          <button type="button" className="ledger-btn" onClick={onClose}>
            <span className="ledger-btn-text">Cancel</span>
          </button>
          <button
            type="submit"
            className="ledger-btn"
            disabled={!quote || submitting}
          >
            <span className="ledger-btn-text">
              {side === 'buy' ? 'Confirm purchase' : 'Confirm sale'}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
```

- [ ] **Step 6: Update PortScreen (disabled states + new TradeSheet props)**

In `apps/web/src/screens/PortScreen.tsx`:

a) After `const currentShip = SHIP_CLASSES_BY_ID[view.player.ship.classId];` (line 57), add:

```tsx
  const cargoUsed = Object.values(view.player.cargo).reduce(
    (total, position) => total + position.quantity,
    0,
  );
```

b) Disable zero-stock buys — change the Buy button's props to:

```tsx
                    <button
                      type="button"
                      aria-label={`Buy ${good.name}`}
                      className="ledger-btn px-3 py-2"
                      disabled={market.stock[good.id] === 0}
                      onClick={() =>
                        setSelectedTrade({ goodId: good.id, side: 'buy' })
                      }
                    >
```

c) Disable too-small ships — inside the `SHIP_CLASSES.filter(...).map((shipClass) => ...)` block, after `const total = Math.max(0, shipClass.purchasePrice - tradeIn);` add:

```tsx
            const fitsCargo = cargoUsed <= shipClass.cargoCapacity;
```

and change the purchase button to:

```tsx
                <button
                  type="button"
                  className="ledger-btn"
                  disabled={view.player.money < total || !fitsCargo}
                  title={
                    fitsCargo
                      ? undefined
                      : 'Your current cargo does not fit in this vessel'
                  }
                  onClick={() =>
                    void runCommand({
                      type: 'BUY_SHIP',
                      classId: shipClass.id,
                    })
                  }
                >
```

d) Pass the new props to TradeSheet — replace the bottom-of-file block with:

```tsx
      {selectedTrade ? (
        <TradeSheet
          {...selectedTrade}
          money={view.player.money}
          maxByCapacity={
            selectedTrade.side === 'buy'
              ? Math.min(
                  market.stock[selectedTrade.goodId],
                  currentShip.cargoCapacity - cargoUsed,
                )
              : view.player.cargo[selectedTrade.goodId].quantity
          }
          actions={actions}
          onClose={() => setSelectedTrade(null)}
        />
      ) : null}
```

- [ ] **Step 7: Run all affected tests**

Run: `pnpm exec vitest run apps/web/src/screens apps/web/src/trade`
Expected: PASS (PortScreen 2 new, TradeSheet 2, MapScreen 2, ContractsScreen 4).

- [ ] **Step 8: Commit**

```bash
git add apps/web/src/screens/PortScreen.tsx apps/web/src/screens/PortScreen.test.tsx apps/web/src/trade/TradeSheet.tsx apps/web/src/trade/TradeSheet.test.tsx
git commit -m "feat: disable impossible trades and add Max quantity with money preview"
```

---

### Task 10: Ledger and Fleet screen polish

Ledger: drop the odd `<ol reversed>` double-numbering (the array is already reversed), prefix entries with the formatted time, and give the empty state a useful hint. Fleet: actionable empty-hold hint.

**Files:**
- Modify: `apps/web/src/screens/LedgerScreen.tsx`
- Modify: `apps/web/src/screens/FleetScreen.tsx:15-17`
- Test: `apps/web/src/screens/LedgerScreen.test.tsx` (new)

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/screens/LedgerScreen.test.tsx`:

```tsx
// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LedgerScreen } from './LedgerScreen';

describe('LedgerScreen', () => {
  it('lists newest entries first with formatted time', () => {
    const view = toGameView(createWorld(42));
    view.ledger = [
      {
        id: 'l-1',
        hour: 0,
        portId: 'azurehaven',
        goodId: 'grain',
        side: 'buy',
        quantity: 2,
        total: 22,
        realizedProfit: 0,
      },
      {
        id: 'l-2',
        hour: 30,
        portId: 'coral-reach',
        goodId: 'grain',
        side: 'sell',
        quantity: 2,
        total: 30,
        realizedProfit: 8,
      },
    ];

    render(<LedgerScreen view={view} />);
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent(
      'Day 2, 06:00 — sell 2 Grain for 30; realized 8',
    );
    expect(items[1]).toHaveTextContent(
      'Day 1, 00:00 — buy 2 Grain for 22; realized 0',
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run apps/web/src/screens/LedgerScreen.test.tsx`
Expected: FAIL — entries have no formatted time prefix.

- [ ] **Step 3: Update LedgerScreen**

Replace the entire contents of `apps/web/src/screens/LedgerScreen.tsx` with:

```tsx
import { GOODS_BY_ID } from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';
import { formatHour } from '../lib/format-hour';

export function LedgerScreen({ view }: { view: GameView }) {
  return (
    <section aria-labelledby="ledger-heading">
      <h2 id="ledger-heading">Ledger</h2>
      <p>Cash: {view.player.money} crowns</p>
      {view.ledger.length === 0 ? (
        <p>No transactions yet. Buy low in one port and sell high in another.</p>
      ) : (
        <ol className="max-w-3xl list-disc space-y-1 bg-gradient-to-b from-parchment to-[#e6c88f] p-3 pl-6 text-ink shadow-[inset_0_0_0_2px_var(--color-wood-500),0_4px_0_rgb(0_0_0_/_0.35)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]">
          {[...view.ledger].reverse().map((entry) => (
            <li
              key={entry.id}
              className="border-b border-parchment-deep py-1 last:border-b-0"
            >
              {formatHour(entry.hour)} — {entry.side} {entry.quantity}{' '}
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

(The `reversed` attribute is gone; the array copy is still reversed for newest-first display.)

- [ ] **Step 4: Update FleetScreen empty state**

In `apps/web/src/screens/FleetScreen.tsx`, replace:

```tsx
        <p>Cargo hold is empty.</p>
```

with:

```tsx
        <p>
          Cargo hold is empty. Visit the port market to buy your first goods.
        </p>
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `pnpm exec vitest run apps/web/src/screens`
Expected: PASS. Then confirm the e2e regex still matches: `pnpm exec playwright test tests/e2e/trading-loop.spec.ts` — it asserts `/sell 1 Grain/`, which still matches the new line format.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/screens/LedgerScreen.tsx apps/web/src/screens/LedgerScreen.test.tsx apps/web/src/screens/FleetScreen.tsx
git commit -m "feat: readable ledger entries and actionable empty states"
```

---

### Task 11: ErrorBoundary around screen content

`PortScreen` throws during render if the market view is ever missing (`if (!market) throw new Error(...)`), which white-screens the whole app — no error boundary exists anywhere.

**Files:**
- Create: `apps/web/src/components/ErrorBoundary.tsx`
- Test: `apps/web/src/components/ErrorBoundary.test.tsx` (new)
- Modify: `apps/web/src/app/App.tsx:33-35`

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/components/ErrorBoundary.test.tsx`:

```tsx
// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

afterEach(() => {
  vi.restoreAllMocks();
});

function Bomb(): never {
  throw new Error('render exploded');
}

describe('ErrorBoundary', () => {
  it('shows a recovery message instead of crashing the app', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/went wrong/i);
  });

  it('renders children when nothing throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <p>all good</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('all good')).toBeVisible();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run apps/web/src/components/ErrorBoundary.test.tsx`
Expected: FAIL — `Cannot find module './ErrorBoundary'`.

- [ ] **Step 3: Write the boundary**

Create `apps/web/src/components/ErrorBoundary.tsx`:

```tsx
import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="m-4">
          <p>Something went wrong showing this screen.</p>
          <button
            type="button"
            className="ledger-btn"
            onClick={() => this.setState({ hasError: false })}
          >
            <span className="ledger-btn-text">Try again</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
```

- [ ] **Step 4: Run boundary tests to verify they pass**

Run: `pnpm exec vitest run apps/web/src/components/ErrorBoundary.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Wrap the screen outlet in App.tsx**

In `apps/web/src/app/App.tsx`, add the import:

```tsx
import { ErrorBoundary } from '../components/ErrorBoundary';
```

and change the `<main>` element to:

```tsx
      <main className="mx-auto w-full max-w-6xl overflow-auto p-4">
        <ErrorBoundary>{content[screen]}</ErrorBoundary>
      </main>
```

- [ ] **Step 6: Run App tests**

Run: `pnpm exec vitest run apps/web/src/app`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/components/ErrorBoundary.tsx apps/web/src/components/ErrorBoundary.test.tsx apps/web/src/app/App.tsx
git commit -m "feat: contain screen render errors in an error boundary"
```

---

### Task 12: Housekeeping — CSS typo, alert styles, nav labels, dead files, favicon

One sweep for the small confirmed issues. No unit tests here (CSS/file deletions); the build and full test suite are the gate.

**Files:**
- Modify: `apps/web/src/styles/index.css`
- Modify: `apps/web/src/app/Navigation.tsx`
- Modify: `apps/web/index.html`
- Delete: `apps/web/src/styles/app.css`, `apps/web/src/styles/tokens.css`, `apps/web/apps/` (stray duplicate directory)

- [ ] **Step 1: Fix the hover-lift typo**

In `apps/web/src/styles/index.css`, find `.ledger-btn:hover` and change `translateY(-1x)` to `translateY(-1px)`:

```css
.ledger-btn:hover {
  transform: translateY(-1px);
  filter: drop-shadow(0px 3px 0px var(--btn-shadow));
}
```

(`-1x` is invalid CSS, so the hover lift never applied.)

- [ ] **Step 2: Restore alert styling**

The old (now unused) `app.css` styled `[role='alert']`; the Tailwind migration dropped it, so errors render as plain text. Append to `apps/web/src/styles/index.css`:

```css
[role='alert'] {
  color: var(--color-parchment);
  border-left: 0.25rem solid var(--color-coral);
  padding-left: 0.5rem;
}
```

- [ ] **Step 3: Fix clipped nav labels on phones**

In `apps/web/src/app/Navigation.tsx`, add `aria-label` to the button (keeps an accessible name when the visual label is hidden) and hide the label under 26rem. Change the button's opening tag:

```tsx
              <button
                type="button"
                aria-label={destination.label}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onChange(destination.id)}
                className={`ledger-btn w-full flex-col gap-1 px-2 py-2 lg:flex-row lg:justify-start lg:gap-3 lg:px-4 ${
                  isActive ? '[&_.ledger-btn-text]:text-gold-light' : ''
                }`}
              >
```

and the label span inside `ledger-btn-text`:

```tsx
                  <span className="text-[0.55rem] leading-none max-[26rem]:hidden lg:text-sm lg:inline">
                    {destination.label}
                  </span>
```

Note: jsdom does not evaluate media queries, so existing `getByRole('button', { name: 'Fleet' })` tests keep passing; the `aria-label` also makes the name independent of CSS.

- [ ] **Step 4: Delete dead files**

```bash
rm apps/web/src/styles/app.css apps/web/src/styles/tokens.css
rm -r apps/web/apps
```

Verify nothing references them: `rg "app\.css|tokens\.css" apps/web/src` should print nothing (they were already unimported leftovers of the pre-Tailwind stylesheet).

- [ ] **Step 5: Add the favicon**

In `apps/web/index.html`, after the `<meta name="theme-color" ...>` line add:

```html
    <link rel="icon" type="image/svg+xml" href="/icons/app-icon.svg" />
```

(`/icons/app-icon.svg` already exists in `apps/web/public/icons/`; browsers requested `/favicon.ico` and got a 404 before.)

- [ ] **Step 6: Verify build and full unit suite**

Run: `pnpm build && pnpm test`
Expected: build succeeds (no missing CSS imports), all unit tests PASS.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "fix: css hover typo, alert styling, nav label clipping, dead files, favicon"
```

---

### Task 13: Dedupe the per-command save pipeline

`GameController.command()` currently: full snapshot round-trip → autosave write (+SHA-256) → suspend write of the same snapshot (+SHA-256 again) → cloud sync that re-runs `loadLatest()` (re-reads and re-hashes everything). Fix: one `persist()` that writes autosave + suspend in a single transaction with a single checksum, pass the in-memory snapshot to cloud sync, and skip the network call when the checksum hasn't changed. Both records are still written — `tests/e2e/persistence.spec.ts` asserts two records at revision 1.

**Files:**
- Modify: `apps/web/src/persistence/save-repository.ts` (add `persist`)
- Modify: `apps/web/src/persistence/cloud-save-repository.ts` (full rewrite)
- Modify: `apps/web/src/game/game-controller.ts`
- Test: `apps/web/src/persistence/save-repository.test.ts` (add one test)
- Test: `apps/web/src/persistence/cloud-save-repository.test.ts` (new)

- [ ] **Step 1: Write the failing tests**

Add this test inside the existing `describe('SaveRepository', ...)` in `apps/web/src/persistence/save-repository.test.ts`:

```ts
  it('persist writes autosave and suspend records in one pass', async () => {
    database = createGameDatabase(`persist-test-${crypto.randomUUID()}`);
    const repository = new SaveRepository(database);
    const state = createWorld(31);
    state.revision = 3;

    await repository.persist(state);

    expect((await repository.loadLatest())?.revision).toBe(3);
    const suspend = await database.saves.get('suspend');
    expect(suspend?.revision).toBe(3);
    expect(suspend?.checksum).toHaveLength(64);
    const autosaves = await repository.listAutosaves();
    expect(autosaves).toHaveLength(1);
    expect(autosaves[0]?.revision).toBe(3);
  });
```

(One `persist` call must produce exactly one autosave plus the `suspend` record.)

Create `apps/web/src/persistence/cloud-save-repository.test.ts`:

```ts
// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { createWorld } from '@archipelago/simulation';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHybridSaveRepository } from './cloud-save-repository';
import { createGameDatabase, type GameDatabase } from './database';
import { SaveRepository } from './save-repository';
import { upsertRemoteSave } from './supabase';

vi.mock('./supabase', () => ({
  upsertRemoteSave: vi.fn().mockResolvedValue(undefined),
  fetchRemoteSave: vi.fn().mockResolvedValue(null),
  deleteRemoteSave: vi.fn().mockResolvedValue(undefined),
}));

let database: GameDatabase | null = null;

afterEach(async () => {
  database?.close();
  if (database) await database.delete();
  database = null;
  vi.clearAllMocks();
});

describe('createHybridSaveRepository', () => {
  it('skips the network call when the snapshot checksum is unchanged', async () => {
    database = createGameDatabase(`cloud-test-${crypto.randomUUID()}`);
    const hybrid = createHybridSaveRepository(new SaveRepository(database));
    const snapshot = createWorld(9);

    await hybrid.syncToCloud(snapshot);
    await hybrid.syncToCloud(snapshot);
    expect(upsertRemoteSave).toHaveBeenCalledTimes(1);

    await hybrid.syncToCloud({ ...snapshot, revision: snapshot.revision + 1 });
    expect(upsertRemoteSave).toHaveBeenCalledTimes(2);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm exec vitest run apps/web/src/persistence`
Expected: FAIL — `repository.persist is not a function` and `syncToCloud` signature mismatch (`Expected 0-1 arguments, but got 1` or the mock never being called with the new signature).

- [ ] **Step 3: Add `persist` to SaveRepository**

In `apps/web/src/persistence/save-repository.ts`, add this method to the `SaveRepository` class (e.g. right after `saveSuspend`):

```ts
  async persist(snapshot: WorldState): Promise<void> {
    const checksum = await sha256(snapshot);
    const createdAt = Date.now();
    const autosave: SaveRecord = {
      id: `autosave-${snapshot.revision}-${crypto.randomUUID()}`,
      kind: 'autosave',
      revision: snapshot.revision,
      createdAt,
      complete: 1,
      checksum,
      snapshot: structuredClone(snapshot),
    };
    const suspend: SaveRecord = {
      id: 'suspend',
      kind: 'suspend',
      revision: snapshot.revision,
      createdAt,
      complete: 1,
      checksum,
      snapshot: structuredClone(snapshot),
    };

    await this.database.transaction('rw', this.database.saves, async () => {
      await this.database.saves.add(autosave);
      await this.database.saves.put(suspend);
      const saves = (
        await this.database.saves.where('kind').equals('autosave').toArray()
      ).sort(
        (left, right) =>
          right.revision - left.revision || right.createdAt - left.createdAt,
      );
      const expired = saves.slice(MAX_AUTOSAVES).map((save) => save.id);
      if (expired.length > 0) {
        await this.database.saves.bulkDelete(expired);
      }
    });
  }
```

Keep the existing `saveAutosave`/`saveSuspend` methods — the current tests and `importBackup` use them.

- [ ] **Step 4: Rewrite the hybrid repository with checksum dirty-skip**

Replace the entire contents of `apps/web/src/persistence/cloud-save-repository.ts` with:

```ts
import type { WorldState } from '@archipelago/simulation';
import type { SaveRepository } from './save-repository';
import { sha256 } from './save-repository';
import {
  deleteRemoteSave,
  fetchRemoteSave,
  upsertRemoteSave,
} from './supabase';

export interface HybridSaveRepository extends SaveRepository {
  syncToCloud(snapshot: WorldState): Promise<void>;
  loadFromCloud(slot?: string): Promise<WorldState | null>;
  clearCloud(slot?: string): Promise<void>;
}

export function createHybridSaveRepository(
  local: SaveRepository,
): HybridSaveRepository {
  let lastSyncedChecksum: string | null = null;

  return {
    database: local.database,
    saveAutosave: (snapshot) => local.saveAutosave(snapshot),
    saveSuspend: (snapshot) => local.saveSuspend(snapshot),
    persist: (snapshot) => local.persist(snapshot),
    listAutosaves: () => local.listAutosaves(),
    loadLatest: () => local.loadLatest(),
    clearAll: () => local.clearAll(),

    async syncToCloud(snapshot) {
      const checksum = await sha256(snapshot);
      if (checksum === lastSyncedChecksum) return;
      await upsertRemoteSave(snapshot, checksum, 'autosave');
      lastSyncedChecksum = checksum;
    },

    async loadFromCloud(slot = 'autosave') {
      const remote = await fetchRemoteSave(slot);
      if (!remote) return null;
      if ((await sha256(remote.snapshot)) !== remote.checksum) {
        throw new Error('Cloud save checksum mismatch');
      }
      return remote.snapshot;
    },

    async clearCloud(slot = 'autosave') {
      await deleteRemoteSave(slot);
    },
  };
}
```

- [ ] **Step 5: Simplify GameController's save flow**

Replace the entire contents of `apps/web/src/game/game-controller.ts` with:

```ts
import type { PortId } from '@archipelago/content';
import type {
  GameCommand,
  GameView,
  TradeIntent,
  TradeQuote,
  VoyageQuote,
  WorldState,
} from '@archipelago/simulation';
import { exportLatestBackup, importBackup } from '../persistence/backup';
import type { HybridSaveRepository } from '../persistence/cloud-save-repository';
import { createHybridSaveRepository } from '../persistence/cloud-save-repository';
import type { SaveRepository } from '../persistence/save-repository';
import type { SimulationClient } from './simulation-client';

export class GameController {
  private initialization: Promise<void> | null = null;
  private readonly saves: HybridSaveRepository;

  constructor(
    private readonly client: SimulationClient,
    localSaves: SaveRepository,
  ) {
    this.saves = createHybridSaveRepository(localSaves);
  }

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
    if (snapshot === null) {
      const stable = await this.client.snapshot();
      await this.saves.persist(stable);
    }
  }

  async command(command: GameCommand): Promise<void> {
    await this.client.command(command);
    const snapshot = await this.client.snapshot();
    await this.saves.persist(snapshot);
    await this.syncCloudSafe(snapshot);
  }

  async startNewGame(seed = 1): Promise<void> {
    await this.saves.clearAll();
    await this.saves.clearCloud();
    await this.client.initialize(seed, null);
    const snapshot = await this.client.snapshot();
    await this.saves.persist(snapshot);
    await this.syncCloudSafe(snapshot);
  }

  quoteTrade(intent: TradeIntent): Promise<TradeQuote> {
    return this.client.quoteTrade(intent);
  }

  quoteVoyage(destination: PortId): Promise<VoyageQuote> {
    return this.client.quoteVoyage(destination);
  }

  exportBackup(): Promise<Blob> {
    return exportLatestBackup(this.saves);
  }

  async importBackup(blob: Blob): Promise<void> {
    const snapshot = await importBackup(blob, this.saves);
    await this.client.initialize(snapshot.seed, snapshot);
    await this.syncCloudSafe(snapshot);
  }

  private async syncCloudSafe(snapshot: WorldState): Promise<void> {
    try {
      await this.saves.syncToCloud(snapshot);
    } catch {
      /* Offline or unauthenticated users fall back to local saves. */
    }
  }

  destroy(): void {
    this.client.destroy();
  }
}
```

Note: the public `syncToCloud()` method is removed. Verify no callers remain: `rg "syncToCloud" apps/web/src --type ts --type tsx` should only show `game-controller.ts` and `cloud-save-repository.ts`.

- [ ] **Step 6: Run persistence tests and typecheck**

Run: `pnpm exec vitest run apps/web/src/persistence && pnpm typecheck`
Expected: PASS (all persistence tests, old and new) and a clean typecheck.

- [ ] **Step 7: Run the persistence e2e**

Run: `pnpm exec playwright test tests/e2e/persistence.spec.ts`
Expected: PASS — autosave + suspend records are still both written per command.

- [ ] **Step 8: Commit**

```bash
git add apps/web/src/persistence/save-repository.ts apps/web/src/persistence/save-repository.test.ts apps/web/src/persistence/cloud-save-repository.ts apps/web/src/persistence/cloud-save-repository.test.ts apps/web/src/game/game-controller.ts
git commit -m "refactor: dedupe save writes and skip unchanged cloud syncs"
```

---

### Task 14: Random seed for each new game

`startNewGame(seed = 1)` means every new game produces the identical world, markets, and contracts. Randomize the default while keeping an explicit seed injectable for tests.

**Files:**
- Modify: `apps/web/src/game/game-controller.ts`
- Test: `apps/web/src/game/game-controller.test.ts` (new)

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/game/game-controller.test.ts`:

```ts
// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { createWorld } from '@archipelago/simulation';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGameDatabase, type GameDatabase } from '../persistence/database';
import { SaveRepository } from '../persistence/save-repository';
import { GameController } from './game-controller';
import type { SimulationClient } from './simulation-client';

let database: GameDatabase | null = null;

afterEach(async () => {
  database?.close();
  if (database) await database.delete();
  database = null;
  vi.restoreAllMocks();
});

function fakeClient() {
  const initialize = vi.fn().mockResolvedValue(undefined);
  const client = {
    initialize,
    command: vi.fn(),
    quoteTrade: vi.fn(),
    quoteVoyage: vi.fn(),
    snapshot: vi.fn().mockResolvedValue(createWorld(1)),
    getView: vi.fn().mockReturnValue(null),
    subscribe: vi.fn().mockReturnValue(() => {}),
    destroy: vi.fn(),
  } as unknown as SimulationClient;
  return { client, initialize };
}

describe('GameController.startNewGame', () => {
  it('defaults to a random seed and honors an explicit one', async () => {
    database = createGameDatabase(`seed-test-${crypto.randomUUID()}`);
    const { client, initialize } = fakeClient();
    const controller = new GameController(
      client,
      new SaveRepository(database),
    );

    let generated = 100;
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      generated += 1;
      (array as Uint32Array)[0] = generated;
      return array;
    });

    await controller.startNewGame();
    await controller.startNewGame();
    await controller.startNewGame(7);

    expect(initialize).toHaveBeenNthCalledWith(1, 101, null);
    expect(initialize).toHaveBeenNthCalledWith(2, 102, null);
    expect(initialize).toHaveBeenNthCalledWith(3, 7, null);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm exec vitest run apps/web/src/game/game-controller.test.ts`
Expected: FAIL — both default calls initialize with seed `1`, not 101/102.

- [ ] **Step 3: Implement the random default**

In `apps/web/src/game/game-controller.ts`, add above the class:

```ts
export const randomSeed = (): number =>
  crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;
```

and change the signature from `async startNewGame(seed = 1): Promise<void>` to:

```ts
  async startNewGame(seed = randomSeed()): Promise<void> {
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm exec vitest run apps/web/src/game/game-controller.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/game/game-controller.ts apps/web/src/game/game-controller.test.ts
git commit -m "feat: randomize the world seed for each new game"
```

---

### Task 15: Fix the three lint errors (vite env typing + supabase fetch)

`pnpm lint` is currently red: `no-unsafe-assignment` at `supabase.ts:14`, `:15` (`import.meta.env` is untyped `any`) and `:30` (Supabase `data` is `any`). Fix the env typing at the source and cast the fetch response explicitly.

**Files:**
- Modify: `apps/web/src/vite-env.d.ts`
- Modify: `apps/web/src/persistence/supabase.ts:26-40`

- [ ] **Step 1: Confirm the failures**

Run: `pnpm lint`
Expected: 3 errors, all `@typescript-eslint/no-unsafe-assignment` in `apps/web/src/persistence/supabase.ts`.

- [ ] **Step 2: Type the environment variables**

Replace the contents of `apps/web/src/vite-env.d.ts` with:

```ts
/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

(Interface merging with `vite/client` makes the two named variables `string | undefined` instead of `any`.)

- [ ] **Step 3: Type the fetch response**

In `apps/web/src/persistence/supabase.ts`, replace the body of `fetchRemoteSave` with:

```ts
export async function fetchRemoteSave(
  slot = 'autosave',
): Promise<RemoteSaveRecord | null> {
  if (!supabase) return null;
  const response = (await supabase
    .from('save_states')
    .select('*')
    .eq('slot', slot)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()) as {
    data: RemoteSaveRecord | null;
    error: { code?: string; message: string } | null;
  };
  if (response.error?.code === 'PGRST116') return null;
  if (response.error) throw new Error(response.error.message);
  return response.data;
}
```

- [ ] **Step 4: Verify lint and typecheck are green**

Run: `pnpm lint && pnpm typecheck`
Expected: no errors. (If new `no-unsafe-*` errors appear on adjacent lines, apply the same explicit-cast pattern; none are expected — only lines 14/15/30 were flagged.)

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/vite-env.d.ts apps/web/src/persistence/supabase.ts
git commit -m "fix: type vite env vars and the supabase fetch response"
```

---

### Task 16: E2E regression tests for the modal layering fixes

Pin the two verified layering bugs with end-to-end tests: the phone nav covering the trade sheet's Confirm button, and the desktop sidebar covering the prices modal (detected via `elementFromPoint`). Also pin Escape-to-close in a real browser.

**Files:**
- Test: `tests/e2e/modal-layering.spec.ts` (new)

- [ ] **Step 1: Write the e2e spec**

Create `tests/e2e/modal-layering.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

test('trade sheet confirm stays clickable above the phone navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Port' }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('spinbutton', { name: 'Quantity' }).fill('1');
  await expect(dialog.getByText(/Total: \d+ crowns/)).toBeVisible();

  // Pre-fix this click timed out: the bottom navigation covered the button.
  await dialog.getByRole('button', { name: 'Confirm purchase' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByLabelText(/Grain: 1/)).toBeVisible();
});

test('trade sheet closes with Escape', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Port' }).click();
  await page.getByRole('button', { name: 'Buy Grain' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('prices modal heading is not covered by the sidebar', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Regional map' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Prices' }).click();
  const heading = page.getByRole('heading', { name: 'Market prices' });
  await expect(heading).toBeVisible();
  const box = await heading.boundingBox();
  if (!box) throw new Error('Expected a layout box for the heading');

  // Pre-fix, elementFromPoint here returned a navigation button (z-50 above z-20).
  const insideDialog = await page.evaluate(
    ([x, y]) => {
      const hit = document.elementFromPoint(x, y);
      return hit !== null && hit.closest('dialog') !== null;
    },
    [box.x + 4, box.y + box.height / 2],
  );
  expect(insideDialog).toBe(true);

  await page.keyboard.press('Escape');
  await expect(heading).toBeHidden();
});
```

- [ ] **Step 2: Run the new spec**

Run: `pnpm exec playwright test tests/e2e/modal-layering.spec.ts`
Expected: PASS (3 tests)

- [ ] **Step 3: Commit**

```bash
git add tests/e2e/modal-layering.spec.ts
git commit -m "test: cover modal layering and escape behavior end to end"
```

---

### Task 17: Final verification sweep

- [ ] **Step 1: Format the tree**

```bash
pnpm exec prettier --write .
```

- [ ] **Step 2: Run the full gate**

```bash
pnpm verify
```

Expected: format check clean, lint clean, typecheck clean, all unit tests pass, build succeeds, bundle budget passes, all e2e tests pass.

- [ ] **Step 3: Manual smoke (optional but recommended)**

`pnpm dev`, then on a phone-sized viewport (≈390px): buy grain with the Max button, confirm the sheet is fully usable above the bottom nav, check Prices readability, and start a second new game to see a different world.

- [ ] **Step 4: Commit any formatting leftovers**

```bash
git add -A
git commit -m "chore: format after review fixes" || true
```

---

## Review-findings coverage map

| Review finding | Fixed in |
| --- | --- |
| #1 z-index: nav over modals | Tasks 3, 4, e2e in 16 |
| #2 contracts never expire on arrival | Task 1 |
| #3 TradeSheet non-modal dialog | Task 3 |
| #4 MapScreen stale quote | Task 5 |
| #5 CSS `translateY(-1x)` typo | Task 12 |
| #6 mobile nav labels clip | Task 12 |
| #7 PricesModal contrast + SR semantics | Task 4 |
| #8 lint red | Task 15 |
| #9 shipyard cargo check missing in UI | Task 9 |
| #10 Buy enabled on zero stock | Task 9 |
| #11 no error boundary | Task 11 |
| #12 stray `apps/web/apps` file | Task 12 |
| #13 dead CSS files | Task 12 |
| #14 missing favicon | Task 12 |
| #15 identical new games | Task 14 |
| #16 cloud saves can't authenticate | Deferred (product decision) |
| #17 raw hour numbers | Tasks 6, 8, 10 |
| Refactor: duplicated frame/modal/command patterns | Tasks 3, 4, 7 |
| Refactor: save pipeline dedupe | Task 13 |
| Perf: unbounded journal/ledger | Task 2 |
| UX: contracts visibility/progress/deadlines | Task 8 |
| UX: Max quantity + money preview | Task 9 |
| UX: ledger numbering + empty states | Task 10 |
