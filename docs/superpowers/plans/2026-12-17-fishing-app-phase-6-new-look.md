# Phase 6: New look Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle every screen in look D (Field notebook layout, Night tide colours), add a Map / Guides / Log tab bar, a Guides fish grid with cut-out pictures and nearby record counts, and the twelve motion touches.

**Architecture:** Restyle in place: new tokens and fonts in `src/styles.css`, a tab shell in `App.tsx` that keeps each tab mounted, small motion primitives in `src/ui/`, a dark recolour of the existing OpenFreeMap style, a `near.json` file built with the map data, and grid pictures cut out locally from free photos. No new runtime libraries except the two self-hosted font packages.

**Tech Stack:** Vite 8, React 19, TypeScript, Vitest + Testing Library (jsdom), vite-plugin-pwa (Workbox), MapLibre GL + PMTiles, sharp (pipeline), Python rembg (local cut-out step only).

**Spec:** Design doc "Fishing App — Design", main tab, section "Phase 6: New look" (Claude Docs CTpbJv8cd4vc1139kxk1xW, approved by Yash 17 Dec 2026), and look D on the design canvas https://claude.ai/artifact/B4YMs4a7cThg7kqiQTGTAo (artboards D-Map, D-Guide, D-Guides). Grid pictures: photo cut-outs (Yash, 17 Dec 2026).

## Global Constraints

- Colours: background `#07111c`; cards `#101c2a`; raised `#18263a`; lines `#22344a`; text `#eef3f8`; quieter text `#8fa1b5`; accent `#35c3f0` with navy text on it; open/good `#2ed3a0`; warnings `#f2b84b`.
- Headings Fraunces (semi-bold, 600); everything else DM Sans (400/500/600/700). Both self-hosted, precached, work offline.
- Corners: cards 16 px, buttons 12 px, chips fully round.
- Each screen has at most one filled cyan button.
- Taps answer within 250 ms; every animation is skipped when Reduce Motion is on (`prefers-reduced-motion: reduce`).
- No screen's wording, rule, warning or logged data changes, except the labels this plan names.
- Contrast of text on its background at least 4.5:1.
- Everything keeps working offline (fonts, grid pictures, near counts after first load).
- Grid pictures: only iNaturalist / Wikimedia Commons photos under CC0, PD, CC BY or CC BY-SA, background removed, credited with "(background removed)". No Fishbrain, WA or NSW government artwork.
- Tests: write each test first and watch it fail; `npx vitest run` green and `npm run build` green before every commit that ends a task.
- Commits end with the session's Co-Authored-By and Claude-Session lines.

## Review Focus

1. Switching tabs while a spot sheet, forecast or log-a-fish form is open: coming back shows them as left; a guide or the form stays on top of whichever tab is showing.
2. Reduce Motion on: hold-to-confirm still needs the full hold, a deleted row goes at once, numbers show their final value at once, nothing slides.
3. `near.json` missing (before the first data rebuild) or no location: Nearby says why and A–Z still lists all 32; with location off, Nearby counts around the map's centre.
4. Fish search with no match, an empty box, or a nickname that means several fish: no crash, the right fish listed, and the Fish dropdown still works.
5. A fish whose grid picture is missing: the grid shows the guide photo or the named placeholder, never a broken image.

---

### Task 1: Night tide tokens, fonts and Reduce Motion

**Files:**
- Modify: `package.json` (add `@fontsource/fraunces`, `@fontsource/dm-sans`), `src/main.tsx`, `src/styles.css`, `vite.config.ts`
- Create: `src/ui/motion.ts`
- Test: `src/styles.test.ts`, `src/ui/motion.test.ts`, `src/pwa.test.ts`

**Interfaces:**
- Produces: CSS custom properties `--bg --card --card2 --line --text --dim --accent --good --warn --serif --sans`; `useReducedMotion(): boolean` and `prefersReducedMotion(): boolean` in `src/ui/motion.ts`.

