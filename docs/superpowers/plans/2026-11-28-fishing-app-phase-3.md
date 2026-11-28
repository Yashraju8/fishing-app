# Fishing App — Phase 3 (Pictures and graphs) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Fishbrain-style dark app: licensed photos for fish and baits, a spot page with photo carousels and mini charts, and a Forecast sheet with detailed, lined-up Weather and Good times graphs.

**Architecture:** Conditions grow to 48 hourly rows (temperature, feels like, pressure, weather code, cloud, hourly tide height) plus sun and moon events worked out on the phone. A small chart kit (`src/charts/`) draws SVG charts on one shared hour timeline with gridlines, night shading and a now band; every chart in the Forecast sheet scrolls sideways together. Good times are a pure scoring function of conditions and each card's new structured preferences. Photos are found and licence-checked by a one-off GitHub workflow, picked by eye, resized to WebP and bundled (precached).

**Tech Stack:** As in Phases 1–2 (React 19, TypeScript, Vitest, vite-plugin-pwa, SunCalc). `sharp` as a dev dependency for resizing photos (local only, never in the app bundle).

**Spec:** Fishing App — Design, section "Phase 3 design: pictures and graphs", https://claude.ai/artifact/CTpbJv8cd4vc1139kxk1xW (approved by Yash 28 Nov 2026). Approved mockups: `docs/content/phase-3-mockups/` (weather.png, good.png, spot.png).

## Global Constraints

- $0 running cost; data only from Open-Meteo and Wikimedia Commons; no new keys.
- Units metric: °C, km/h, m, hPa, mm.
- Photos only with licence CC0, CC BY (any version), CC BY-SA (any version) or public domain; never NC or ND. Credit (author, licence, source link) is shown wherever the full photo is shown, and in a credits list.
- Everything except live forecasts works offline (photos precached; saved forecasts drawn from the Recent cache).
- Copy, exactly:
  - Good times explanation: `Each fish's chart adds up what its guide says it likes (its best tides and times) with dawn, dusk and the moon's feeding periods. It's a guide, not a catch prediction.`
  - Thresholds: Good is ≥ 65%, OK is 40–64%, Quiet is below 40%.
  - Tide chart caption: `m above average sea level · modelled`
  - Readout: `{h am/pm} · {t} °C · rain {mm} mm · wind {kmh} km/h {compass}, gusts {g} · tide {m} m {rising|falling}` (parts with no data are left out).
- Phase 1 and 2 copy rules still hold: never "safe" or "OK to fish"; tides labelled modelled; eating and zone banners unchanged in wording.
- Dark theme tokens (CSS custom properties): `--bg #07111c`, `--card #101c2a`, `--card2 #18263a`, `--grid #2a3b50`, `--text #eef3f8`, `--dim #8fa1b5`, `--accent #35c3f0`, `--good #2ed3a0`, `--ok #a6e8cf`, `--quiet #2a3b50`.
- No Fishbrain names, artwork or trademarks.

## Review Focus

1. **A spot with no sea data** (`seaPoint: null`). Expected: tide and swell charts are replaced by `No sea data nearby`, not empty axes. Test: Task 4 `no sea data shows a note instead of tide and swell`.
2. **A Phase 2 forecast saved in Recent** (old `fishing.recent.v1` shape) opened offline. Expected: treated as no saved data, no crash. Test: Task 1 `old saved forecasts are ignored`.
3. **A fish with no licensed photo.** Expected: a dark placeholder with the fish's name, no broken image. Test: Task 2 `missing photo falls back to a placeholder`.
4. **A spot with no card fish recorded.** Expected: Good times shows one general chart (dawn, dusk, moon, tide changes) titled `Any fish`. Test: Task 6 `no card fish recorded shows the general chart`.
5. **Fewer than 48 hours of rows** (model gap or near midnight). Expected: charts draw what there is; no NaN paths. Test: Task 3 `short timelines draw without NaN`.

