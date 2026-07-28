# Archipelago Ledger

A browser-first Caribbean trading ledger: buy low, sail high, fulfill contracts, and grow your fleet. Built with React, TypeScript, and a deterministic simulation worker.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start the web app dev server |
| `pnpm test` | Run unit tests with Vitest |
| `pnpm typecheck` | Type-check the workspace |
| `pnpm lint` | Run ESLint |
| `pnpm format:check` | Check Prettier formatting |
| `pnpm build` | Build all packages and the app |

## Workspace layout

- `apps/web` — React + Vite frontend
- `packages/simulation` — deterministic world simulation, trade quotes, voyages
- `packages/content` — goods, ports, ships, and world constants

## Art direction

The interface is styled as a sun-bleached Caribbean sea chart with carved wood and brass fittings.

- **Palette** — deep sea blues (`#0b2547`), sun-bleached parchment (`#f0d9a8`), dark carved wood (`#2a1808`–`#5a3a22`), and brass/gold accents (`#e8c566`).
- **Style** — pixel-art, slightly ornamental UI panels with notched corners (`clip-path`) and subtle inset shadows. Rounded pill chips for cargo and medallions for currency.
- **Typography** — system sans-serif, with tabular numbers for quantities and prices.

## Asset guide

Place all image assets in `apps/web/public/art/`. The app references them at `/art/<filename>`.

| What | Dimensions | Suggested filename | Notes |
|------|------------|--------------------|-------|
| Boot splash / loading cover | 16:9, landscape | `splash-screen.jpg` | Shown on first load while the game initializes |
| Port hero image | 16:6, landscape | `town.jpg` | Shown at the top of the Port screen |
| Regional map background | 8:5, looping or large tiling | `caribbean.gif` | Pixel-art is preferred; used behind the interactive map canvas |
| Good icons (optional) | 32×32 or 64×64, transparent PNG | `icons/grain.png`, `icons/preserved-food.png`, `icons/timber.png`, `icons/cotton.png`, `icons/hemp.png`, `icons/spirits.png` | Currently shown as emoji; drop these files and swap the `<span>` chips to `<img>` if you want custom art |
| Port marker icons (optional) | 32×32, transparent PNG | `icons/port.png`, `icons/port-current.png` | Could replace the drawn PIXI circles on the map |
| Ship portrait / fleet icon (optional) | 1:1, transparent PNG | `icons/ship.png` | Could be used in the Fleet screen |
| App icons / PWA masks | 192×192 + 512×512 PNG | `icon-192.png`, `icon-512.png`, `maskable-icon.png` | Required if you want installable PWA icons |

### Naming rules

- Use lowercase kebab-case: `town.jpg`, `splash-screen.jpg`, `preserved-food.png`.
- GIFs for pixel-art looping backgrounds; JPGs for photographic/painted art; PNGs for icons and anything needing transparency.
- Match the exact filenames in the table above, or update the CSS and source paths to match your names.

## Creating a good icon set

1. Draw each good at 32×32 with a 1–2px dark outline so it pops on both parchment and wood backgrounds.
2. Keep a consistent 2–3px safe margin and a simple silhouette.
3. Export as transparent PNG and place at `apps/web/public/icons/<good-id>.png`.
4. In `apps/web/src/app/StatusBar.tsx`, replace the emoji `<span>` with an `<img src={`/icons/${good.id}.png`} alt="" />`.