- [ ] **Step 1: Write the failing tests**
  - `styles.test.ts` › `night tide tokens`: the `:root` rule contains `--bg: #07111c`, `--card: #101c2a`, `--card2: #18263a`, `--line: #22344a`, `--text: #eef3f8`, `--dim: #8fa1b5`, `--accent: #35c3f0`, `--good: #2ed3a0`, `--warn: #f2b84b`, `--serif: Fraunces` and `--sans: "DM Sans"`.
  - `styles.test.ts` › `reduce motion stops animations`: the CSS has `@media (prefers-reduced-motion: reduce)` whose rule sets `animation-duration: 0.01ms` and `transition-duration: 0.01ms` on `*, *::before, *::after`.
  - `motion.test.ts` › `useReducedMotion follows the setting`: with `window.matchMedia` mocked to `matches: true` the hook returns true; `false` → false; a `change` event flips it.
  - `pwa.test.ts` › `fonts are precached`: `vite.config.ts` text contains `woff2` in `globPatterns`.
- [ ] **Step 2: Run them; expected FAIL** (`npx vitest run src/styles.test.ts src/ui/motion.test.ts src/pwa.test.ts`).
- [ ] **Step 3: Implement**: install the two packages; import `@fontsource/fraunces/600.css` and `@fontsource/dm-sans/{400,500,600,700}.css` in `main.tsx`; replace the `:root` tokens (keep `--grid` as an alias of `--line`, `--ok`, `--quiet`); `font-family: var(--sans)` on `:root`; headings (`h1, h2, .sec-title, .card h3, .start-sheet h3`) use `var(--serif)` weight 600; add the reduce-motion rule; add `'**/*.woff2'` to `globPatterns`.
- [ ] **Step 4: Run; expected PASS**, then the full suite.
- [ ] **Step 5: Commit** `feat: Night tide colours, notebook fonts, Reduce Motion`.

### Task 2: Motion primitives

**Files:**
- Create: `src/ui/SlidingTabs.tsx`, `src/ui/RollingNumber.tsx`, `src/ui/HoldButton.tsx`, `src/ui/Tick.tsx`
- Modify: `src/photos/Photo.tsx`, `src/styles.css`
- Test: `src/ui/SlidingTabs.test.tsx`, `src/ui/RollingNumber.test.tsx`, `src/ui/HoldButton.test.tsx`, `src/photos/Photo.test.tsx`

**Interfaces:**
- Consumes: `useReducedMotion()` (Task 1).
- Produces:
  - `SlidingTabs<T extends string>({ label, options, value, onChange, role? }: { label: string; options: readonly { value: T; label: string }[]; value: T; onChange(v: T): void; role?: 'tablist' | 'radiogroup' })` renders buttons (`role="tab"`/`aria-selected` or `role="radio"`/`aria-checked`) and one `.slide-indicator` whose `style.left/width` copy the selected button's `offsetLeft/offsetWidth` (useLayoutEffect + resize listener).
  - `RollingNumber({ value, label? }: { value: string; label?: string })`: `aria-label` = label ?? value; each digit a column that translates to its digit; non-digits plain; reduced motion → no transition.
  - `HoldButton({ ms = 1000, onConfirm, children, className? })`: pointer or Enter/Space press starts a fill; release before `ms` cancels (fill drains); reaching `ms` calls `onConfirm` once. `aria-describedby` hint "Hold to confirm".
  - `Tick({ label = 'Saved' })`: inline SVG `role="img"` with `aria-label`, circle then check drawn with stroke-dashoffset.
  - `Photo` gains a shimmer: the `<img>` starts with class `shimmer` and drops it on `load`.

- [ ] **Step 1: Write the failing tests**
  - `SlidingTabs` › `selects and reports a tab`: three options, `getByRole('tab', {name:'B'})` click → `onChange('B')`; the selected one has `aria-selected="true"`; `container.querySelector('.slide-indicator')` exists.
  - `SlidingTabs` › `radiogroup mode`: `role="radiogroup"` with `role="radio"` children and `aria-checked`.
  - `RollingNumber` › `shows the value to screen readers`: `getByLabelText('394')`; with `label="394 records"` → `getByLabelText('394 records')`.
  - `HoldButton` › `confirms after a full hold` (fake timers): `pointerDown`, advance 1000 → `onConfirm` called once.
  - `HoldButton` › `letting go early does nothing`: `pointerDown`, advance 500, `pointerUp`, advance 1000 → not called.
  - `HoldButton` › `keyboard hold works`: `keyDown` Enter, advance 1000 → called; `keyUp` before → not.
  - `HoldButton` › `still needs the full hold with Reduce Motion on`: matchMedia true; advance 500 → not called; 1000 → called.
  - `Photo` › `shimmers until the image loads`: img has class `shimmer`; `fireEvent.load(img)` → class gone.