## Shared interfaces

```ts
// src/conditions/types.ts — Phase 3 shape (Recent cache key becomes fishing.recent.v2)
export interface HourRow { /* Phase 1 fields */ time; windKmh; gustKmh; windDirDeg; waveM; swellM; swellPeriodS; swellDirDeg; seaTempC; rainMm;
  tempC: number; feelsC: number; pressureHpa: number; weatherCode: number; cloudPct: number; tideM: number | null }
export interface SkyEvent { time: number; kind: 'sunrise' | 'sunset' | 'moonrise' | 'moonset' }
export interface Conditions { /* Phase 1 fields */ ...; hours: HourRow[] /* 48 rows from the start of the current hour */;
  sky: SkyEvent[]; solunar: { majors: Period[]; minors: Period[] } /* now covers both days */ }

// src/charts/timeline.ts
export interface Timeline { start: number; hours: number[]; colW: number; offset: number; now: number }
export function makeTimeline(c: Conditions, colW?: number): Timeline;
export const xOf: (tl: Timeline, unix: number) => number;       // px from the left edge
export function nightBands(tl: Timeline, sky: SkyEvent[]): [number, number][]; // px ranges
export function midnights(tl: Timeline): number[];               // px
export function niceTicks(lo: number, hi: number, count: number): number[];

// src/species/goodTimes.ts
export type TidePref = 'moving' | 'rising' | 'falling' | 'runout-end' | 'change' | 'high';
export type TimePref = 'dawn-dusk' | 'night' | 'day';
export interface BitePrefs { tide: TidePref[]; time: TimePref[] }
export function goodTimes(c: Conditions, prefs: BitePrefs | null): number[];   // one 0–100 per hour row
export function bestWindows(c: Conditions, scores: number[]): { start: number; end: number; why: string }[];

// src/photos/photos.ts
export interface Photo { src: string; credit: string; licence: string; sourceUrl: string }
export function photoFor(key: string): Photo | undefined;   // fish keys (SPECIES) and bait keys (BAITS)
```

---

### Task 1: 48-hour conditions with sky events

**Files:**
- Modify: `src/conditions/types.ts`, `src/conditions/openMeteo.ts`, `src/conditions/solunar.ts`, `src/conditions/testing.ts`, `src/offline/recent.ts`, `src/spot/testing.ts`
- Test: `src/conditions/openMeteo.test.ts`, `src/conditions/solunar.test.ts`, `src/offline/recent.test.ts`

**Interfaces:** Produces the Phase 3 `HourRow`, `SkyEvent`, `Conditions` above, and `skyEvents(fromUnix: number, toUnix: number, lat: number, lon: number): SkyEvent[]` in `solunar.ts`.

- [ ] **Step 1: Write the failing tests**
  - `hours start at the current hour and run 48 rows`: with `NOW` at 08:20, `c.hours[0].time` is 08:00 and `c.hours.length` is 48.
  - `hours carry temperature, feels like, pressure, weather code and cloud`: `c.hours[0]` matches `{ tempC: 21, feelsC: 20, pressureHpa: 1012.3, weatherCode: 61, cloudPct: 80 }` from the mock.
  - `hourly tide height is shifted by the tide correction`: at Lilli Pilli (+30 min box) `c.hours[i].tideM` equals the marine sea level 30 min earlier, interpolated linearly; outside any box it equals the hourly value; `null` without a sea point.
  - `sky events cover both days in order`: for Sydney on 27 Nov 2026, `skyEvents` over 48 h returns 2 sunrises and 2 sunsets within ±3 min of 05:41 / 19:52 local, sorted by time.
  - `solunar covers both days`: `c.solunar.majors.length` is 4.
  - `old saved forecasts are ignored`: with only `fishing.recent.v1` in storage, `loadRecent()` returns `[]`; `saveRecent` writes `fishing.recent.v2`.
