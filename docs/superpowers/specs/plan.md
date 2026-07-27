# Browser Trading & Strategy Game

## Ideation and Architecture Plan

**Status:** Product and technical blueprint; no implementation code  
**Platform:** Desktop and mobile browsers, installable as a Progressive Web App  
**Genre:** Single-player maritime trading, economic strategy, exploration, and tactical naval combat  
**Business model recommendation:** Premium game or paid early access; no energy timers, gacha, or pay-to-win economy  
**Design stance:** Inspired by high-level mechanics found in the supplied Java archive and documented Port Royale 2 systems, while using original code, data, writing, art, names, and balancing

---

## 1. Executive Recommendation

Build a local-first, pause-anywhere strategy sandbox in which the player begins with one small ship, a little capital, and partial knowledge of an island region. The player discovers ports, studies shortages, buys and sells cargo, accepts contracts, upgrades ships, develops production businesses, and eventually manages captains and automated routes. Naval encounters are short, turn-based tactical decisions built around heading, speed, range, ammunition, morale, and boarding.

The game should feel like a complete strategy title rather than a simplified idle game. Its mobile design should come from focus and presentation:

- one meaningful decision per screen;
- a simulation that pauses for decisions;
- short actions that fit a three-to-five-minute session;
- deeper planning available when the player has twenty minutes;
- touch-first controls without removing desktop efficiency;
- automation that is earned after the player understands the underlying trade;
- reliable offline saves and instant resume.

The recommended product shape is a focused single-player sandbox first. Online accounts, cloud saves, daily scenarios, and leaderboards can be added later without making the economy server-dependent.

### Recommended product promise

> Read the islands, move what people need, build a maritime enterprise, and decide what kind of power you become.

### Core differentiators

1. **Markets are places, not price lists.** Supplying a shortage changes a port’s health, local reputation, production, and future opportunities.
2. **Automation is progression.** The player starts by making individual trades and ends by designing resilient logistics networks.
3. **Combat protects or disrupts commerce.** Ships, weapons, escorts, and privateering matter because cargo and routes matter.
4. **Mobile play is complete, not secondary.** Every system is designed for touch, interruption, and resumption.
5. **The visual identity is original 16-bit console-era pixel art.** It evokes the clarity and charm of old cartridge strategy games without copying any Nintendo property, character, interface, or palette.

---

## 2. What the Supplied Java Archive Actually Contains

The supplied file was inspected as a ZIP/JAR archive without executing it.

### Archive identity

- File: `port_royale_2_152153.jar`
- Size: 190,568 bytes
- SHA-256: `62230e5760bc01d19d1658a1541471672092c880fe0a12836ee369f393dac8d6`
- Integrity: all archived entries pass ZIP validation
- Platform: Java ME, CLDC 1.0, MIDP 1.0
- Entry class: `z`
- Reported version: `1.4.0`

The archive is not a pristine signed release. Its manifest names `mob.ua`, its title screen contains a distributor banner, and several timestamps postdate the 2004 class files. The underlying game still identifies Elkware in embedded material, but archive provenance should be treated cautiously.

### Archive structure

The JAR contains:

- seven obfuscated Java classes;
- one binary resource pack;
- one Russian localization table with 301 records;
- one English control/help file;
- four standalone PNG images;
- eight MIDI files;
- Java ME RecordStore persistence references;
- Nokia full-screen canvas APIs.

The binary resource pack contains 107 indexed resources, including 101 PNG images. Visible resources include:

- commodity and action icons;
- production-building sprites;
- twelve ship illustrations;
- map and route markers;
- hull, sail, crew, boarding, ramming, and cannon indicators;
- character portraits;
- governor, tavern, shipyard, warehouse, and combat backdrops;
- town and maritime encounter scenes;
- framed mobile interface elements.

### Directly evidenced gameplay

The archive supports the following high-level systems:

- a Caribbean map with 60 named cities;
- discovery of previously unknown ports;
- eight goods: wood, grain, sugar, cotton, hemp, food, clothing, and rum;
- buying and selling goods through city, ship, and production-stock transfers;
- owned production buildings;
- a local trustee who can automatically sell production output;
- twelve ship classes;
- ship purchase, sale, and port repair;
- a seventeen-rank wealth progression;
- tavern missions;
- delivery, passenger, smuggling, pirate-hunting, rescue, enemy-attack, salvage, floating-cargo, and treasure events;
- turn-based naval movement using chosen direction and speed;
- cannon fire, boarding, and ramming;
- ammunition that targets hull, sails, or crew;
- enemy-ship capture after victory;
- mission review, auto-battle, escape attempts, saving, settings, and records.

### Most reusable ideas

