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
