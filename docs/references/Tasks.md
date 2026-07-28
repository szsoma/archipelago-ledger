# Tasks — Implementation Plan

**Goal:** Implement the requested gameplay and polish features for Archipelago Ledger.

**Out of scope:** Task #8 (pirate mechanics) remains deferred as originally specified.

---

## Task 1: Ship trade-in at 60% of original price

**Description:** When the player buys a new ship, the current ship should be sold for 60% of its original purchase price.

**Files:**
- Modify: `packages/simulation/src/shipyard.ts:42`
- Modify: `packages/simulation/src/shipyard.test.ts:7-17`
- Modify: `apps/web/src/screens/PortScreen.tsx:171`

**Steps:**
1. Change `quoteShipPurchase` trade-in from `Math.floor(current.purchasePrice / 2)` to `Math.floor(current.purchasePrice * 0.6)`.
2. Update the `shipyard` unit test expectations.
3. Update `PortScreen` trade-in display (it currently computes its own `Math.floor(currentShip.purchasePrice / 2)`; align with the new formula).
4. Run: `pnpm exec vitest run packages/simulation/src/shipyard.test.ts apps/web/src/screens/PortScreen.test.tsx`
5. Commit: `feat: ship trade-in values raised to 60%`

---

## Task 2: Confirm modal for ship purchase

**Description:** Buying a ship should require an explicit confirmation so players don't accidentally trade down or overspend.

**Files:**
- Modify: `apps/web/src/screens/PortScreen.tsx`
- Test: `apps/web/src/screens/PortScreen.test.tsx`

**Steps:**
1. Add local state `pendingShipPurchase: ShipClassId | null`.
2. When the user clicks a ship Buy button, set `pendingShipPurchase` instead of calling `runCommand`.
3. Render a confirmation `Modal` (`apps/web/src/components/Modal.tsx`) when `pendingShipPurchase` is set. It shows:
   - Ship name, cargo capacity, speed rating, daily upkeep.
   - Total cost after trade-in.
   - “Cancel” and “Confirm purchase” buttons.
4. On confirm, call `runCommand({ type: 'BUY_SHIP', classId: pendingShipPurchase })` and close.
5. Add a test verifying the modal opens and `actions.command` is only called after confirmation.
6. Run: `pnpm exec vitest run apps/web/src/screens/PortScreen.test.tsx`
7. Commit: `feat: confirm modal for ship purchases`

---

## Task 3: Travel capped at one real minute, shown in in-game days

**Description:** Voyages should never make the player wait more than one real minute, and the UI should describe travel time in in-game days instead of raw hours.

**Files:**
- Create: `apps/web/src/lib/format-time.ts`
- Create: `apps/web/src/lib/format-time.test.ts`
- Modify: `apps/web/src/screens/MapScreen.tsx`
- Modify: `apps/web/src/app/StatusBar.tsx`

**Steps:**
1. Add pure helper `formatVoyageDuration(hours: number): string` returning e.g. “under a day”, “2 days”.
2. Add helper `formatArrivalETA(arrivalHour, nowHour): string` using the existing `formatHour` plus a day count.
3. Update `MapScreen` quote display and `StatusBar` `LocationLabel` to show days until arrival.
4. Keep command-based advancement unchanged; this is a UI/copy task.
5. Run: `pnpm exec vitest run apps/web/src/lib/format-time.test.ts apps/web/src/screens/MapScreen.test.tsx`
6. Commit: `feat: show voyage duration in in-game days`

---

## Task 4: Keyboard shortcuts, footer, and shortcuts modal

**Description:** Add keyboard navigation, a footer summarizing shortcuts, and a help modal listing them all.

**Files:**
- Create: `apps/web/src/components/KeyboardShortcutsModal.tsx`
- Create: `apps/web/src/app/Footer.tsx`
- Modify: `apps/web/src/app/App.tsx`
- Test: `apps/web/src/app/App.test.tsx`

**Steps:**
1. Define shortcuts:
   - `1–6` → switch to Map / Port / Contracts / Fleet / Ledger / Journal.
   - `?` → open shortcuts modal.
   - `Esc` → close modals (already handled).
2. Add `Footer` showing the most common shortcuts and a “?” help button.
3. Add `KeyboardShortcutsModal` listing all shortcuts in a table.
4. In `App.tsx`, add a global `keydown` listener (or a small `useHotkeys` hook) to trigger shortcuts and open/close the help modal.
5. Render `<Footer />` in the app grid and the modal when open.
6. Add App tests for the `?` shortcut and navigation shortcuts.
7. Run: `pnpm exec vitest run apps/web/src/app/App.test.tsx`
8. Commit: `feat: keyboard shortcuts, footer, and help modal`