| Archive idea | Why it remains strong | Modern adaptation |
|---|---|---|
| Discover ports by sailing | Exploration and economics reinforce one another | Fog of knowledge, stale market intelligence, rumors, and chart upgrades |
| Eight readable goods | Small enough to learn, broad enough for routes | Launch with 10–12 goods and clear production groups |
| City/ship/stock transfers | Makes logistics physical and understandable | One trade sheet with source, destination, capacity, price impact, and projected margin |
| Trustee auto-selling | Early form of earned automation | Port managers, stock targets, route rules, and exception alerts |
| Wealth-based rank | Progress emerges from the economy | Eight clear license tiers using net worth, reputation, and accomplishments |
| Direction-and-speed combat turns | Tactical decisions without twitch controls | Simultaneous planning rounds with heading, sail, weapon, and intent |
| Hull/sail/crew damage | Each weapon changes the tactical objective | Preserve the triangle and add morale/surrender to reduce grind |
| Tavern mission templates | Gives direction without closing the sandbox | Context-sensitive contracts tied to shortages, politics, risk, and relationships |
| Ship capture | Victory creates economic choices | Keep, tow, ransom, salvage, or return a captured vessel |
| Compact venue screens | Proven way to compress a large world onto a small device | Rich port dashboard with focused full-screen destinations on mobile |

### What should not be copied

- original code or obfuscated class behavior;
- original images, sprites, music, portraits, UI frames, or extracted resources;
- the exact progression table, prices, balance, mission text, or title;
- distributor modifications;
- trademarked branding or presentation likely to imply an official Port Royale product.

The archive is useful as design research, not as an asset or code source.

---

## 3. Product Approaches Considered

### Approach A — Local-first focused sandbox

**Recommended.**

The game runs fully in the browser, requires no account, and stores saves locally. A thin optional backend adds cloud saves and challenge seeds later.

**Advantages**

- fastest route to a complete and trustworthy game;
- works offline and on unreliable mobile connections;
- no server cost for every simulation tick;
- easy pause/resume behavior;
- deterministic simulation is easier to test;
- premium-game positioning fits the design.

**Trade-off**

- no shared world or live player economy at launch.

### Approach B — Connected asynchronous strategy world

Each player has a private company, but trade competitions, weekly scenarios, and contract boards are server-backed.

**Advantages**

- stronger retention and social comparison;
- daily or weekly content can extend longevity;
- cloud saves are inherent.

**Trade-off**

- economy security, cheating, server authority, moderation, and live operations become first-order concerns;
- offline play becomes limited or requires reconciliation;
- substantially larger production and operating scope.

### Approach C — Full grand-strategy simulation

Launch with dozens of ports, many production chains, faction war, city ownership, land combat, and large fleets.

**Advantages**

- closest to the breadth associated with classic PC trading simulations;
- high long-term depth.

**Trade-off**

- onboarding, mobile readability, balancing, and content production become risky;
- the core trading loop can disappear under systems before it is proven fun.

### Decision

Use **Approach A** and architect it so selected Approach B features can be added. Do not design the launch game around a future MMO or shared economy.

---

## 4. Player Fantasy and Design Pillars

### Player fantasy

The player is an independent shipmaster becoming a regional power through judgment rather than destiny. They learn where goods come from, recognize shortages, take calculated risks, cultivate allies, and gradually turn one ship into a network.

### Pillar 1 — Information creates opportunity

Profit should come from understanding:

- which ports produce a good;
- which ports consume it;
- how old the available price information is;
- what weather, war, festivals, shortages, or blockades are changing;
- whether cargo space is better used for a safe staple or a risky luxury;
- whether reputation or permits affect the deal.

The game should not hide the rules, but it should make fresh information valuable.

### Pillar 2 — Growth changes the job

The player’s role evolves:

1. trader;
2. route planner;
3. producer;
4. fleet manager;
5. political and commercial power.

Each layer should reduce repetitive work from the previous layer instead of adding the same work at a larger scale.

### Pillar 3 — Every voyage has a reason

Before departure, the player should understand:

- destination;
- estimated arrival;
- expected cargo margin;
- risk;
- contract relevance;
- repair and supply requirements;
- new information likely to be gained.

Travel should not be empty waiting.

### Pillar 4 — Conflict is costly and legible

Combat is not a separate arcade game. It is a consequence of route choice, cargo value, politics, escort strength, and reputation. The player should be able to avoid, deter, auto-resolve, retreat from, or tactically fight most encounters.

### Pillar 5 — Short session, long plan

A short session can complete one useful action:

- review an arrival;
- execute a trade;
- adjust a route;
- resolve a contract;
- issue a production order;
- play a naval encounter.

A long session can redesign a network or pursue a strategic objective.

---

## 5. Core Game Loop

### Minute-to-minute loop

1. Inspect a port, rumor, contract, or route alert.
2. Compare demand, price, distance, capacity, and risk.
3. Buy, sell, transfer, repair, equip, or accept a contract.
4. Choose a destination or route.
5. Advance time until arrival or an interrupting event.
6. Resolve market changes, discoveries, encounters, and consequences.
7. Reinvest profit or preserve liquidity.

### Session loop

1. Review the captain’s log and priority alerts.
2. Resolve newly arrived ships.
3. Make one or more manual trades.
4. Adjust automated routes and stock rules.
5. Accept or complete contracts.
6. Invest in a ship, building, captain, chart, permit, or relationship.
7. Save automatically on a stable world state.

### Long-term loop