- [ ] **Step 2: Run; expected FAIL** (modules missing).
- [ ] **Step 3: Implement** the four components and the Photo change; CSS: `.slide-indicator` (absolute, `transition: left .22s, width .22s`), `.rolling` digit columns (`transition: transform .25s`), `.hold-fill` (`transform: scaleX(var(--p))`), `.tick circle/path` stroke-dash keyframes (≤ 400 ms total), `.shimmer` (`background: linear-gradient(90deg, #101c2a, #18263a, #101c2a)`, keyframes 1.2 s).
- [ ] **Step 4: Run; expected PASS**; full suite.
- [ ] **Step 5: Commit** `feat: sliding tabs, rolling numbers, hold to confirm, drawn tick, photo shimmer`.

### Task 3: Tab shell

**Files:**
- Create: `src/shell/TabBar.tsx`
- Modify: `src/App.tsx`, `src/log/LogScreen.tsx`, `src/species/CardScreen.tsx`, `src/spot/SpotSheet.tsx`, `src/styles.css`
- Test: `src/App.test.tsx`, `src/shell/TabBar.test.tsx`, `src/species/CardScreen.test.tsx`, `src/log/LogScreen.test.tsx`

**Interfaces:**
- Produces: `type Tab = 'map' | 'guides' | 'log'`; `TabBar({ tab, onTab }: { tab: Tab; onTab(t: Tab): void })` — a `<nav aria-label="Main">` with three buttons named Map, Guides, Log (icons: folded map, fish, notebook), the current one `aria-current="page"`.
- App keeps all three tab panels mounted; hidden panels get the `hidden` attribute (scroll kept). Guides panel renders `GuidesScreen` (Task 8; until then the current `StartScreen` without `onClose` Close button). Log panel renders `LogScreen` as a page (no Close button, no `role="dialog"`; `<section aria-label="My log">`).
- `SpotSheet`'s `onOpenGuides` now switches to the Guides tab.
- `CardScreen` header button becomes Back: `<button aria-label="Back">` with a chevron.

- [ ] **Step 1: Write the failing tests**
  - `TabBar` › `three labelled tabs`: buttons Map, Guides, Log; current has `aria-current="page"`; click Guides → `onTab('guides')`.
  - `App` › `the tab bar replaces the stacked buttons`: no buttons named Recent-text-button "Getting started" or "Log" outside the nav; `within(getByRole('navigation',{name:'Main'}))` has Map, Guides, Log.
  - `App` › `Guides tab shows the guides`; `Log tab shows My log` (`getByRole('region', {name:'My log'})`) and Log a fish still works there (reuse the two existing Log a fish tests, starting from the Log tab).
  - `App` › `a tab keeps its place`: open Log, choose My fish, go to Map, back to Log → My fish still selected.
  - `CardScreen` › `Back closes the guide`: click `Back` → `onClose` called. Update existing card tests that click Close.
  - `LogScreen` tests: replace dialog/Close lookups with the region.
- [ ] **Step 2: Run; expected FAIL.**
- [ ] **Step 3: Implement**; CSS `.tab-bar` fixed at the bottom, height `calc(64px + env(safe-area-inset-bottom))`, background `--bg`, top line `--line`, active colour `--accent`, labels 12 px; `.tab-page` fills above the tab bar with its own scroll; sheets keep z-index above the tab bar.
- [ ] **Step 4: Run; expected PASS**; full suite.
- [ ] **Step 5: Commit** `feat: Map, Guides and Log tab bar`.

### Task 4: Map screen controls

**Files:**
- Create: `src/map/MapControls.tsx` (Layers menu, Recent, My location)
- Modify: `src/map/MapView.tsx`, `src/map/BasemapSwitcher.tsx` (removed; its tests move), `src/App.tsx`, `src/styles.css`
- Test: `src/map/MapControls.test.tsx`, `src/App.test.tsx`