---

## Task 5: Paper-like texture on parchment elements

**Description:** Apply an SVG `feTurbulence` displacement filter plus inset box-shadow to parchment/beige UI surfaces so they look like aged paper.

**Files:**
- Modify: `apps/web/src/styles/index.css`
- Modify components with parchment backgrounds: `PricesModal`, `LedgerScreen`, `FleetScreen`, `PortScreen`, `TradeSheet`, `ContractsScreen`.

**Steps:**
1. Add an inline SVG filter with `feTurbulence` + `feDisplacementMap` to `apps/web/index.html`.
2. Add a reusable `.parchment-texture` utility class:
   ```css
   .parchment-texture {
     filter: url(#wavy2);
     box-shadow: 2px 3px 20px black, 0 0 60px #8a4d0f inset;
   }
   ```
3. Apply the class to parchment surfaces. Wrap the filter in `@media (prefers-contrast: no-preference)` so high-contrast mode remains clear.
4. Confirm visually via `pnpm dev`.
5. Commit: `feat: paper-like parchment texture`

---

## Task 6: Rename currency to “Réal” and ports to Caribbean cities

**Description:** Replace “crowns” with the historical Caribbean currency “Réal” and rename ports to real locations.

**Files:**
- Modify: `packages/content/src/world.ts` (port names)
- Modify: all screens using “crowns”: `StatusBar`, `PortScreen`, `FleetScreen`, `ContractsScreen`, `LedgerScreen`, `TradeSheet`, `PricesModal`, `MapScreen`
- Tests: update string assertions

**Steps:**
1. Replace every user-visible “crowns” with “Réal”.
2. Rename port display names. Keep internal `PortId` slugs stable so saves/tests continue working:
   - `azurehaven` → **Tortuga**
   - `bellwater` → **Nassau**
   - `coral-reach` → **Port Royal**
   - `driftwood` → **Havana**
   - `ember-cay` → **Kingston**
   - `windward` → **Belize**
3. Update any tests asserting on port names or currency strings.
4. Run: `pnpm test`
5. Commit: `feat: rename currency to Réal and ports to Caribbean cities`

---

## Task 7: More ships, dedicated Shipyard screen, and ship images

**Description:** Expand the ship roster, add a dedicated Shipyard screen, and display ship artwork from `public/ships/`.

**Files:**
- Add images: move/copy `public/ships/*.jpg` into `apps/web/public/ships/` with optimized sizes.
- Modify: `packages/content/src/ships.ts`
- Modify: `packages/content/src/types.ts`
- Modify: `packages/content/src/schema.ts`
- Modify: `packages/simulation/src/shipyard.ts`
- Modify: `packages/simulation/src/shipyard.test.ts`
- Create: `apps/web/src/screens/ShipyardScreen.tsx`
- Create: `apps/web/src/screens/ShipyardScreen.test.tsx`
- Modify: `apps/web/src/app/Navigation.tsx`
- Modify: `apps/web/src/app/App.tsx`
- Modify: `apps/web/src/screens/PortScreen.tsx` — remove inline shipyard section

**Steps:**
1. Define ship line-up (smallest → largest):
   - **Cutter** → **Schooner** → **Caravel** → **Brig** → **Barque**
2. Assign each ship distinct stats and a low daily upkeep cost:
   - Cargo capacity, speed rating, descriptive cannon count, and image.
   - Keep purchase prices roughly doubling per tier.
3. Update `ShipClassDefinition` schema and validation if needed.
4. Update `shipyard.ts` tests for the expanded roster and 60% trade-in.
5. Create `ShipyardScreen`:
   - Show current ship with image and stats.
   - List purchasable ships with images, stats, price after trade-in, and “Buy” button.
   - Reuse the confirm modal pattern from Task 2.
6. Add `shipyard` to navigation and `App.tsx` routing.
7. Remove the shipyard section from `PortScreen`.
8. Run: `pnpm exec vitest run packages/simulation/src/shipyard.test.ts apps/web/src/screens/ShipyardScreen.test.tsx`
9. Commit: `feat: dedicated shipyard screen with expanded ship roster and images`

---

## Task 8: Pirate mechanics

**Status:** Deferred / out of scope as originally specified in `docs/references/Tasks.md`.

---

## Final verification

After all tasks:
1. `pnpm exec prettier --write .`
2. `pnpm verify`
3. Update any e2e tests that fail because of renamed labels or new navigation.
4. Final commit: `chore: format and verify gameplay tasks`