1. Discover regions and production patterns.
2. Build profitable trade corridors.
3. Establish production and warehouses.
4. Hire captains and automate mature routes.
5. Use reputation to unlock permits and political contracts.
6. Choose lawful commerce, opportunistic privateering, smuggling, anti-piracy, or a mixed career.
7. Complete regional ambitions and scenario goals.

### Failure model

Avoid a single abrupt game-over caused by one bad battle.

Use graduated setbacks:

- lost cargo;
- damaged or captured ship;
- injured crew;
- failed contract penalty;
- damaged reputation;
- debt or emergency loan;
- temporary loss of a route;
- forced return to a starter vessel.

True bankruptcy can exist, but recovery mechanisms should appear before it.

---

## 6. World and Map Design

### Setting recommendation

Use a **fictionalized Age-of-Sail archipelago inspired by Caribbean geography**, not a one-to-one historical recreation. Historical winds, distances, architecture, trade patterns, and political tensions can inform the world, while fictional nations and ports provide creative and ethical freedom.

The setting should not turn enslaved people into commodities or use colonial exploitation as cheerful decoration. Exploitation, coercion, and political power can appear in writing and consequences without being rewarded as a dehumanizing trade mechanic.

### Launch map

**Vertical slice:** 6 ports in one region  
**MVP:** 12 ports across two regions  
**Version 1.0:** 24 ports across four regions  
**Later expansion:** 36–48 ports if route management remains readable

Each port has:

- region and faction;
- population band;
- prosperity and stability;
- local production slots;
- consumption profile;
- warehouse capacity;
- shipyard capability;
- defense and piracy risk;
- relationships and permits;
- market history;
- active events;
- characters and contract sources.

### Map interaction

The map is continuous visually but graph-based for simulation.

- Ships travel along generated sea lanes between waypoints.
- Currents, wind zones, reefs, storms, and patrol areas modify time and risk.
- The player can plot direct, safe, fast, or stealth-oriented paths.
- The simulation calculates travel over hourly ticks.
- The renderer interpolates movement smoothly without making frame rate part of game logic.

### Knowledge model

Use three levels of information:

1. **Known geography:** port location and faction.
2. **Known economy:** production and general demand.
3. **Fresh market intelligence:** current price, stock, event, and risk.

Market data ages. Old information remains visible with a freshness label and widening forecast range. This creates exploration and courier value without hiding the user interface.

### Travel controls

- Tap a destination to preview route, time, risk, and relevant contracts.
- Hold or open details to compare routes.
- Confirm departure with a single clear action.
- Support “advance to next arrival or event.”
- Pause automatically for player-owned convoy arrivals, urgent shortages, combat, contract deadlines, and major political changes.

---

## 7. Economy and Production

### Launch goods

Use twelve goods grouped by purpose:

**Staples**

- grain;
- preserved food;
- timber.

**Raw materials**

- cotton;
- hemp;
- sugar cane;
- dye or indigo.

**Manufactured goods**

- cloth;
- rope;
- tools;
- refined sugar.

**Luxury**

- spirits or rum.

The exact names can change with the final setting. The important structure is a small, readable set with visible dependencies.

### Production chains

Keep launch chains to one or two steps:

- grain → preserved food;
- hemp → rope;
- cotton + dye → cloth;
- sugar cane → refined sugar or spirits;
- timber + tools → ship repair supplies.

Every chain should create route questions, not merely passive income.

### Market model

Each port tracks:

- current stock;
- daily local production;
- daily household consumption;
- daily industrial consumption;
- target days of supply;
- import/export pressure;
- active modifiers;
- recent transaction history.

Price is derived from:

- base value;
- stock relative to target days of supply;
- recent purchases and sales;
- local event modifiers;
- faction taxes and permits;
- player reputation;
- contract or blockade effects.

Use a bounded scarcity curve rather than unrestricted exponential prices. A town can become desperate, but one shortage should not generate infinite money.

### Trade interaction

The trade sheet shows:

- player stock;
- port stock;
- unit price;
- quantity control;
- total price;
- cargo capacity after trade;
- average purchase price of held cargo;
- estimated profit at known ports;
- effect on local shortage and reputation;
- warning when the transaction has meaningful price slippage.

Price changes should be quoted before confirmation. The player should never discover after tapping “buy” that later units silently cost much more.

### Port welfare

Supplying needed goods can:

- improve prosperity;
- stabilize population;
- increase production efficiency;
- improve local and faction reputation;
- unlock contracts or permits;
- lower piracy or unrest over time.

Buying the last essential supplies can:

- reduce reputation;
- worsen shortages;
- trigger local criticism;
- make future prices less favorable.

Profit and public value should sometimes align and sometimes conflict.

### Warehouses and managers

Warehouses provide:

- local stock;
- reserve targets;
- storage costs;
- production inputs;
- route transfers;
- auto-buy and auto-sell thresholds.

Managers can be instructed to:

- retain a minimum reserve;
- sell above a target stock;
- buy below a target stock;
- refuse purchases above a maximum price;
- reserve contract cargo;
- prioritize player-owned production.

### Automated routes

Automation unlocks after the player hires a qualified captain and has manually completed enough trades to understand the corridor.

Route rules support:

- ordered port stops;
- desired cargo;
- minimum purchase stock;
- maximum purchase price;
- minimum sale price;
- warehouse load/unload targets;
- repair threshold;
- minimum reserve cash;
- danger tolerance;
- pause-on-exception conditions.

The route preview simulates recent market conditions and displays:

- estimated cycle time;
- expected gross margin;
- wages, repairs, taxes, and storage;
- risk range;
- capacity utilization;
- reasons a route may fail.

Automation should produce alerts only for exceptions, not narrate every routine transaction.

### Economy safeguards

- integer quantities and money units in the simulation;
- bounded prices;
- no negative stock;
- transaction fees and travel costs that prevent zero-risk loops;
- production inputs consumed before outputs are created;
- route competition that can saturate a market;
- events with announced duration ranges;
- no hidden rubber-banding that targets the player personally.

---

## 8. Ships, Fleets, and Captains

### Ship attributes

Each ship class has:

- cargo capacity;
- map speed;
- maneuverability;
- hull;
- sails;
- crew capacity;
- cannon slots;
- draft or shallow-water access;
- upkeep;
- visibility or threat;
- purchase and repair cost.

### Launch ship roster

Use six classes for MVP:

1. cutter;
2. sloop;
3. brig;
4. merchant barque;
5. frigate;
6. galleon.

Expand toward ten or twelve only when each class has a distinct economic or tactical purpose.

### Fleet structure

- A convoy contains one lead ship and up to two escorts in MVP.
- Cargo is tracked per convoy for easy trading, with optional ship-level load details.
- Speed is limited by the slowest participating ship.
- Escort stance affects deterrence, pursuit, and retreat.
- Large convoys are efficient but visible and expensive.

### Captains

Captains have a small set of legible skills:

- navigation;
- trade;
- logistics;
- command;
- caution or aggression trait.

Captains gain experience through relevant actions. They do not require constant equipment micromanagement.

---

## 9. Naval Combat

### Combat recommendation

Use **short simultaneous-planning tactical rounds**, inspired by the archive’s direction-and-speed turns.

Each round:

1. Review predicted movement arcs and firing ranges.
2. Choose heading and sail setting.
3. Choose an action: fire, brace, repair, board, ram, disengage, or hold.
4. Both sides move.
5. Weapons and collisions resolve.
6. Morale, damage, and surrender are updated.

### Damage model

Preserve the useful three-target structure:

- round shot damages hull;
- chain shot damages sails and maneuverability;
- grape shot damages crew and morale.

Add:

- fire and flooding as temporary conditions;
- morale and surrender;
- officer injuries as events, not permanent stat spreadsheets;
- repair actions with limited supplies.

### Boarding

Boarding depends on:

- range and relative speed;
- crew count;
- crew morale;
- ship height and class;
- boarding equipment;
- prior grape-shot damage.

Boarding should be resolved as a concise tactical contest, not a separate real-time action game.

### Combat scale

- one-to-three player ships;
- one-to-three enemy ships;
- typical battle: three to six rounds;
- target duration: two to four minutes;
- pause-safe after every round.

### Avoidance and auto-resolution

Before combat, show:

- estimated win chance as a range;
- likely cargo and ship loss;
- escape chance;
- surrender terms if known.

Auto-resolve must use the same underlying combat model. It must not secretly punish players for skipping animation.

### Victory choices

After victory:

- take cargo;
- capture and tow a ship;
- salvage;
- ransom;
- release for reputation;
- return a vessel under a contract.

### Why combat remains secondary

Contemporary reviews of both the PC and mobile versions found the economic game stronger than the action controls. Combat should provide risk, variety, and stories without consuming most production effort or blocking players who prefer commerce.

---

## 10. Missions, Politics, and Reputation

### Contract categories

**Commercial**

- deliver a quantity by a deadline;
- relieve a shortage;
- transport production inputs;
- procure a rare ship or tool.

**Passenger and courier**

- carry a passenger;
- deliver sealed dispatches;
- chart an unknown route;
- recover a message or lost cargo.

**Legal risk**

- smuggle restricted goods;
- evade inspection;
- expose a corrupt official;
- choose whether to betray an employer.

**Security**

- escort a convoy;
- hunt a pirate;
- rescue a captive;
- recover a stolen ship;
- defend a port lane.

**Political**

- supply a faction during war;
- carry a letter of marque;
- disrupt an enemy route;
- negotiate or deliver aid.

### Contract generation

Contracts should emerge from simulation state:

- shortages generate relief and procurement work;
- pirate pressure generates escorts and hunts;
- wars generate military supply and privateering;
- prosperity generates passenger and luxury demand;
- damaged production generates input contracts.

### Reputation

Track separate values for:

- each faction;
- important ports;
- lawful merchants;
- underworld contacts.

Reputation changes prices, permits, inspections, contracts, ship access, and political trust. The user interface must preview meaningful consequences before the player commits.

### Politics

For version 1.0:

- four rival factions;
- peace, tension, and war states;
- port ownership;
- legal privateering through time-limited commissions;
- embargoes and restricted goods;
- no land combat.

Town capture and city ownership should be deferred until the economic game is proven.

---

## 11. Progression

### Rank structure