**Interfaces:**
- Consumes: `Tab` shell (Task 3).
- Produces: `MapControls({ basemap, showDepth, satelliteAvailable, onBasemap, onDepth, onRecent, onLocate })`. Layers is a button `aria-label="Map layers"`, `aria-expanded`; its menu (`role="menu"`) holds `menuitemradio` Map and Satellite and `menuitemcheckbox` Depth; it grows from the button (`transform-origin: top right`, scale 0.9→1 and fade, 180 ms) and closes on choice, Escape or outside tap. Recent: `aria-label="Recent spots"`. My location: `aria-label="Show my location"`, calls `onLocate`.
- `MapView` props gain `onLocateReady?(trigger: () => void)` (calls the GeolocateControl's `trigger`); the native control's button is hidden by CSS.
- Map title block (`.map-title`): "Spots" (serif 28 px) and "Pan to a spot and check it" (13 px, `--dim`), `aria-hidden` (the hidden h1 stays).
- Check here becomes a card: title "Under the crosshair", line "Zone, fish, tides and weather", cyan button "Check here", above the tab bar.
- MapLibre's compact attribution ("i") sits bottom-right just above the Check here card.

- [ ] **Step 1: Write the failing tests**
  - `opens the layers menu`: click Map layers → `getByRole('menu')` with Map, Satellite, Depth; `aria-expanded="true"`.
  - `choosing Satellite switches and closes`: → `onBasemap('satellite')`, menu gone.
  - `Depth toggles`: → `onDepth(true)`.
  - `Satellite is off without a key`: `satelliteAvailable=false` → that item `aria-disabled="true"`.
  - `Escape closes the menu`.
  - `Recent and My location call back`.
  - `App` › `Check here card`: text "Under the crosshair" and a button Check here (MapView mocked as today in App tests if needed).
- [ ] **Step 2: Run; expected FAIL.**
- [ ] **Step 3: Implement**; delete `BasemapSwitcher.tsx` and move its still-relevant assertions into the new tests.
- [ ] **Step 4: Run; PASS**; full suite.
- [ ] **Step 5: Commit** `feat: map layers menu, recent and location buttons, Check here card`.

### Task 5: Dark map and diamond pins

**Files:**
- Modify: `src/map/layers.ts`, `src/map/MapView.tsx`
- Test: `src/map/layers.test.ts`

**Interfaces:**
- Produces:
  - `nightTidePaint(layer: { id: string; type: string; 'source-layer'?: string }): [prop: string, value: string][]` — background → `background-color #0d1823`; fill with id or source-layer containing `water` → `#0a2236`; other fills (landuse, landcover, park, building) → `#111d29` (buildings `#15222f`); lines with `water` → `#0a2236`; road/highway/bridge/tunnel lines → `#1f2f42` (motorway/trunk/primary `#2a3b50`); boundary lines → `#2a3b50`; symbol → `text-color #8fa1b5`, `text-halo-color #07111c`; anything else → `[]`.
  - `diamondIcon(size: number): { width: number; height: number; data: Uint8ClampedArray }` — a cyan `#35c3f0` square rotated 45°, 2 px navy `#07111c` edge, transparent outside.
  - `spotLayer()` becomes a `symbol` layer using `icon-image: 'spot-diamond'`, `icon-allow-overlap: true`, size by zoom (0.6 at z10 → 1 at z14).
  - MapView, on `load`, before adding the app's own layers: applies `nightTidePaint` to every style layer with `setPaintProperty` (skipping properties a layer doesn't have), and `addImage('spot-diamond', diamondIcon(28))`.

- [ ] **Step 1: Write the failing tests**: `nightTidePaint` cases for `{id:'background',type:'background'}`, `{id:'water',type:'fill','source-layer':'water'}`, `{id:'landcover_wood',type:'fill'}`, `{id:'road_motorway',type:'line'}`, `{id:'road_minor',type:'line'}`, `{id:'label_city',type:'symbol'}`, `{id:'hillshade',type:'hillshade'}` → `[]`; `diamondIcon(28)`: width/height 28, centre pixel is `35,195,240,255`, corner pixel alpha 0; `spotLayer().type === 'symbol'` and its layout `icon-image` is `spot-diamond`.
- [ ] **Step 2: Run; FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run; PASS**; full suite; `npm run build`.
- [ ] **Step 5: Commit** `feat: dark navy map and cyan diamond spots`.

### Task 6: Records near you (`near.json`)

**Files:**
- Create: `pipeline/build-near.ts`, `src/species/nearby.ts`
- Modify: `pipeline/run.sh`, `.github/workflows/data.yml`, `.github/workflows/deploy.yml`, `vite.config.ts`
- Test: `pipeline/build-near.test.ts`, `src/species/nearby.test.ts`