- [ ] **Step 2:** Run `npx vitest run src/conditions src/offline`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement. Weather URL adds `apparent_temperature,pressure_msl,weather_code,cloud_cover`. Keep rows from `floor(now/3600)*3600` for 48 h. `tideM`: interpolate `sea_level_height_msl` at `t - shift`. `skyEvents` uses `SunCalc.getTimes` and `SunCalc.getMoonTimes` per local day, filtered to the window. `solunar` concatenates `solunarPeriods` for both local days. Update the test helpers (`cond()`) with the new fields.
- [ ] **Step 4:** Run `npm test`. Expected: PASS (existing Phase 1–2 tests updated only where the new fields are needed).
- [ ] **Step 5:** Commit: `git commit -m "feat(conditions): 48 hours with temperature, pressure, weather, hourly tide and sky events"`

---

### Task 2: Licensed photos for fish and baits

**Files:**
- Create: `src/photos/baits.ts`, `src/photos/photos.ts`, `src/photos/credits.json`, `src/photos/Photo.tsx`, `public/photos/*.webp`, `pipeline/photos.ts`, `pipeline/pick-photos.ts`
- Modify: `src/species/cards.ts` (adds `baits: BaitKey[]`), `vite.config.ts` (precache `photos/*.webp`), `package.json` (`sharp` dev dependency), `.github/workflows/probe.yml` (adds an `actions/upload-artifact@v4` step for `probe-out/`, `if-no-files-found: ignore`; a manual run uses the workflow file from the branch it runs on, so this needs no change to main)
- Test: `pipeline/photos.test.ts`, `src/photos/photos.test.ts`

