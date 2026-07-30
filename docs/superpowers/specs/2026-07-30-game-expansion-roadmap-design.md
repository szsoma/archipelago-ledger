# Archipelago Ledger Expansion Roadmap Design

**Status:** Approved design, awaiting written-spec review  
**Date:** 2026-07-30  
**Scope:** Responsive command-deck UI, guest-first accounts and cloud continuation, a 2.5D Three.js Caribbean map, and piracy with tactical naval combat

## 1. Context

The current game already provides a playable trading vertical slice:

- six ports and six goods;
- deterministic markets, trade quotes, and direct-route travel;
- delivery contracts;
- five purchasable ship classes;
- ledger and journal history;
- IndexedDB autosaves, backup import/export, and PWA support;
- Supabase save-table scaffolding;
- keyboard, touch, mobile, and browser acceptance coverage.

The current shell is page-oriented. It has seven equal navigation destinations, a wrapping status bar, a separate shortcut footer, modal market comparisons, and a Pixi canvas map over a static background.

Cloud save code exists, but the game has no authentication lifecycle or account UI. The current `save_states.user_id` column is required while the browser upsert does not associate the authenticated user. Errors are swallowed as an offline or unauthenticated fallback, so the current implementation cannot reliably provide “sign in and continue on another device.”

## 2. Product Decisions

- Use an Age-of-Empires-inspired **Maritime Command Deck**, not a direct interface copy.
- Preserve the existing wood, brass, parchment, and blue-sea identity.
- Let players start immediately as guests.
- Launch authentication with an emailed 6-digit one-time code.
- Claim the current guest campaign after successful sign-in.
- Treat local saves as primary and cloud synchronization as secondary.
- Use a fixed regional **2.5D Caribbean chart**, not a globe.
- Desktop map controls allow constrained pan, zoom, and slight camera-axis adjustment.
- Mobile uses a static matching map and does not load Three.js or GLB assets.
- Represent the player with a 3D model matching the active ship class.
- Represent ports as modular 3D town and harbor clusters.
- Introduce piracy as visible route risk with optional, short, deterministic 1-versus-1 tactical combat.
- Ship the work as four independently playable milestones.

## 3. Release Architecture

### Milestone 1: Maritime Command Deck

Replace the page-like shell with the persistent responsive HUD while preserving existing simulation behavior.

Deliver:

- desktop command-deck layout;
- compact mobile adaptation;
- reduced primary navigation;
- URL-backed screen state;
- contextual action deck;
- Captain’s Log intelligence panel;
- accessibility and focus improvements.

Exit when every existing trade, travel, contract, shipyard, ledger, journal, persistence, and PWA journey works through the new shell.

### Milestone 2: Player Accounts and Cloud Continuation

Add guest-first email-code authentication and conflict-safe cloud saves.

Deliver:

- account/profile surface in the HUD;
- email one-time-code sign-in;
- guest campaign claiming;
- owner-partitioned local saves;
- user-owned Supabase records and Row Level Security;
- local-first synchronization;
- explicit divergent-save conflict handling;
- safe sign-out and backup recovery.

Exit when a guest campaign can be claimed, continued on a second device, played offline, synchronized after reconnection, and recovered without silent data loss.

### Milestone 3: 2.5D Caribbean Map

Replace the Pixi canvas map with a lazy-loaded desktop Three.js scene and a static mobile equivalent.

Deliver:

- orthographic 2.5D regional map;
- constrained camera controls;
- port and ship selection;
- GLB ship models matching all existing ship classes;
- modular town and harbor models;
- route and voyage presentation;
- static mobile map;
- WebGL and individual-asset fallbacks.

Exit when desktop and mobile expose the same port-selection and departure behavior, desktop models meet performance budgets, and no 3D assets load on mobile.

### Milestone 4: Piracy and Tactical Combat

Add visible voyage danger and short naval encounters.

Deliver:

- route danger;
- deterministic encounter generation;
- escape, surrender, auto-resolve, and manual combat;
- resumable 1-versus-1 tactical rounds;
- ship condition, crew, morale, ammunition, and damage;
- desktop 3D combat presentation using the map’s ship models;
- lightweight mobile combat presentation;
- graduated defeat and recovery.