**Interfaces:**
- Produces:
  - `buildNear(grids: Record<string, Grid>): NearFile` with `NearFile = { v: 1; step: 0.05; species: string[]; cells: Record<string, number[]> }`; cell key `${Math.floor(lat/0.05)},${Math.floor(lon/0.05)}`; value a flat list `[speciesIndex, total, …]` (totals of the 12 monthly counts; zero totals left out).
  - `nearbyCounts(file: NearFile, lat: number, lon: number, radiusKm = 10): Map<string, number>` — sums every cell whose centre is within `radiusKm`.
  - `loadNear(fetchImpl = fetch): Promise<NearFile | null>` — `${DATA_URL}near.json`; null on any failure.
  - `useNear()` hook: `{ file: NearFile | null; status: 'loading' | 'ready' | 'missing' }`.
- run.sh writes `near.json` after `fish.json`; data.yml uploads it with the other assets; deploy.yml downloads `-p near.json`; Workbox `runtimeCaching` entry for `/data/near.json` with `StaleWhileRevalidate`, cache `near`.

- [ ] **Step 1: Write the failing tests**
  - `buildNear` › `sums months into 0.05° cells`: grids `{ ybream: Map([['-34.07,151.13', [1,0,…,2]], ['-34.06,151.14', [3,0,…]]]) }` → one cell `'-682,3022'` with `[0, 6]`.
  - `buildNear` › `leaves out species with no records in a cell`.
  - `nearbyCounts` › `counts cells within 10 km, not beyond`: a cell 5 km away counts, one 15 km away doesn't.
  - `nearbyCounts` › `adds the same fish across cells`.
  - `loadNear` › `null when the file is missing` (fetch 404) and `null on bad JSON`.
- [ ] **Step 2: Run; FAIL.**
- [ ] **Step 3: Implement**; add a sanity line to run.sh that `near.json` has a cell with `ybream` within 10 km of Lilli Pilli (−34.0735, 151.153) or refuses to publish.
- [ ] **Step 4: Run; PASS**; full suite.
- [ ] **Step 5: Commit** `feat: near.json — Atlas records within 10 km, built with the map data`.

### Task 7: Grid pictures