Use eight ranks instead of reproducing the archive’s seventeen:

1. deckhand;
2. trader;
3. shipmaster;
4. factor;
5. fleet captain;
6. charter merchant;
7. magnate;
8. sea lord.

Rank should use a composite score:

- net worth;
- completed contracts;
- reputation;
- discovered ports;
- route quality;
- production network milestones.

This prevents pure wealth grinding from being the only path.

### Unlock pattern

| Stage | New capability |
|---|---|
| Start | One ship, manual trade, local contracts |
| Early | Second ship class, basic repairs, regional chart |
| Developing | Warehouse, first production building, manager rules |
| Established | Captains, repeating trade routes, escorts |
| Influential | Faction permits, political contracts, larger ships |
| Powerful | Multi-region network, advanced production, privateering |
| Endgame | Scenario ambitions, regional crises, legacy score |

### Career expression

Do not force a permanent class. Let repeated behavior create strengths and opportunities:

- merchant;
- industrialist;
- explorer;
- protector;
- privateer;
- smuggler.

The player may mix these roles, but reputation consequences prevent every choice from being equally compatible.

### Endgame

Sandbox play can continue, but scenarios need explicit ambitions:

- build a resilient four-region supply network;
- restore prosperity to a struggling region;
- defeat a major pirate confederation;
- become the preferred merchant of two rival factions;
- reach a target net worth without illegal trade;
- dominate a luxury chain while maintaining public welfare.

---

## 12. Mobile and Desktop User Experience

### Shared information architecture

Five primary destinations:

1. Map
2. Port
3. Fleet
4. Ledger
5. Journal

### Mobile layout

- portrait is the default management orientation;
- landscape is supported for map and combat;
- bottom navigation remains reachable with one thumb;
- full-screen map with compact status strip;
- port actions appear as large cards;
- trade opens as a bottom sheet or full-screen sheet;
- quantity controls support tap, hold, step, and “max safe”;
- critical actions use sticky confirmation areas;
- safe-area insets are respected;
- no hover-only information;
- no drag-only interaction;
- minimum touch target of 44–48 CSS pixels.

### Desktop layout

- map remains central;
- contextual right panel for the selected port, fleet, or route;
- bottom ledger strip for time, money, alerts, and playback speed;
- keyboard shortcuts for pause, speed, map filters, fleet cycling, and journal;
- pointer tooltips supplement, but never replace, visible labels.

### Key screens

#### Map

- convoy positions;
- port markers;
- faction and risk overlays;
- shortages;
- route lines;
- weather;
- data freshness;
- selected-ship route preview.

#### Port dashboard

- visual port illustration;
- market condition;
- local production;
- shipyard;
- warehouse;
- governor or council;
- tavern and contracts;
- player property;
- current events.

#### Trade sheet

- source and destination stock;
- prices and quantities;
- cargo capacity;
- projected margin;
- welfare and reputation consequence;
- contract reservation;
- confirm transaction.

#### Fleet

- ship cards;
- condition;
- crew;
- cargo;
- captain;
- orders;
- upkeep;
- escort stance.

#### Ledger

- profit and loss;
- trade history;
- route performance;
- production costs;
- asset value;
- faction taxes;
- price charts.

#### Journal

- priority alerts;
- contracts;
- discoveries;
- political state;
- tutorial advice;
- searchable event history.

### Notification philosophy

Use three levels:

- **interrupt:** combat, bankruptcy risk, expiring critical contract;
- **banner:** arrival, rank-up, production stopped;
- **log only:** routine route trades, small price changes.

Players can customize which events pause time.

### Accessibility

- full keyboard operation;
- scalable body text independent of pixel-art assets;
- high-contrast UI mode;
- icons always paired with labels where meaning matters;
- color-blind-safe port and faction markers using shapes and patterns;
- reduced-motion mode;
- subtitles and visual sound indicators;
- combat preview does not rely only on red/green.

---

## 13. Visual and Audio Direction

### Art direction

Use an original **16-bit console-era maritime strategy** style:

- crisp silhouettes;
- restrained animation;
- warm parchment, indigo sea, sun-faded coral, dark timber, brass, and canvas;
- strong value contrast;
- chunky readable icons;
- characterful portraits with limited shading;
- diorama-like isometric ports.

The aim is nostalgic clarity, not imitation of a particular Nintendo game.

### Pixel specifications

Suggested internal targets:

- map tiles: 16×16 or 24×24 source pixels;
- map ship sprites: 24–40 pixels long;
- combat ship sprites: 80–128 pixels long;
- character portraits: 64×64 or 96×96;
- port backdrops: 320×180;
- building sprites: 48×48 or 64×64;
- commodity icons: 20×20 or 24×24.

Scale pixel art with nearest-neighbor rendering. UI body text should use a highly legible screen font rather than forcing tiny bitmap text.

### Palette

- one 32–48 color base palette;
- regional accent ramps;
- separate semantic colors for scarcity, surplus, danger, ownership, and stale information;
- avoid using hue alone for state.

### Animation budget