Exit when commerce-focused players can usually avoid combat, manual and automatic resolution use the same rules, and a defeat does not abruptly destroy the campaign.

Milestones must be implemented and verified in this order. Combat depends on the new HUD and expands synchronized save state.

## 4. Maritime Command Deck

### Desktop layout

The application uses a persistent four-part HUD.

**Top resource bar**

- current port or destination;
- game day;
- Réal;
- cargo usage;
- local/cloud save state;
- captain profile.

**Left navigation rail**

- Map;
- Port;
- Fleet;
- Contracts;
- Ledger.

Shipyard becomes a contextual Port action. Journal becomes the Captain’s Log in the intelligence panel.

**Right intelligence panel**

- active objective;
- contract deadlines;
- market opportunities;
- voyage warnings;
- arrivals;
- recent events.

**Bottom command deck**

Actions change with the selected object:

- selected port: Trade, Sail, Contracts, Shipyard;
- selected ship: Cargo, Route, Repair, Details;
- combat: Heading, Sail, Fire, Brace, Repair, Board, Disengage.

The central workspace remains dedicated to the map or selected management panel.

### Mobile layout

Mobile retains the information hierarchy without compressing the desktop frame into portrait:

- compact top strip for day, Réal, cargo, and synchronization;
- four bottom destinations: Map, Port, Fleet, More;
- Captain’s Log drawer;
- contextual sticky bottom sheet;
- no desktop side rails;
- controls at least 48 CSS pixels.

### UX requirements

- Screen state is URL-backed and restorable.
- Primary navigation always includes text labels.
- The permanent shortcut footer is removed; shortcuts remain in help.
- The shell provides a skip link and predictable focus restoration.
- Save/sync changes use a polite live region.
- Market comparisons appear in the intelligence panel when contextually useful.
- Reduced-motion and high-contrast preferences remain supported.
- Existing simulation commands do not change in this milestone.

## 5. Accounts and Cross-Device Saves

### Guest-first authentication

The game starts immediately in guest mode and saves to IndexedDB. The captain profile shows “Guest” and offers “Sync this game.”

Sign-in flow:

1. Enter an email address.
2. Receive a 6-digit one-time code.
3. Verify the code.
4. Attach the current guest campaign to the authenticated account.

No password, password reset, or mandatory registration gate is introduced.

### Save identity and ownership

Every campaign has a stable `saveId` independent of device or user. Local records are partitioned by owner so guest and account campaigns cannot overwrite one another.

The cloud record includes:

- `userId`;
- `saveId`;
- slot;
- revision;
- snapshot;
- checksum;
- schema, simulation, and content versions;
- creation and update timestamps.

Supabase Row Level Security restricts select, insert, update, and delete operations to `auth.uid() = user_id`. Browser writes associate the authenticated user explicitly. A publishable browser key is never treated as authorization.

### Synchronization

Every successful game command saves locally before cloud work begins. Cloud synchronization never blocks gameplay.

Synchronization states:

- Saved locally;
- Syncing;
- Synced;
- Offline;
- Conflict;
- Sync failed.

Failed uploads preserve the newest local snapshot and retry after connectivity returns.

### Reconciliation rules

- No remote save: upload and claim the current guest campaign.
- Untouched local starter plus remote save: load the remote campaign.
- Same campaign lineage: choose the highest valid revision.
- Identical checksum: no-op.
- Divergent campaigns: display both saves and require a player choice.

Conflict choices show port, ship, day, money, revision, and modification time. The game never merges divergent simulations or silently overwrites either branch. The unselected branch remains recoverable until explicitly removed.

### Sign-out and recovery

Signing out removes the account-bound working copy from the active UI and returns to a separate guest slot. Unsynchronized changes block immediate sign-out and offer:

- Retry Sync;
- Export Backup;
- Cancel Sign-out.

Backup import/export remains available in guest and authenticated modes.

## 6. 2.5D Caribbean Map

### Scene

Desktop uses a dedicated Three.js scene containing:

- an orthographic camera;
- one textured terrain surface with shallow elevation;
- restrained animated water;
- selectable route lines;
- voyage paths;
- the active player vessel;
- modular town and harbor clusters;
- fog or dimming for undiscovered areas.