**Files:**
- Create: `pipeline/cutout.py`, `pipeline/grid.ts`, `pipeline/grid-picks.json`, `src/photos/grid-credits.json`, `public/photos/grid/<key>.webp` (32)
- Modify: `pipeline/photos.ts` (grid search terms only where the guide photo won't cut out), `src/photos/photos.ts`, `src/photos/CreditsScreen.tsx`, `vite.config.ts`
- Test: `pipeline/grid.test.ts`, `src/photos/photos.test.ts`, `src/photos/CreditsScreen.test.tsx`

**Interfaces:**
- Produces:
  - `gridPhotoFor(key: string): Photo | undefined` → `${BASE_URL}photos/grid/${key}.webp` with its credit.
  - `gridCredit(c: { credit: string; licence: string; sourceUrl: string }): typeof c` → credit + ` (background removed)`.
  - `pipeline/grid.ts write <candidates-dir> [keys…]`: for each pick in `grid-picks.json` (`{ key: "guide" }` = cut from `public/photos/<key>.webp`; `{ key: { n, turn?, credit? } }` = cut from `<candidates-dir>/<key>-<n>.jpg`), runs `python3 -I pipeline/cutout.py <in> <out.png>` (rembg `isnet-general-use`, keep the largest connected part, trim), then sharp → max 360×200, WebP quality 80 with alpha, into `public/photos/grid/`; merges `src/photos/grid-credits.json`.
  - Credits screen lists grid pictures after the photos, each as "<fish> (grid picture)".
  - `globPatterns` gains `photos/grid/*.webp`.
- Picking: make cut-outs of every guide photo first, check them on a navy contact sheet by eye; for each fish whose cut-out shows a second fish, a hand, a ruler, a rod, line or a washed-out colour, search candidates (probe workflow, `pipeline/photos.ts <keys>`) and pick a single side-on fish; record each pick and why in the ledger.

- [ ] **Step 1: Write the failing tests**
  - `gridCredit` › `marks the background as removed`.
  - `photos.test` › `every fish has a grid picture with a credit`: for every `SPECIES` key, `gridPhotoFor(key)` is defined and its file exists in `public/photos/grid`.
  - `CreditsScreen` › `lists grid pictures`: an item named "Yellowfin bream (grid picture)".
- [ ] **Step 2: Run; FAIL.**
- [ ] **Step 3: Implement** the scripts, run the cut-outs, pick, write all 32.
- [ ] **Step 4: Run; PASS**; full suite; `npm run build` (precache size reported, under 3 MB of pictures).
- [ ] **Step 5: Commit** `feat: cut-out pictures for the fish grid`.

### Task 8: Guides tab

**Files:**
- Create: `src/guides/GuidesScreen.tsx`
- Modify: `src/start/StartScreen.tsx` (becomes the Getting started page: Back button, no fish grid), `src/App.tsx`, `src/styles.css`
- Test: `src/guides/GuidesScreen.test.tsx`, `src/start/StartScreen.test.tsx`

**Interfaces:**
- Consumes: `SlidingTabs` (Task 2), `useNear`/`nearbyCounts` (Task 6), `gridPhotoFor` (Task 7), `RollingNumber` (Task 2).
- Produces: `GuidesScreen({ onOpenCard, where, near }: { onOpenCard(key: string): void; where: { lat: number; lon: number; from: 'you' | 'map' } | null; near: { file: NearFile | null; status: 'loading' | 'ready' | 'missing' } })`.
  - Heading "Guides" (serif). A Getting started card (button "Getting started", line "Starter kit, licence, basics and knots") opens StartScreen as a page with Back.
  - `SlidingTabs` "Fish list": Nearby, A–Z.
  - Line under it: Nearby with you → "Atlas of Living Australia records within 10 km of you since 2000"; with the map → "…within 10 km of the map’s centre since 2000".
  - Grid: three columns; each a button named the fish, with the grid picture (or `Photo` fallback), name, and count (`toLocaleString('en-AU')`).
  - Nearby: fish with count > 0, most first, ties by name. A–Z: all 32 by name with the count (0 shown).
  - Empty or missing: status `missing` → "Records near you aren’t available yet. A–Z lists every fish." Nearby with no fish → "No records within 10 km. Try A–Z or move the map." Location unknown and no map position → treat as `missing` text.
- App passes `where`: your location if known, else the map centre at the moment the Guides tab opens.
- StartScreen: header "Getting started" with Back; content unchanged minus the fish guides section; Photo credits link stays.

- [ ] **Step 1: Write the failing tests** (near file fixture with ybream 394, ljacket 1803 near Lilli Pilli):
  - `Nearby lists fish near you, most first`: buttons in order Leatherjackets, Yellowfin bream; counts "1,803", "394".
  - `A–Z lists all 32 with 0 shown`: 32 fish buttons; Murray cod shows 0.
  - `tapping a fish opens its guide`: `onOpenCard('ybream')`.
  - `missing data says so and A–Z still works`.
  - `the line says map centre when location is off`.
  - `a fish without a grid picture falls back to its photo`: with `gridPhotoFor` returning undefined for one key, that tile shows the guide `Photo` (img or named placeholder), no broken image.
  - `Getting started opens the page and Back returns`.
  - `StartScreen` › `has no fish grid` and `Back calls onClose`.
- [ ] **Step 2: Run; FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run; PASS**; full suite.
- [ ] **Step 5: Commit** `feat: Guides tab with the fish grid`.

### Task 9: Fish guide in look D

**Files:**
- Modify: `src/species/CardScreen.tsx`, `src/species/catalogue.ts`, `src/styles.css`
- Create: `src/species/guideFacts.ts`
- Test: `src/species/CardScreen.test.tsx`, `src/species/guideFacts.test.ts`

**Interfaces:**
- Produces:
  - `scientificName(key: string): string | undefined` (catalogue): the quoted name in `alaQuery` (`taxon_name`, `genus` or `family`).
  - `bestTimeWord(card: Card): string`: `bite.time` `[]` → "Any time"; `['dawn-dusk']` → "Dawn, dusk"; `['night']` → "Night"; both → "Low light".
  - `limitTiles(l: Limit): { length: string; lengthUnit: string; bag: string; bagNote: string }`: length "55–75"/"30"/"None" with unit " cm" or ""; bag "2"/"No limit" with note " · 4 held" when possession, " in total" when shared.
  - `guideStatus(key, now): { text: 'Open now' | 'SEASON RULES' | 'IN SEASON'; tone: 'good' | 'warn' } | null`: season fish → Open now (good) or SEASON RULES (warn); others → IN SEASON (good) in best months, else null.
- Layout (top to bottom): hero photo with credit; eyebrow FRESHWATER/SALTWATER; serif name (h2, 34 px); italic scientific name + status chip; three tiles (LEGAL LENGTH, BAG, BEST TIME); season card (`limitText` line, season line, closed-now line, notes, stale warning, "Last checked …", official link); pest box; PB; "Best months" bar (12 equal cells, current month outlined) and `bestTides`; "How to spot it" (`looksLike`); dashed amber "Don’t mix it up" box (`lookalikes`); "Where to find it"; caution; baits as photo cards; rig; lure; sources.

- [ ] **Step 1: Write the failing tests**: unit tests for the four helpers with the cases above (cod `limitTiles` → `55–75`, ` · 4 held`; carp → `None`, `No limit`; dflat shared → bag note contains `in total`); CardScreen › `cod in look D`: text "Maccullochella peelii", tile "LEGAL LENGTH" with "55–75", "BEST TIME" "Low light", "Open now" on 2026-12-17, "SEASON RULES" on 2026-10-01; a note named "Don’t mix it up" containing "Trout cod"; existing guide tests still pass.
- [ ] **Step 2: Run; FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run; PASS**; full suite.
- [ ] **Step 5: Commit** `feat: fish guides in the notebook layout`.

### Task 10: Spot sheet and forecast

**Files:**
- Modify: `src/spot/SpotSheet.tsx`, `src/log/TripBar.tsx`, `src/forecast/ForecastSheet.tsx`, `src/styles.css`
- Test: `src/spot/SpotSheet.test.tsx`, `src/log/TripBar.test.tsx`, `src/forecast/*.test.tsx`

**Interfaces:**
- Consumes: `SlidingTabs` (Task 2).
- One cyan button: Forecast has `className="primary"` only when no trip is open here; while a trip is open, Log a fish is the primary and Forecast is plain.
- Loading conditions: replace "Loading conditions…" text with shimmer blocks (`.shimmer-block`, three, with a visually hidden "Loading conditions" status).
- Forecast tabs use `SlidingTabs` (`role="tablist"`, Weather / Good times).
- Spot name in the serif; cards per the tokens.

- [ ] **Step 1: Write the failing tests**: `one cyan button while a trip is on`; `loading shows a shimmer with a status for screen readers` (`getByRole('status')` text "Loading conditions"); forecast `tabs slide` (`.slide-indicator` present, tabs still switch).
- [ ] **Step 2: Run; FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run; PASS**; full suite.
- [ ] **Step 5: Commit** `feat: spot sheet and forecast in the new look`.

### Task 11: Log screen

**Files:**
- Create: `src/ui/SwipeRow.tsx`
- Modify: `src/log/LogScreen.tsx`, `src/styles.css`
- Test: `src/ui/SwipeRow.test.tsx`, `src/log/LogScreen.test.tsx`

**Interfaces:**
- Consumes: `SlidingTabs`, `RollingNumber`, `HoldButton`, `useReducedMotion`.
- Produces: `SwipeRow({ label, actions, children }: { label: string; actions: { label: string; onClick(): void; danger?: boolean }[]; children: ReactNode })`: drag left past 60 px opens the actions; a "More" button (`aria-label="More for <label>"`, `aria-expanded`) opens them too; one open row at a time per list is not required.
- Log views use `SlidingTabs` (`role="radiogroup"`, label "Log view").
- Today: each bag row is a tile with `RollingNumber` for kept and the bag ("1 of 5"); links stay.
- My fish: the PB length is a `RollingNumber`.
- Catch rows in Trips are `SwipeRow`s with Edit and Delete; Delete adds class `leaving` (height → 0 over 220 ms), then deletes; with Reduce Motion it deletes at once.
- Delete trip uses `HoldButton` ("Hold to delete trip"); the Yes/Keep step goes.

- [ ] **Step 1: Write the failing tests**: SwipeRow › `More shows the actions`, `Delete calls back`; LogScreen › `a deleted catch folds away then goes` (fake timers: row has class `leaving`, after 220 ms gone and `log.deleteCatch` called); `with Reduce Motion it goes at once`; `Delete trip needs a hold` (pointerDown + 1000 ms → trip gone; 500 ms → still there); `Today counts roll` (`getByLabelText('1')` inside the tile). Update the old Yes/Keep and inline Edit/Delete tests.
- [ ] **Step 2: Run; FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run; PASS**; full suite.
- [ ] **Step 5: Commit** `feat: log with swipe rows, hold to delete and rolling counts`.

### Task 12: Log a fish

**Files:**
- Create: `src/log/fishSearch.ts`
- Modify: `src/log/LogFishSheet.tsx`, `src/styles.css`
- Test: `src/log/fishSearch.test.ts`, `src/log/LogFishSheet.test.tsx`

**Interfaces:**
- Consumes: `RollingNumber`, `Tick`, `weightText` (`src/log/weights.ts`).
- Produces:
  - `NICKNAMES: Record<string, string[]>` — at least: flatty/flatties → dflat, bsflat, tflat; kingie/kingy → king; blackfish → luderick, drummer; jewie/jewfish/jew → mulloway; yakka → yscad; yellowbelly/callop → gperch; bream → ybream; trev/trevally → strev; squid → squid; crab → bscrab; salmon → salmon; trout → rtrout, btrout; cod → cod; perch → gperch, redfin; dolphinfish → mahi; bonnie → bonito.
  - `searchFish(q: string): string[]` (keys, best first): empty → `[]`; nickname hits; name or word prefix hits; then one-edit typos for words of 4+ letters.
  - `lengthWarning(raw: string): string | null`: `''` → null; `0` → "Check the length: 0 cm."; `> 250` → "Check the length: over 250 cm is longer than any fish here."
- Form: a search box "Find a fish" above the Fish dropdown, with up to 6 result buttons that set the fish; the dropdown stays. Live weight under Length (`weightText`, via `RollingNumber`) as you type. Length warning under the box (`role="status"`). Kept/Released as a two-option switch (radios kept; a knob that stretches while sliding). Save in a bar pinned to the bottom of the sheet (`.save-bar`, `position: sticky; bottom: 0`). After saving, a `Tick` above the messages.

- [ ] **Step 1: Write the failing tests**: `searchFish('flatty')` contains dflat, bsflat, tflat; `'kingie'` → king first; `'blackfish'` → luderick and drummer; `'braem'` → ybream; `'zzz'` → `[]`; `''` → `[]`; `lengthWarning` cases; form › `search sets the fish` (type "flatty", click Dusky flathead → dropdown value dflat); `weight updates as you type` (bream 30 → text matches `≈`); `0 cm is flagged`; `Save is in the pinned bar`; `a tick shows when it saves` (`getByRole('img', {name:'Saved'})`).
- [ ] **Step 2: Run; FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run; PASS**; full suite.
- [ ] **Step 5: Commit** `feat: log a fish with search, live weight, length check and a tick`.

### Task 13: Remaining screens and the CSS pass

**Files:**
- Modify: `src/start/StartScreen.tsx`, `src/offline/RecentList.tsx`, `src/photos/CreditsScreen.tsx`, `src/styles.css`
- Test: `src/styles.test.ts`

- [ ] **Step 1: Write the failing tests**: `styles.test` › `cards use the 16 px corner` (`.log-card`, `.limits`, `.fish-card`, `.bait-card` have `border-radius: 16px`); `buttons use 12 px` (`.btns > *`); `the one cyan button` (`.btns .primary` background `var(--accent)`, colour `var(--bg)`); `Don’t mix it up is dashed amber` (`.mixup` border `1.5px dashed var(--warn)`).
- [ ] **Step 2: Run; FAIL.**
- [ ] **Step 3: Implement**: Getting started sections as notebook pages (serif section heads, hairline rows); Recent and Credits lists restyled; sweep `styles.css` for leftover old colours (`#fff` buttons, `#f4a259`, `#3a86ff` stay only for zone banners).
- [ ] **Step 4: Run; PASS**; full suite; `npm run build`.
- [ ] **Step 5: Commit** `style: notebook pages, lists and the last colours`.

### Task 14: Ship

- [ ] Write `docs/acceptance/phase-6.md` (the design's checks as a table "To check", decisions, test count) and `docs/content/phase-6-grid-pictures.md` (each fish, source, licence, why picked).
- [ ] Full suite, `npm run build`, self-review against this plan and the design (review package), ledger rulings and minors.
- [ ] Merge `phase-6` into `main`, push, confirm the Pages deploy.
- [ ] Dispatch "Build map data" (it now makes `near.json`); confirm it published and the redeploy ran; check `near.json` has bream and leatherjackets near Lilli Pilli.
- [ ] Delete the plan's workspace; report to Yash with the phone checks.