**Interfaces:**
- Produces: `BAITS: { key: BaitKey; name: string; search: string }[]` with keys `prawn`, `nipper`, `worm`, `pilchard`, `whitebait`, `squidstrip`, `fishstrip`, `bread`, `weed`, `livebait`, `frames`. `Card.baits: BaitKey[]` (first = the card's main bait). `photoFor(key)`. `<Photo subject={key} name={string} size="card" | "thumb" | "hero" />` renders the WebP with `alt={name}`, or a placeholder showing the name.
- `pipeline/photos.ts`: `allowedLicence(short: string): boolean`; `creditOf(extmetadata): { credit: string; licence: string }` (strips HTML from `Artist`); CLI searches Commons (`generator=search`, `gsrnamespace=6`, `prop=imageinfo`, `iiprop=url|extmetadata|mime`, `iiurlwidth=800`, `User-Agent: fishing-app (github.com/Yashraju8/fishing-app)`) for every fish (scientific name) and bait (`search`), keeps up to 4 allowed JPEG/PNG candidates each, downloads them to `probe-out/photos/<key>-<n>.jpg` with `probe-out/photos/candidates.json`.

- [ ] **Step 1: Write the failing tests**
```ts
it.each([['CC BY-SA 4.0', true], ['CC BY 2.0', true], ['CC0', true], ['Public domain', true], ['CC BY-NC 4.0', false], ['CC BY-NC-SA 3.0', false], ['CC BY-ND 4.0', false], ['', false]])('licence %s allowed: %s', (l, ok) => expect(allowedLicence(l)).toBe(ok));
it('credit strips HTML from the artist', () => expect(creditOf({ Artist: { value: '<a href="x">Jane Doe</a>' }, LicenseShortName: { value: 'CC BY 4.0' } })).toEqual({ credit: 'Jane Doe', licence: 'CC BY 4.0' }));
it('every photo in credits.json has a file, a credit and an allowed licence', () => { /* for each entry: existsSync(public/photos/<key>.webp), credit && licence, allowedLicence(licence) */ });
it('every card bait key is a known bait', () => { for (const c of CARDS) for (const b of c.baits) expect(BAITS.map(x => x.key)).toContain(b); });
it('missing photo falls back to a placeholder', () => { render(<Photo subject="nope" name="Mystery fish" size="thumb" />); expect(screen.getByText('Mystery fish')).toBeInTheDocument(); expect(screen.queryByRole('img')).toBeNull(); });
it('a photo has the fish name as alt text', () => { /* first key in credits.json renders <img alt=name src=photos/<key>.webp> */ });
```
- [ ] **Step 2:** Run `npx vitest run pipeline/photos.test.ts src/photos`. Expected: FAIL.
- [ ] **Step 3:** Implement the module and the probe upload step. Push `phase-3`, dispatch `probe.yml` on it (`gh api repos/Yashraju8/fishing-app/actions/workflows/probe.yml/dispatches -f ref=phase-3 -f 'inputs[script]=pipeline/photos.ts'`), wait for green, then `gh run download <id> -n probe-out -D /tmp/photo-candidates`. Expected: a candidate set for most of the 21 fish and 11 baits.
- [ ] **Step 4:** `pipeline/pick-photos.ts` makes one contact sheet per 6 subjects (sharp composite, numbered). Look at every sheet; for each subject pick the candidate that clearly shows the right species (or bait), side-on where possible; record picks in `pipeline/photo-picks.json`. A subject with no good candidate gets no photo (ledger it). The script then writes `public/photos/<key>.webp` (640 px wide, quality 70) and `src/photos/credits.json` (`{ key: { credit, licence, sourceUrl } }`). Total under 2.5 MB.
- [ ] **Step 5:** Run `npm test && npm run build`. Expected: PASS; the build's precache list includes `photos/*.webp`.
- [ ] **Step 6:** Commit: `git commit -m "feat: licensed fish and bait photos with credits"`

---

### Task 3: Chart kit (timeline, frame, hour strip, sync)

**Files:**
- Create: `src/charts/timeline.ts`, `src/charts/ChartFrame.tsx`, `src/charts/HourStrip.tsx`, `src/charts/ScrollSync.tsx`, `src/charts/icons.tsx`
- Test: `src/charts/timeline.test.ts`, `src/charts/ChartFrame.test.tsx`

**Interfaces:**
- Consumes: Task 1 `Conditions`.
- Produces: the `timeline.ts` functions above (default `colW` 42). `<ChartFrame tl height yTicks={number[]} yFmt lo hi top bottom label={string} summary={string} selected?={index} onSelect?>{(y) => ReactNode}</ChartFrame>` draws, in order: night bands (`#0c1828`), hour lines, midnight lines (stronger), dashed gridlines at `yTicks`, the selected-hour band, the now line; then children via the `y(value)` scale; sticky y labels; `role="img"` with `aria-label={label}` and a visually hidden `summary`. `<HourStrip tl />` shows "Today" / "Tomorrow" (by local day) and hour labels, bold for now. `<ScrollSync>` keeps `scrollLeft` equal across every registered scroller. `weatherIcon(code: number, isNight: boolean): 'clear' | 'partly' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'showers' | 'storm'` and `<WeatherIcon kind night />` (own drawings).

- [ ] **Step 1: Write the failing tests**
  - `timeline starts at the first row and places hours in columns`: `xOf(tl, tl.hours[3] + 1800) === 3.5 * colW`.
  - `midnights fall on local midnight`: for `utcOffset 39600` and rows from 19:00, `midnights(tl)` is `[5 * colW]`.
  - `night bands run from sunset to sunrise`: with sunset 19:56 and sunrise 05:42 in the sky list, the first band is `[xOf(sunset), xOf(sunrise)]`, clipped to the chart.
  - `niceTicks picks round values inside the range`: `niceTicks(1006.4, 1011.8, 3)` → `[1007, 1009, 1011]`; `niceTicks(-0.7, 0.8, 3)` → `[-0.5, 0, 0.5]`.
  - `short timelines draw without NaN`: a ChartFrame over 5 rows renders no `NaN` in any attribute.
  - `y labels show formatted ticks`: ticks `[16, 20, 24]` with `yFmt v=>v+'°'` render `16°`, `20°`, `24°`.
  - `tapping a column selects that hour`: clicking column 4 calls `onSelect(4)`.
  - `weather codes map to icons`: 0 → clear, 2 → partly, 3 → cloud, 45 → fog, 53 → drizzle, 63 → rain, 81 → showers, 95 → storm.
- [ ] **Step 2:** Run `npx vitest run src/charts`. Expected: FAIL.
- [ ] **Step 3:** Implement (strokes 2 px or 2.5 px for data lines, colours from the theme tokens).
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(charts): shared hour timeline, chart frame, hour strip and scroll sync"`

---

### Task 4: Forecast sheet — Weather tab

**Files:**
- Create: `src/forecast/ForecastSheet.tsx`, `src/forecast/WeatherTab.tsx`, `src/forecast/charts.tsx` (TempRain, Wind, Tide, Swell, Pressure, SunMoon), `src/forecast/readout.ts`
- Test: `src/forecast/WeatherTab.test.tsx`, `src/forecast/readout.test.ts`

**Interfaces:**
- Consumes: Tasks 1 and 3.
- Produces: `<ForecastSheet c={Conditions} fishKeys={string[]} initialTab?="weather" | "good" onOpenCard onClose />`; `readout(c, i): string`; `pressureTrend(c): string` (`falling 1.2 in 3 h`, `rising …`, `steady` when |Δ| < 0.5).

- [ ] **Step 1: Write the failing tests**
  - `readout gives every value for the hour` → exactly `8 pm · 22 °C · rain 1.1 mm · wind 15 km/h NNE, gusts 27 · tide 0.31 m rising` for the fixture row.
  - `readout leaves out the tide without sea data`.
  - `now summary shows temperature, wind and pressure` (`22°`, `15 km/h`, `NNE, gusts 27`, `1009`, `hPa · falling`).
  - `tide chart labels highs and lows with time and height` (`High 12:44 am`, `+0.65 m`), and has the caption `m above average sea level · modelled`.
  - `wind chart shows speed and compass for each hour` (48 compass labels).
  - `no sea data shows a note instead of tide and swell` (`No sea data nearby`; no Tide or Swell chart).
  - `sun and moon chart names rise and set times` (`Sunrise 5:42 am`, `Sunset 7:56 pm`).
  - `tapping an hour updates the readout`.
  - `charts have text summaries` (each `role="img"` has a non-empty `aria-label`).
- [ ] **Step 2:** Run `npx vitest run src/forecast`. Expected: FAIL.
- [ ] **Step 3:** Implement to the approved weather mockup: tabs `Weather` / `Good times`, now summary, hour strip, readout, then Temperature and rain (icons row, labelled temperature line every 3 h, rain bars with mm), Wind (speed line, gust dashed area, arrows, speed, compass), Tide, Swell (bars, period), Air pressure (line, values every 4 h, trend in the heading), Sun and moon (horizon, curves, rise/set labels, phase and % lit), and the Night / Now legend. The tide notes from Phase 1 (height datum, correction, open-water distance) sit under the tide chart.
- [ ] **Step 4:** Run the same command, then `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(forecast): weather tab with detailed lined-up charts"`

---

### Task 5: Good times model

**Files:**
- Create: `src/species/goodTimes.ts`
- Modify: `src/species/cards.ts` (adds `bite: BitePrefs` to every card)
- Test: `src/species/goodTimes.test.ts`

**Interfaces:** Produces `goodTimes`, `bestWindows`, `BitePrefs` above; `band(score): 'good' | 'ok' | 'quiet'`.

Scoring per hour (centre of the hour), capped at 100, all inputs from `c.sky`, `c.solunar`, `c.tides`:
- base 10; dawn/dusk = triangle of half-width 1.5 h around each sunrise and sunset × 30 (× 40 if `time` has `dawn-dusk`); `night` +15 when the sun is down; `day` +10 when it is up; moon major +18, minor +9.
- tide: `moving` 25 × sin(π·phase) where phase is the fraction from the previous extreme to the next; `rising` +25 between a low and the next high; `falling` +25 between a high and the next low; `runout-end` 40 × triangle centred 0.6 h before each low, half-width 2 h; `change` 30 × triangle half-width 1.3 h around each extreme; `high` 30 × triangle half-width 2.2 h around each high.
- `prefs === null` (any fish): base + dawn/dusk × 30 + moon + 15 × `change`.
- Card prefs (from each card's "Best time" text): ybream moving / dawn-dusk, night; dflat runout-end / —; swhiting rising / day; tailor change / dawn-dusk; luderick moving / day; strev moving / —; snapper moving / dawn-dusk, night; mulloway change / dawn-dusk, night; tarwhine moving / dawn-dusk; ljacket — / —; gar rising / night; mullet — / —; yscad — / dawn-dusk; squid high / dawn-dusk, night; bscrab — / —.
- `bestWindows`: runs of consecutive Good hours (or, when none, the top 3 OK hours), each with `why` built from the strongest parts (`Dawn`, `Dusk`, `tide rising`, `tide falling`, `tide turning`, `moon overhead`, `moon rising`, `after dark`), up to 3 windows, in time order.

- [ ] **Step 1: Write the failing tests**
  - `scores are 0–100, one per hour row`.
  - `dawn scores higher than mid-morning for bream` (fixture sunrise 05:42).
  - `flathead peaks before low tide, not at high tide`.
  - `whiting scores the rising tide above the falling tide`.
  - `squid scores night above midday`.
  - `no prefs still rewards dawn, dusk and tide changes`.
  - `best windows merge consecutive good hours and say why` (e.g. `{ why: 'Dawn · tide falling' }`).
  - `every card has bite prefs using known values`.
- [ ] **Step 2:** Run `npx vitest run src/species/goodTimes.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: good times scoring from each fish's guide, dawn, dusk and moon"`

---

### Task 6: Forecast sheet — Good times tab

**Files:**
- Create: `src/forecast/GoodTab.tsx`
- Modify: `src/forecast/ForecastSheet.tsx`
- Test: `src/forecast/GoodTab.test.tsx`

**Interfaces:** Consumes Tasks 2, 3, 5; `fishKeys` = card fish recorded at the spot, in record order.

- [ ] **Step 1: Write the failing tests**
  - `shows the explanation exactly` (Global Constraints copy).
  - `one chart per recorded card fish, top 3 first` and `Show all` reveals the rest.
  - `each fish row has its photo, IN SEASON badge when this month is a best month, and a reason line` (e.g. `Moving tide · dawn, dusk, after dark`).
  - `bars are coloured by band with % on good bars` and gridline labels `40%` and `65%`.
  - `best windows list for the chosen fish` (heading `Best windows for bream`; tapping another fish's name changes it).
  - `no card fish recorded shows the general chart` titled `Any fish`.
  - `tapping a fish name opens its card`.
- [ ] **Step 2:** Run `npx vitest run src/forecast/GoodTab.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement to the approved Good times mockup, sharing the hour strip and scroll sync with the Weather tab.
- [ ] **Step 4:** Run the same command, then `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(forecast): good times tab with a chart per fish"`

---

### Task 7: Spot page redesign

**Files:**
- Create: `src/spot/SpeciesCarousel.tsx`, `src/spot/BaitCarousel.tsx`, `src/spot/Next24.tsx`
- Modify: `src/spot/SpotSheet.tsx`, `src/App.tsx` (keeps `you` from the `initialView` result when it has no `message`, i.e. the phone gave a position; opens ForecastSheet and Fish guides)
- Remove from the sheet: `ConditionsPanel` text lists (the file is deleted once nothing uses it)
- Test: `src/spot/SpotSheet.test.tsx` (updated), `src/spot/SpeciesCarousel.test.tsx`, `src/spot/BaitCarousel.test.tsx`

**Interfaces:** `SpotSheet` gains `you?: { lat: number; lon: number }`, `onOpenForecast(c: Conditions, fishKeys: string[])`, `onOpenGuides()`.

- [ ] **Step 1: Write the failing tests**
  - `header shows type, area and distance from you` (`2.1 km away`; no distance without `you`).
  - `Directions opens Apple Maps` (`href` = `https://maps.apple.com/?daddr=-34.0735,151.153&dirflg=d`).
  - `fish recorded cards show photo, name, records and IN SEASON` (`388 records`); the Phase 2 label and `No records nearby` empty state still show.
  - `baits carousel follows the chosen fish` (default = first card fish; choosing Dusky flathead shows Whitebait).
  - `next 24 hours shows tide, good times and wind/rain mini charts` with `Full forecast` opening the Forecast sheet.
  - Phase 2 tests for banners, eating advice, nearest-spot fish and zone order still pass unchanged.
- [ ] **Step 2:** Run `npx vitest run src/spot src/App.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement to the approved spot mockup (Forecast, Directions, Fish guides buttons; banners; Fish recorded here; Baits for {fish}; Next 24 hours; saved-forecast label when offline).
- [ ] **Step 4:** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(spot): photo carousels, baits and next-24-hours charts"`

---

### Task 8: Dark theme, cards and Getting started with photos

**Files:**
- Modify: `src/styles.css` (theme tokens, all sheets, buttons, banners, Recent, Start, cards), `src/species/CardScreen.tsx` (hero photo + credit, bait photos in the bait rig), `src/start/StartScreen.tsx` (fish guides as photo tiles), `index.html` (`theme-color` `#07111c`)
- Create: `src/photos/CreditsScreen.tsx` (all photo credits, linked from Getting started)
- Test: `src/species/CardScreen.test.tsx`, `src/start/StartScreen.test.tsx`, `src/photos/CreditsScreen.test.tsx`

- [ ] **Step 1: Write the failing tests**
  - `card shows the hero photo with its credit and licence` (`Photo: {credit} · {licence}` linking `sourceUrl`).
  - `bait rig shows the bait photos`.
  - `fish guides are photo tiles`.
  - `photo credits screen lists every photo with its licence`.
  - Every Phase 2 card and start test still passes.
- [ ] **Step 2:** Run `npx vitest run src/species src/start src/photos`. Expected: FAIL.
- [ ] **Step 3:** Implement; zone colours keep their meaning (red no-take, amber restricted/eat-less, blue allowed) at dark-theme contrast ≥ 4.5:1 for text.
- [ ] **Step 4:** Run `npm test && npm run build`, then screenshot the spot page, Forecast tabs, a card and Getting started at 390 × 844 with fixture data and compare with the mockups.
- [ ] **Step 5:** Commit: `git commit -m "feat: dark theme, photo cards and photo credits"`

---

### Task 9: Review, deploy, acceptance

**Files:** Create `docs/acceptance/phase-3.md`; modify `docs/acceptance/phase-2.md` with results.

- [ ] **Step 1:** Whole-branch review (review package), fix pass.
- [ ] **Step 2:** Merge to main (fast-forward), deploy, check the run is green.
- [ ] **Step 3 (Yash's iPhone):** the Phase 2 checks plus: Lilli Pilli spot shows photo cards, baits and the three mini charts; Full forecast opens Weather with lined-up charts, tapping an hour updates the readout, sideways scroll moves every chart together; Good times shows bream, flathead and squid charts with best windows; a fish card shows its photo and credit; flight mode keeps photos, cards and the last forecast.
- [ ] **Step 4:** Record results in both acceptance files and commit.