This is a fixed regional Caribbean chart. It is not a globe and does not allow unrestricted orbit.

### Camera

- Zoom has fixed minimum and maximum bounds.
- Pan cannot leave the Caribbean region.
- Vertical angle adjusts only within a small readable range.
- Horizontal rotation is limited to a few degrees.
- Reset View restores the approved default.
- Follow Ship recenters the camera on the active vessel.

### Ship models

Each existing ship class receives a matching optimized GLB model. The active model changes after a ship purchase.

- Docked vessels appear offshore beside the current town.
- Traveling vessels follow the plotted route.
- Heading follows the route tangent.
- Subtle sails, wake, and hull movement add life.
- Selecting the vessel opens ship commands in the HUD.

### Town and harbor models

Ports use a shared modular library:

- docks;
- warehouses;
- houses;
- forts and towers;
- vegetation;
- anchored boats;
- harbor props.

Each port receives a distinct composition, faction color, label, and recognizable landmark. Ports do not require six unrelated bespoke model sets.

Undiscovered ports show terrain or muted settlement silhouettes. Discovered ports expose the complete selectable harbor.

### Model delivery and performance

- Use GLB models with compressed geometry and textures.
- Reuse shared geometry and materials.
- Use instancing for repeated buildings, vegetation, docks, and props.
- Use distance-based detail for ships and towns.
- Raycast against simplified invisible selection volumes.
- Load Three.js and models only after entering the desktop map.
- Cache successful map assets after first access.
- Dispose geometry, materials, textures, animations, controls, listeners, and renderer ownership on teardown.

If one model fails, replace it with a simplified marker. If WebGL initialization or context recovery fails, switch to the static map.

### Selection and commands

Map selection is UI state, not simulation mutation. Selecting a port updates the intelligence panel with:

- travel time;
- voyage cost;
- danger;
- related contracts;
- known market information.

Departure remains a separate explicit command in the bottom deck.

### Mobile

Mobile does not initialize Three.js or download GLB assets. It displays a pre-rendered static base map with lightweight HTML or SVG overlays for:

- town compositions;
- ship position;
- routes;
- port coordinates;
- visual state.

Transparent HTML buttons overlay discovered ports, and a destination list remains below the image. Reduced-motion, data-saving, coarse-pointer, or low-capability desktop environments may also use this representation.

## 7. Piracy and Tactical Combat

### Route danger

Visible route danger depends on:

- regional pirate activity;
- cargo value;
- current ship class and cannon strength;
- existing damage;
- time-limited events.

Voyage previews explain danger before departure. Encounters interrupt Advance to Arrival and never appear as unexplained punishment.

### Encounter choices

Before combat, show:

- enemy vessel;
- estimated strength;
- escape chance;
- likely losses;
- surrender terms.

Available choices:

- attempt escape;
- surrender cargo or pay ransom;
- auto-resolve;
- fight manually.

### Tactical rounds

Initial combat is 1-versus-1 and lasts approximately three to six simultaneous planning rounds.

Each round chooses:

1. heading and sail setting;
2. fire, brace, repair, board, or disengage;
3. ammunition when firing.

Ammunition roles:

- round shot damages hull;
- chain shot damages sails and mobility;
- grape shot damages crew and morale.

Both ships move and resolve actions through the same deterministic combat engine.

### Presentation

Desktop combat reuses the optimized Three.js vessel assets in a closer tactical sea scene. The bottom deck contains combat commands; the intelligence panel displays predicted movement, range, damage, morale, and a combat log.

Mobile uses a static or minimally animated tactical presentation with the same decisions and results. No combat path requires twitch input or precise dragging.

### Outcomes

Victory may grant:

- cargo;
- Réal;
- reputation;
- contract progress.

Defeat may cause:

- cargo loss;
- ransom;
- hull, sail, or crew damage;
- forced return to a nearby port.

A single defeat does not immediately end the campaign.

Deferred combat scope:

- ship capture;
- multi-ship battles;
- individually managed crew characters;
- separate boarding minigame.

### Determinism and saves

Manual and automatic combat share:

- resolver;
- seeded random stream;
- ship statistics;
- damage rules.