- ships: 2–4 wake/sail frames plus heading rotations;
- water: sparse tile shimmer;
- ports: smoke, flags, birds, loading activity;
- combat: short cannon, impact, sail damage, fire, and boarding cues;
- portraits: mostly static with occasional blink or expression swap;
- transitions under 200 ms and disabled by reduced-motion preference.

### Art production workflow

1. Moodboards and silhouette exploration.
2. Original palette and shape language.
3. One map tile set, one port, six goods, and three ships as a style test.
4. Mobile readability test at actual physical size.
5. Sprite atlas and naming standards.
6. Human review for consistency and legal distinctness.

AI-generated imagery may help mood exploration, but production pixels should be redrawn, cleaned, and owned as an original cohesive set.

### Audio direction

- short tracker-like themes using plucked strings, woodwinds, hand percussion, and restrained maritime ambience;
- separate port, open-sea, danger, and victory cues;
- brief UI sounds with strong semantic identity;
- audio bundles loaded by scene;
- music and effects independently adjustable;
- no constant loud “pirate” caricature.

---

## 14. Technical Architecture

### Recommended stack

**Language and repository**

- TypeScript throughout;
- monorepo with shared simulation, client, content, and optional server packages.

**Application shell**

- React for menus, trade screens, ledger, forms, accessibility, and responsive layout;
- CSS design tokens and responsive container queries;
- Progressive Web App shell and service worker.

**Map and combat rendering**

- PixiJS 8 for the animated map, ships, effects, and combat scene;
- DOM overlays only where accessibility or complex text interaction is required.

**Simulation**

- pure TypeScript domain engine;
- owned by a dedicated Web Worker;
- fixed deterministic ticks;
- seeded pseudo-random generation;
- integer money and inventory.

**Local persistence**

- IndexedDB through Dexie;
- versioned schemas and transactional saves;
- export/import backup.

**Optional backend**

- thin TypeScript HTTP API;
- managed PostgreSQL-compatible database;
- object storage for compressed cloud-save blobs;
- background jobs for retention, challenge seeds, and leaderboard validation.

### Why React plus PixiJS

This game is mostly complex strategy UI with one animated map and one tactical scene. A full game framework would duplicate scene, state, and interface responsibilities while making accessible forms and responsive panels harder.

PixiJS currently supports:

- automatic WebGPU/WebGL renderer selection;
- asset manifests and bundles;
- sprite sheets;
- configurable interaction features;
- Web Worker adapters and OffscreenCanvas paths.

Keep OffscreenCanvas rendering as an optimization, not a launch requirement. The first architectural requirement is to move simulation off the main thread.

Phaser remains a valid alternative for a more animation- or scene-heavy game. Its built-in scene lifecycle, camera, tilemap, scale, input, and mobile renderer optimizations are attractive, but they are more framework than this management-focused product needs.

### System boundaries

```text
UI shell
  ├─ responsive navigation and screens
  ├─ accessible forms and charts
  └─ player command creation

Render layer
  ├─ map scene
  ├─ port ambience
  └─ tactical combat presentation

Simulation worker
  ├─ time and scheduler
  ├─ economy and production
  ├─ fleets and travel
  ├─ missions and events
  ├─ factions and reputation
  ├─ combat resolution
  └─ deterministic random stream

Persistence
  ├─ snapshots
  ├─ autosave ring
  ├─ migrations
  ├─ export/import
  └─ optional cloud sync

Content
  ├─ ports and factions
  ├─ goods and recipes
  ├─ ships and buildings
  ├─ contract templates
  └─ localization
```

### Command and event flow

1. UI creates a validated player command.
2. The command is sent to the simulation worker.
3. The worker checks preconditions against authoritative local state.
4. The worker applies the command on the next stable tick.
5. The worker emits domain events and a compact view-state patch.
6. React and PixiJS update from view state.
7. Stable milestones trigger an atomic autosave.

The UI must never mutate simulation state directly.

### Simulation timing

- fixed one-hour economic/travel tick;
- daily production and consumption settlement;
- variable visual interpolation independent of tick rate;
- pause, 1×, 4×, and “advance to event” modes;
- no simulation progress while the application is closed for MVP;
- optional bounded offline progress can be evaluated later.

### Determinism

The same:

- initial content version;
- world seed;
- ordered command sequence;
- simulation version

must produce the same result.

This enables:

- reproducible bug reports;
- balance simulation;
- safe replay of recent commands;
- trustworthy auto-resolution;
- future verified challenge seeds.

### Content architecture

Game content is data-driven and schema-validated:

- stable string IDs;
- no direct array-index dependencies;
- content version recorded in every save;
- references validated during build;
- localization separate from simulation values;
- balance tables exportable for design review.

---

## 15. Save System

### Local-first behavior

No account is required.

Provide:

- three manual save slots;
- ten rotating autosaves;
- one suspend/resume snapshot;
- named scenario saves;
- export to a user-downloadable backup;
- import with validation and preview.

### Save contents

- schema version;
- simulation version;
- content version;
- world seed;
- current world snapshot;
- recent command journal;
- player settings;
- checksum;
- creation and modification timestamps;
- device-independent save ID.

### Atomic save process