Combat state is versioned and resumable between rounds. Auto-resolve does not apply hidden penalties for skipping presentation.

## 8. Technical Boundaries

```text
Player input
    ↓
React HUD creates validated command
    ↓
Simulation worker resolves authoritative world state
    ↓
GameView update
    ├── React HUD and panels
    ├── Three.js or static presentation
    └── Local save → cloud synchronization
```

### UI

- `CommandDeckShell` owns layout.
- `ResourceBar`, `NavigationRail`, `IntelligencePanel`, and `CommandDeck` own individual HUD regions.
- A small URL-state adapter owns active screen and UI selection.
- Existing screens become workspace panels.
- No new global-state library is required.

### Accounts and saves

- `AuthProvider` exposes guest, verifying, authenticated, and error states.
- `LocalSaveRepository` owns IndexedDB.
- `RemoteSaveRepository` owns Supabase calls.
- `SaveSyncCoordinator` compares revisions and manages retries/conflicts.
- `ConflictResolver` presents choices without mutating snapshots.

### Map

- `MapSurface` selects `ThreeMap` or `StaticMap`.
- `ThreeMap` owns scene, renderer, camera, model registry, and raycasting.
- Map renderers receive immutable view data and emit UI selection only.
- Renderers cannot issue game commands or mutate world state.

### Combat

The pure combat package owns:

- encounter generation;
- combat state and commands;
- round resolution;
- deterministic enemy decisions;
- auto-resolve;
- outcome application.

Three.js receives `CombatView` presentation data only.

### Schema changes

Explicit migrations cover:

- campaign identity and ownership;
- ship condition;
- voyage encounters;
- resumable combat state.

## 9. Recovery and Error Handling

- Workspace rendering failures leave the HUD and recovery actions available.
- Authentication failure never blocks guest play.
- Corrupt or incompatible cloud snapshots never replace valid local state.
- Interrupted synchronization retains both revisions.
- Individual model failures use simplified markers.
- WebGL failure uses the static map.
- Invalid combat commands preserve the prior snapshot.
- Autosaves occur before encounters and after completed combat rounds.

## 10. Verification

### Command Deck

- URL-backed navigation and restoration;
- desktop, tablet, and 360×800 mobile layouts;
- keyboard navigation and focus restoration;
- screen-reader labels;
- reduced-motion and high-contrast behavior.

### Accounts and saves

- guest campaign claiming;
- email-code authentication states;
- same-lineage revision selection;
- divergent-save conflict handling;
- offline play followed by reconnection;
- sign-out with unsynchronized progress;
- cross-user Row Level Security denial.

### Map

- coordinate projection and ship heading;
- constrained pan, zoom, and tilt;
- port and ship selection;
- model loading, fallback, and disposal;
- WebGL context-loss recovery;
- no Three.js or GLB network requests on mobile.

### Combat

- deterministic replay;
- identical manual and auto-resolve rules;
- hull, sail, crew, morale, and ammunition invariants;
- escape, surrender, victory, and defeat;
- suspend/resume between rounds;
- seeded balance and crash simulation.

### Performance and accessibility budgets

- Initial compressed application remains within the current 12 MB budget.
- Three.js and GLB assets are lazy-loaded.
- The first regional map asset pack remains under 20 MB compressed.
- Desktop targets 60 FPS with a stable 30 FPS fallback.
- 3D renderer device-pixel ratio is capped.
- No required action depends on hover, color, precise dragging, or animation.
- Mobile map and tactical flows remain keyboard- and touch-operable.

### Completion gate

Every milestone must satisfy:

```bash
rtk pnpm verify
rtk git diff --check
```

It must also:

- migrate all prior save fixtures;
- pass the complete affected Playwright journey;
- preserve all earlier trading, contract, shipyard, persistence, PWA, and accessibility journeys;
- demonstrate its exit criteria from a clean checkout.

## 11. Implementation Planning Boundary

This design is intentionally one product roadmap, but implementation must use four separate plans:

1. Maritime Command Deck;
2. Player Accounts and Cloud Continuation;
3. 2.5D Caribbean Map;
4. Piracy and Tactical Combat.

Each plan must be completed and verified before planning assumptions for the next milestone are treated as implemented.