1. Serialize a stable simulation snapshot in the worker.
2. Validate required fields.
3. Write snapshot, metadata, and command tail in one IndexedDB transaction.
4. Mark the new revision complete.
5. Only then retire the oldest autosave.

Dexie supports versioned IndexedDB schemas, upgrade callbacks, atomic upgrade transactions, and streamed database export/import. Migrations should be tested with real saves from every released version.

### Browser storage risk

- request persistent storage when supported, with a plain explanation;
- show whether the current device has granted persistence;
- encourage periodic export for local-only players;
- never claim local browser storage is an infallible backup;
- keep save blobs compact;
- warn before clearing all data.

### Cloud sync

Optional account-based sync can use:

- immutable save revisions;
- monotonic revision numbers;
- server timestamps;
- checksum verification;
- “keep both” conflict handling.

Never silently overwrite a divergent save. Duplicate it and let the user choose after seeing time played, date, rank, and location.

---

## 16. Backend Scope

### MVP

No backend is required for gameplay.

Optional minimal services:

- privacy-respecting crash reports;
- content manifest hosting;
- update notes.

### Post-MVP

Add:

- account authentication;
- cloud-save upload/download;
- cross-device settings;
- daily or weekly scenario seeds;
- opt-in leaderboards;
- aggregated balance telemetry.

### Backend data

Store:

- account ID;
- save metadata;
- encrypted-in-transit save blobs;
- challenge submissions;
- consented telemetry;
- content and simulation version.

Do not store every economic tick.

### Future competitive features

If asynchronous competition is added, the server must replay or independently validate submitted command sequences. Never trust client-reported money, rank, time, or score.

---

## 17. Performance and Reliability Targets

### Initial targets

- first interactive shell under 3 seconds on a mid-range mobile connection after the initial asset bundle;
- cached return load under 1 second where the browser allows;
- stable 60 FPS map presentation on modern devices and acceptable 30 FPS fallback;
- simulation tick budget under 8 ms in the worker for the version 1.0 world;
- no UI task longer than 50 ms during normal play;
- autosave under 250 ms without visible interruption;
- initial download budget under 12 MB;
- optional audio and regional art loaded as bundles.

### Asset strategy

- texture atlases by scene and region;
- separate critical shell bundle;
- progressive map-region bundles;
- compressed audio;
- destroy unused textures when leaving heavy scenes;
- resolution caps for high-density mobile screens;
- battery-saver mode with reduced effects and 30 FPS rendering.

### Recovery

- worker heartbeat and restart path;
- last stable autosave preserved before risky migrations;
- corrupted save never replaces the previous valid revision;
- failed cloud upload leaves local state untouched;
- crash report can include seed, versions, and recent commands only with consent.

---

## 18. Testing and Balance Strategy

### Simulation tests

Verify:

- deterministic replay;
- money and stock never become invalid;
- goods are conserved except at explicit production, consumption, loss, or destruction events;
- production does not run without inputs;
- ship capacity is never exceeded;
- travel time is positive;
- contract deadlines behave consistently across time speeds;
- route rules obey reserve cash and stock limits;
- auto-resolve uses the same combat rules;
- reputation previews match applied outcomes.

### Save tests

- round-trip every save schema;
- migrate fixtures from every public version;
- interrupted transaction preserves the prior valid save;
- export/import preserves exact simulation state;
- cloud conflicts create two recoverable revisions.

### Economy balance

Run thousands of seeded simulations with scripted strategies:

- staple trader;
- luxury trader;
- producer;
- automated-route player;
- combat-heavy player;
- cautious player;
- random trader.

Measure:

- time to first meaningful upgrade;
- bankruptcy rate;
- median profit by route type;
- price volatility;
- route saturation;
- value of production versus trade;
- combat reward relative to risk;
- usefulness of every ship and good.

### User testing

Test separately:

- first 15 minutes;
- first hour;
- first automated route;
- first production chain;
- first combat;
- returning after a week;
- portrait mobile;
- landscape mobile;
- keyboard-only desktop.

### Quality gates

- no unreadable 10-pixel body text;
- no required hover;
- no loss of progress from ordinary tab suspension;
- no unexplained negative profit;
- no major action without consequence preview;
- no tutorial step that requires memorizing an unseen fact.

---

## 19. Scope and Roadmap

### Phase 0 — Design validation

Deliver:

- economy spreadsheet;
- paper prototype of six-port routes;
- map, trade, and combat wireframes;
- original pixel-art style test;
- deterministic simulation specification;
- save-schema specification.

Exit when:

- a six-port model produces multiple viable routes;
- new players can explain why prices changed;
- mobile trade interaction is comfortable.

### Phase 1 — Trading vertical slice

Scope:

- 6 ports;
- 6 goods;
- 3 ship classes;
- manual trade;
- travel;
- discoveries;
- contracts;
- local autosave;
- map and port UI.

Exclude:

- production;
- route automation;
- politics;
- tactical combat.

Exit when the trade/travel loop remains engaging for repeated 20-minute sessions.

### Phase 2 — Enterprise layer

Add:

- 12 ports;
- 10–12 goods;
- warehouses;
- five production chains;
- captains;
- automated routes;
- ledger and route analytics;
- reputation.

Exit when automation reduces repetition while creating better planning decisions.

### Phase 3 — Risk and conflict

Add:

- piracy risk;
- escorts;
- tactical naval combat;
- auto-resolve;
- ship capture;
- repair and crew systems;
- security contracts.

Exit when commerce-focused players can avoid most battles and combat-focused players still depend on the economy.

### Phase 4 — Political sandbox

Add:

- 24 ports;
- four factions;
- permits;
- embargoes;
- war states;
- privateering;
- advanced contracts;
- eight-rank progression;
- scenario ambitions.

### Phase 5 — Release polish

Add:

- complete accessibility pass;
- onboarding;
- performance tiers;
- full audio;
- cloud saves if stable;
- daily seeded scenarios if validation is ready;
- localization pipeline.

### Explicitly deferred

- multiplayer shared economy;
- city capture;
- land battles;
- player-built towns;
- real-time twitch naval combat;
- unlimited fleet sizes;
- procedural narrative generated at runtime;
- offline progress while closed;
- live-service monetization.

---

## 20. Major Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Economy becomes spreadsheet work | Limit goods, show causes, use opportunity summaries, and preserve manual control |
| Automation makes the game play itself | Unlock it gradually, require rules, surface exceptions, and create changing conditions |
| Combat steals scope from trading | Keep battles short, optional, auto-resolvable, and economically grounded |
| Mobile UI becomes cramped | One focused screen at a time, bottom sheets, large targets, scalable text |
| Large map becomes unreadable | Progressive regions, filters, clustering, stale-data labels, semantic zoom |
| Price system feels arbitrary | Show stock, days of supply, trends, modifiers, and transaction impact |
| One loss destroys a campaign | Graduated setbacks, surrender, insurance or loans, recovery ship |
| Saves disappear from browser cleanup | Persistent-storage request, rotating revisions, export, optional cloud sync |
| Historical setting trivializes exploitation | Fictionalize factions, avoid human commodification, use consequences and consultation |
| Pixel art lacks cohesion | Fixed palette, scale rules, silhouette tests, human cleanup, asset review |
| Scope expands toward a full PC sequel | Preserve phased gates and explicit deferred list |

---

## 21. Success Criteria

### First-session goals

- player completes a profitable trade within 10 minutes;
- player understands one price change without reading a manual;
- player discovers or chooses a second port within 15 minutes;
- the game creates a meaningful next objective before the session ends.

### Midgame goals

- first automated route feels earned;
- production changes route planning;
- at least three career styles are viable;
- players can recover from a lost battle or failed contract;
- route alerts are useful without becoming noisy.

### Product goals

- fully playable offline after installation;
- no account required;
- mobile and desktop share the same complete save;
- a five-minute mobile session produces progress;
- a one-hour session supports deep planning;
- the economy remains understandable at 24 ports;
- combat is engaging but not mandatory.

---

## 22. Final Decision Summary

Build the smallest version that proves this progression:

> manual trade → informed routes → owned production → delegated logistics → political and naval consequences.

Use:

- React for the strategy interface;
- PixiJS for map and combat rendering;
- a deterministic TypeScript simulation in a Web Worker;
- IndexedDB/Dexie for local-first saves;
- an optional thin backend only for cloud and challenge features;
- original 16-bit console-era pixel art;
- turn-based simultaneous naval rounds;
- twelve readable goods and six launch ship classes;
- 12 ports for MVP and 24 for version 1.0.

Do not begin with:

- a shared online economy;
- a full 60-port world;
- land warfare;
- city conquest;
- real-time action combat;
- dozens of production chains.

The supplied Java game demonstrates that trading, building, missions, discovery, and tactical ship combat can survive severe mobile constraints. A modern browser version should preserve that compact clarity while adding transparent economics, responsive touch design, robust saves, earned automation, and an original visual identity.

---

## 23. Sources

### Supplied archive

- docs/references/port_royale_2_152153.jar, inspected read-only

### Historical game references

- [Official Port Royale 2 manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/12470/manuals/pr2_manual_english.pdf)
- [GameSpot Port Royale 2 review](https://www.gamespot.com/reviews/port-royale-2-review/1900-6109556/)
- [Pocket Gamer review of the Java/mobile adaptation](https://www.pocketgamer.com/port-royale-2/review/)
- [PHONEKY Java adaptation listing and screenshots](https://mobile.phoneky.com/games/?id=j4j92309)

### Current technical references

- [PixiJS v8.16 rendering overview](https://github.com/pixijs/pixijs/blob/v8.16.0/src/rendering/__docs__/rendering-overview.md)
- [PixiJS v8.16 asset system](https://github.com/pixijs/pixijs/blob/v8.16.0/src/assets/__docs__/assets-overview.md)
- [PixiJS v8.16 worker environment adapter](https://github.com/pixijs/pixijs/blob/v8.16.0/src/environment/__docs__/environment-overview.md)
- [Phaser mobile renderer notes](https://github.com/phaserjs/phaser/blob/v3.90.0/changelog/3.60/MobilePerformance.md)
- [Dexie export/import documentation](https://github.com/dexie/dexie.js/blob/master/addons/dexie-export-import/README.md)
