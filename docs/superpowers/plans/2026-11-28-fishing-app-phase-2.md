# Fishing App — Phase 2 (What to use, and what's here) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Getting started screen, 15 how-to-catch cards with NSW size and bag limits, a "fish recorded here, by month" list on every spot, and Sydney Harbour eating-advice warnings. All offline-capable and $0.

**Architecture:** Cards, the starter kit, knots and the NSW limits table are typed content files bundled into the app, so they're precached and work offline. The monthly data job gains two steps. First, it pulls Atlas of Living Australia (ALA) sighting counts per species, month and 0.01° grid cell (since 2000), and stores a compact top-10 "fish recorded within 3 km" string on each spot. Second, it hashes the official NSW limits page and flags a change in `meta.json`. Eating advice is two hand-drawn polygons checked in the app.

**Tech Stack:** As in Phase 1 (React 19, TypeScript, Vitest, MapLibre, PMTiles, tsx pipeline).

**Spec:** Fishing App — Design, section "Phase 2 design", https://claude.ai/artifact/CTpbJv8cd4vc1139kxk1xW (approved by Yash 28 Nov 2026). Phase 1 plan: `docs/superpowers/plans/2026-11-26-fishing-app-phase-1.md`.

## Global Constraints

- $0 running cost; no keys beyond the existing ArcGIS one.
- Everything a card, kit item, knot or limit shows must work offline (bundled, precached).
- Cards lead with bait, then one easy lure (Yash, 27 Nov). Starter kit totals about $200 (allowed range $180–$220).
- Card text is written once by Claude, checked against sources, and reviewed by Yash before it goes live. No AI text is generated at runtime.
- Every limit shows `Last checked {d Mon YYYY}` and links to `https://www.dpi.nsw.gov.au/fishing/recreational/fishing-rules-and-regs/saltwater-bag-and-size-limits`. Values are copied from that page on the day the task runs.
- Fish-recorded label, exactly: `Recorded here (sightings and surveys), not a forecast`. Empty state, exactly: `No records nearby`.
- Eating advice copy, exactly:
  - West of the bridge: `Don't eat fish or crabs caught here. NSW advice: seafood from Sydney Harbour west of the Harbour Bridge should not be eaten. Release your catch.`
  - East of the bridge: `Eat only small amounts. NSW advice for seafood caught east of the Harbour Bridge: generally no more than 150 g a month.`
  - Both link `Official eating advice` → `https://www.foodauthority.nsw.gov.au/consumer/special-care-foods/sydney-harbour-seafood`
- Photos only with a licence that allows reuse (e.g. CC BY on Wikimedia Commons or ALA), with credit shown. Otherwise, no photo.
- Phase 1 copy rules still hold: never "safe" or "OK to fish"; tides labelled as modelled.

## Review Focus

1. **A spot with no ALA records within 3 km.** Expected: `No records nearby`, not an empty heading. Test: Task 7 `shows No records nearby when the spot has no fish string`.
2. **The NSW limits page changed since last checked.** Expected: every card shows `NSW limits may have changed since {date}. Check the official page.` Test: Task 7 `card warns when limits may have changed`.
3. **A recorded fish without a card** (e.g. Australian salmon). Expected: listed with its months, not tappable. Tapping a fish that has a card opens it. Test: Task 7 `only fish with cards are links`.
4. **"Check here" in open water with no spot within 1 km.** Expected: `No records nearby`. Test: Task 7 `checked point with no nearby spot shows No records nearby`.
5. **A spot inside both an eating-advice area and a marine zone** (e.g. North Harbour Aquatic Reserve, east of the bridge). Expected: both banners, zone first. Test: Task 8 `zone and eating advice both show`.

## Shared interfaces (added in Tasks 2–4)

```ts
// src/species/catalogue.ts
export interface SpeciesDef { key: string; name: string; alaQuery: string; hasCard: boolean }
export const SPECIES: SpeciesDef[];               // 15 card species + 6 extras, keys unique
export const speciesByKey: Record<string, SpeciesDef>;

// src/shared/fish.ts (used by pipeline and app)
export interface FishRecord { key: string; months: number; count: number } // months: 12-bit mask, bit 0 = Jan
export function encodeFish(list: FishRecord[]): string;   // "ybream.4095.37|dflat.2047.12"
export function decodeFish(s: string | undefined): FishRecord[];
export function monthsOf(mask: number): number[];         // 1–12

// src/shared/types.ts — SpotProps gains
fish?: string;   // encodeFish output, top 10 by count
// SelectedPlace 'point' gains
nearSpot?: SpotProps | null;   // nearest spot within 1 km, if any
```

---

### Task 1: Check the Atlas from GitHub's servers (probe)

The Atlas refuses Claude's lookup tool, so its endpoint, query syntax and data density are checked from GitHub Actions before anything depends on them.

**Files:**
- Create: `pipeline/ala.ts`, `pipeline/probe-ala.ts`, `.github/workflows/probe.yml`
- Test: `pipeline/ala.test.ts`

**Interfaces:**
- Produces: `ALA_BASES = ['https://biocache-ws.ala.org.au/ws', 'https://api.ala.org.au/occurrences']`. `alaSearchUrl(base: string, p: { q?: string; fq: string[]; lat?: number; lon?: number; radiusKm?: number; facets: string; flimit: number }): string` always sets `pageSize=0`. `parseFacet(json: unknown, field: string): { label: string; count: number }[]`.

- [ ] **Step 1: Write the failing tests**

```ts
it('builds a radius search with repeated fq', () => {
  const u = alaSearchUrl(ALA_BASES[0], { fq: ['taxon_name:"Acanthopagrus australis"', 'year:[2000 TO *]'], lat: -34.07, lon: 151.13, radiusKm: 3, facets: 'month', flimit: 12 });
  expect(u).toBe('https://biocache-ws.ala.org.au/ws/occurrences/search?q=*%3A*&fq=taxon_name%3A%22Acanthopagrus%20australis%22&fq=year%3A%5B2000%20TO%20*%5D&lat=-34.07&lon=151.13&radius=3&facets=month&flimit=12&pageSize=0');
});
it('reads facet counts from a biocache response', () => {
  const json = { totalRecords: 9, facetResults: [{ fieldName: 'month', fieldResult: [{ label: '1', count: 4 }, { label: '12', count: 5 }] }] };
  expect(parseFacet(json, 'month')).toEqual([{ label: '1', count: 4 }, { label: '12', count: 5 }]);
});
it('returns [] when the facet is missing', () => expect(parseFacet({ facetResults: [] }, 'month')).toEqual([]));
```

- [ ] **Step 2:** Run `npx vitest run pipeline/ala.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `pipeline/ala.ts`. `probe-ala.ts` runs these against each base in `ALA_BASES` and prints status codes and results:
  - (a) `fq=class:Actinopterygii` + `year:[2000 TO *]` at Lilli Pilli (-34.07, 151.13) and Blakehurst (-33.995, 151.118), radius 3, `facets=common_name`, `flimit=25`.
  - (b) `taxon_name:"Acanthopagrus australis"` with `facets=month`.
  - (c) `taxon_name:"Acanthopagrus australis"` + `month:1`, no radius, with `facets=point-0.01`, `flimit=5` (prints the label format).
  `probe.yml` is `workflow_dispatch` only, and runs `npm ci && npx tsx pipeline/probe-ala.ts`.
- [ ] **Step 4:** Run `npx vitest run pipeline/ala.test.ts`. Expected: PASS. Push, run "Probe ALA", and read the log.
- [ ] **Step 5: Decide from the probe and record a ledger ruling for each:**
  - `ALA_BASE`: the first base returning 200 with facet results. If neither works, stop and report: "fish recorded here" can't be built as designed.
  - `taxon_name:"…"` works, or the fallback is `q=<name>` free text.
  - Radius and years: if both spots show ≥ 5 card species with records within 3 km since 2000, keep 3 km / 2000. Else try 5 km / all years. If still under 5, keep 5 km / all years; the UI shows what there is.
  - The `point-0.01` label format ("lat,lon" or other), fixing `cellKey` in Task 4.
  Set the chosen `ALA_BASE`, `RADIUS_KM` and `SINCE_YEAR` constants in `pipeline/ala.ts`.
- [ ] **Step 6:** Commit: `git commit -m "feat(pipeline): ALA query helpers and probe"`

---

### Task 2: Species catalogue and fish encoding

**Files:**
- Create: `src/species/catalogue.ts`, `src/shared/fish.ts`
- Test: `src/species/catalogue.test.ts`, `src/shared/fish.test.ts`

**Interfaces:**
- Produces: `SPECIES`, `speciesByKey`, `encodeFish`, `decodeFish`, `monthsOf` (see Shared interfaces).

Catalogue (key · name · alaQuery · hasCard):
- Card species (`hasCard: true`):
  - ybream · Yellowfin bream · `taxon_name:"Acanthopagrus australis"`
  - dflat · Dusky flathead · `taxon_name:"Platycephalus fuscus"`
  - swhiting · Sand whiting · `taxon_name:"Sillago ciliata"`
  - tailor · Tailor · `taxon_name:"Pomatomus saltatrix"`
  - luderick · Luderick · `taxon_name:"Girella tricuspidata"`
  - strev · Silver trevally · `taxon_name:"Pseudocaranx georgianus"`
  - snapper · Snapper · `taxon_name:"Chrysophrys auratus"`
  - mulloway · Mulloway · `taxon_name:"Argyrosomus japonicus"`
  - tarwhine · Tarwhine · `taxon_name:"Rhabdosargus sarba"`
  - ljacket · Leatherjackets · `family:"Monacanthidae"`
  - gar · Eastern sea garfish · `taxon_name:"Hyporhamphus australis"`
  - mullet · Sea mullet · `taxon_name:"Mugil cephalus"`
  - yscad · Yellowtail scad · `taxon_name:"Trachurus novaezelandiae"`
  - squid · Southern calamari · `taxon_name:"Sepioteuthis australis"`
  - bscrab · Blue swimmer crab · `taxon_name:"Portunus armatus"`
- Extras (`hasCard: false`):
  - salmon · Australian salmon · `taxon_name:"Arripis trutta"`
  - king · Yellowtail kingfish · `taxon_name:"Seriola lalandi"`
  - twhiting · Trumpeter whiting · `taxon_name:"Sillago maculata"`
  - bsflat · Bluespotted flathead · `taxon_name:"Platycephalus caeruleopunctatus"`
  - flounder · Flounder · `genus:"Pseudorhombus"`
  - drummer · Rock blackfish · `taxon_name:"Girella elevata"`

(If the Task 1 probe ruled on query syntax, use the ruled form.)

- [ ] **Step 1: Write the failing tests**

```ts
it('has 15 card species and unique keys', () => {
  expect(SPECIES.filter(s => s.hasCard)).toHaveLength(15);
  expect(new Set(SPECIES.map(s => s.key)).size).toBe(SPECIES.length);
});
it('keys are short and safe to encode', () => expect(SPECIES.every(s => /^[a-z]{2,10}$/.test(s.key))).toBe(true));
it('round-trips fish records', () => {
  const list = [{ key: 'ybream', months: 4095, count: 37 }, { key: 'dflat', months: 0b111000000111, count: 12 }];
  expect(decodeFish(encodeFish(list))).toEqual(list);
  expect(encodeFish(list)).toBe('ybream.4095.37|dflat.3591.12');
});
it('decodes empty or missing to []', () => { expect(decodeFish(undefined)).toEqual([]); expect(decodeFish('')).toEqual([]); });
it('drops malformed entries', () => expect(decodeFish('ybream.4095.37|bad|x.y.z')).toEqual([{ key: 'ybream', months: 4095, count: 37 }]));
it('monthsOf lists set months', () => expect(monthsOf(0b100000000011)).toEqual([1, 2, 12]));
```

- [ ] **Step 2:** Run `npx vitest run src/species src/shared/fish.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: species catalogue and compact fish encoding"`

---

### Task 3: NSW limits table and change check

**Files:**
- Create: `src/species/limits.ts`, `pipeline/check-limits.ts`, `pipeline/data/nsw-limits.sha256`, `pipeline/fixtures/limits-page.html`
- Modify: `pipeline/run.sh` (write `limitsChanged` into `meta.json`)
- Test: `src/species/limits.test.ts`, `pipeline/check-limits.test.ts`

**Interfaces:**
- Consumes: `SPECIES`.
- Produces:
  ```ts
  export interface Limit { key: string; legalLengthCm: number | null; maxLengthCm?: number; dailyBag: number | null; sharedGroup?: string; possession?: number; notes?: string }
  export const NSW_LIMITS: Limit[]; export const LIMITS_CHECKED = 'YYYY-MM-DD'; export const NSW_LIMITS_URL: string;
  export function limitText(l: Limit): string;            // e.g. "Legal length 27 cm · Bag 20 (shared, in total)"; the shared group's species are named in the card's notes
  // pipeline
  export function normaliseLimitsPage(html: string): string;  // strips tags, scripts, whitespace and dates outside the tables
  export function limitsHash(html: string): string;           // sha256 of normaliseLimitsPage
  ```
  `meta.json` becomes `{"builtAt":"…","limitsChanged":boolean}`.

Values: open `NSW_LIMITS_URL` on the day and copy legal length, bag, shared group, possession and notes for every species with `hasCard: true`. Set `LIMITS_CHECKED` to that date. Write the page's `limitsHash` to `nsw-limits.sha256`. Species with no specific limit get `dailyBag: 20` with `notes: 'General NSW limit of 20 for species not in the table'`, because the page says that limit applies to anything not listed.

- [ ] **Step 1: Write the failing tests**

```ts
it('every card species has a limit entry', () => {
  for (const s of SPECIES.filter(s => s.hasCard)) expect(NSW_LIMITS.find(l => l.key === s.key), s.key).toBeDefined();
});
it('checked date is a real ISO date', () => expect(LIMITS_CHECKED).toMatch(/^2026-\d{2}-\d{2}$/));
it('limitText shows length, bag and shared group', () => {
  expect(limitText({ key: 'x', legalLengthCm: 27, dailyBag: 20, sharedGroup: 'whiting' })).toBe('Legal length 27 cm · Bag 20 (shared, in total)');
  expect(limitText({ key: 'x', legalLengthCm: null, dailyBag: 20 })).toBe('No legal length · Bag 20');
});
```
```ts
it('hash ignores whitespace and script changes', () => {
  expect(limitsHash('<p>Whiting 27 cm</p>')).toBe(limitsHash('<script>x()</script>\n<p> Whiting   27 cm </p>'));
});
it('hash changes when a limit changes', () => {
  expect(limitsHash('<p>Whiting 27 cm</p>')).not.toBe(limitsHash('<p>Whiting 28 cm</p>'));
});
it('stored hash matches the stored page fixture', () => {
  expect(limitsHash(readFileSync('pipeline/fixtures/limits-page.html', 'utf8'))).toBe(readFileSync('pipeline/data/nsw-limits.sha256', 'utf8').trim());
});
```

- [ ] **Step 2:** Run `npx vitest run src/species/limits.test.ts pipeline/check-limits.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. The fixture is the official page as fetched on the day of the task, so the stored hash is the live page's. `check-limits.ts <out-flag-file>` fetches the URL and writes `true` or `false`. A fetch failure writes `false` and logs a warning, so a site outage doesn't raise false alarms. `run.sh` adds the flag to `meta.json`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: NSW limits table with monthly change check"`

---

### Task 4: "Fish recorded here" in the monthly data job

**Files:**
- Create: `pipeline/fetch-fish.ts`, `pipeline/fish-index.ts`, `pipeline/fixtures/ala-point-facet.json`
- Modify: `pipeline/annotate.ts`, `pipeline/build-spots.ts` (add `fish`), `pipeline/run.sh` (fetch step and sanity gate)
- Test: `pipeline/fish-index.test.ts`, `pipeline/fetch-fish.test.ts`

**Interfaces:**
- Consumes: `alaSearchUrl`, `parseFacet`, `ALA_BASE`, `RADIUS_KM`, `SINCE_YEAR` (Task 1); `SPECIES`, `encodeFish` (Task 2).
- Produces:
  ```ts
  export type Grid = Map<string, number[]>;                       // cellKey → 12 monthly counts
  export function cellKey(lat: number, lon: number): string;      // per Task 1 ruling, default `${lat.toFixed(2)},${lon.toFixed(2)}`
  export async function fetchSpeciesGrid(s: SpeciesDef, fetchImpl?: typeof fetch): Promise<Grid>; // 12 calls: fq month:m, facets=point-0.01, flimit=-1
  export function fishForSpot(grids: Record<string, Grid>, lat: number, lon: number, radiusKm?: number): FishRecord[]; // top 10 by count
  ```
  CLI: `tsx pipeline/fetch-fish.ts fish.json` writes `{ [key]: [[cellKey, counts[]], …] }`. `build-spots.ts <osm> <zones> <fish.json> <out>` adds `fish` to each spot when non-empty.

Rules: a cell counts if its centre is within `RADIUS_KM` of the spot (haversine). Months mask bit m−1 is set when month m has at least 1 record. Order is by total count, ties broken by key. Requests run at most 4 at a time, with 3 retries and 2 s backoff. The run fails if any species returns nothing nationwide (a sign the query broke). Sanity gate in `run.sh`: the spot nearest Lilli Pilli wharf (-34.0735, 151.153) must list `ybream`.

- [ ] **Step 1: Write the failing tests**

```ts
const grids = { ybream: new Map([['-34.07,151.13', [2,0,0,0,0,0,0,0,0,0,0,3]], ['-34.30,151.13', [9,9,9,9,9,9,9,9,9,9,9,9]]]),
                dflat:  new Map([['-34.08,151.14', [0,1,0,0,0,0,0,0,0,0,0,0]]]) };
it('sums cells within the radius and sets month bits', () => {
  expect(fishForSpot(grids, -34.0735, 151.153, 3)).toEqual([
    { key: 'ybream', months: 0b100000000001, count: 5 },
    { key: 'dflat', months: 0b000000000010, count: 1 },
  ]);
});
it('ignores cells outside the radius', () => {
  expect(fishForSpot(grids, -34.30, 151.13, 3)[0]).toEqual({ key: 'ybream', months: 4095, count: 108 });
  expect(fishForSpot(grids, -34.30, 151.13, 3).find(f => f.key === 'dflat')).toBeUndefined();
});
it('keeps the top 10 only', () => {
  const many = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`k${i}`, new Map([['-34.07,151.13', [i + 1, 0,0,0,0,0,0,0,0,0,0,0]]])]));
  const out = fishForSpot(many, -34.07, 151.13, 3);
  expect(out).toHaveLength(10); expect(out[0].key).toBe('k11');
});
it('fetchSpeciesGrid makes 12 month queries and merges cells', async () => {
  const f = vi.fn(async (url: string) => ({ ok: true, status: 200, json: async () => JSON.parse(readFileSync('pipeline/fixtures/ala-point-facet.json', 'utf8')) }));
  const g = await fetchSpeciesGrid(SPECIES[0], f as any);
  expect(f).toHaveBeenCalledTimes(12);
  expect(decodeURIComponent(f.mock.calls[0][0])).toContain('month:1');
  expect([...g.values()][0]).toHaveLength(12);
});
it('build-spots adds the fish string', async () => {
  const out = await runBuildSpots('pipeline/fixtures/osm-sample.geojsonseq', 'pipeline/fixtures/zones-sample.geojson', 'pipeline/fixtures/fish-sample.json');
  expect(out.find(f => f.properties.id === 'w2002')!.properties.fish).toMatch(/^ybream\.\d+\.\d+/);
});
```

- [ ] **Step 2:** Run `npx vitest run pipeline/`. Expected: new tests FAIL; Phase 1 tests still PASS.
- [ ] **Step 3:** Implement. `runBuildSpots` takes an optional third argument, so the Phase 1 tests keep passing.
- [ ] **Step 4:** Run `npx vitest run pipeline/`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(pipeline): fish recorded within 3 km by month for every spot"`

---

### Task 5: Write the how-to-catch cards (content)

**Files:**
- Create: `src/species/cards.ts`, `public/species/*.jpg` (licensed photos only), `docs/content/phase-2-sources.md`
- Test: `src/species/cards.test.ts`

**Interfaces:**
- Consumes: `SPECIES`, `NSW_LIMITS`.
- Produces:
  ```ts
  export interface Card {
    key: string; looksLike: string; lookalikes: string;
    photo?: { src: string; credit: string; licence: string };
    bestMonths: number[]; bestTides: string; whereItHolds: string;
    bait: { bait: string; hook: string; sinker: string; leader: string; rigSteps: string[] };
    lure: { lure: string; how: string };
    sources: { title: string; url: string }[];
  }
  export const CARDS: Card[];
  ```

Writing rules:
- Plain words for a beginner, sentences under 25 words.
- Every rig uses only the starter kit from Task 6, unless a line says "extra gear".
- At least 2 sources per card, one of them NSW DPI (species page or saltwater guide). `phase-2-sources.md` lists each claim area per card with its source.

- [ ] **Step 1: Write the failing tests**

```ts
it('one card per card species, none for extras', () => {
  expect(CARDS.map(c => c.key).sort()).toEqual(SPECIES.filter(s => s.hasCard).map(s => s.key).sort());
});
it('every card is complete', () => {
  for (const c of CARDS) {
    expect(c.bait.rigSteps.length, c.key).toBeGreaterThanOrEqual(3);
    expect(c.sources.length, c.key).toBeGreaterThanOrEqual(2);
    expect(c.sources.some(s => s.url.includes('dpi.nsw.gov.au')), c.key).toBe(true);
    expect(c.bestMonths.every(m => m >= 1 && m <= 12), c.key).toBe(true);
    expect(c.lure.lure && c.lure.how, c.key).toBeTruthy();
  }
});
it('photos carry credit and licence', () => {
  for (const c of CARDS.filter(c => c.photo)) expect(c.photo!.credit && c.photo!.licence, c.key).toBeTruthy();
});
it('no card says safe or guaranteed', () => {
  expect(JSON.stringify(CARDS)).not.toMatch(/\bsafe\b|guarantee/i);
});
```

- [ ] **Step 2:** Run `npx vitest run src/species/cards.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Research each species (NSW DPI species pages, the NSW Recreational Saltwater Fishing Guide, and established Australian fishing guides) and write the cards. Only add a photo if its licence allows reuse; record its credit and licence. Add `species/*.jpg` to `workbox.globPatterns` in `vite.config.ts` so photos are precached for offline use.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "content: how-to-catch cards for 15 Sydney estuary species"`

---

### Task 6: Getting started content (kit, knots, licence, basics)

**Files:**
- Create: `src/start/kit.ts`, `src/start/knots.tsx`, `src/start/basics.ts`
- Test: `src/start/kit.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface KitItem { item: string; askFor: string; why: string; priceAud: [number, number] }
  export const KIT: KitItem[];
  export const kitTotal: () => [number, number];
  export interface Knot { key: string; name: string; usedFor: string; steps: { text: string; Diagram: () => ReactElement }[] }
  export const KNOTS: Knot[];   // 2–3 knots, each step with an inline SVG diagram
  export const LICENCE: { text: string; url: string };
  export const BASICS: { title: string; text: string }[];
  ```

Kit: rod, reel, main line, leader (if the line choice needs one), hooks (2 sizes), sinkers (2 sizes), swivels, small tackle box, pliers, fish ruler, bait bucket or esky. Knots: one for tying on hooks and swivels; one line-to-leader knot if the kit uses a leader. Licence copy comes from the NSW DPI fishing fee page, read on the day: who must pay, the exemptions in summary, and the purchase link.

- [ ] **Step 1: Write the failing tests**

```ts
it('kit totals about $200', () => {
  const [lo, hi] = kitTotal(); expect(lo).toBeGreaterThanOrEqual(150); expect(hi).toBeLessThanOrEqual(230);
  expect((lo + hi) / 2).toBeGreaterThanOrEqual(180); expect((lo + hi) / 2).toBeLessThanOrEqual(220);
});
it('every kit item says what to ask for', () => expect(KIT.every(k => k.askFor.length > 10)).toBe(true));
it('every knot step has a diagram', () => {
  expect(KNOTS.length).toBeGreaterThanOrEqual(2);
  for (const k of KNOTS) for (const s of k.steps) expect(typeof s.Diagram).toBe('function');
});
it('every card rig only uses knots we teach', () => {
  const taught = KNOTS.map(k => k.name.toLowerCase());
  for (const c of CARDS) for (const step of c.bait.rigSteps) {
    const m = step.toLowerCase().match(/([a-z -]+ knot)/); if (m) expect(taught.some(t => m[1].includes(t.replace(/ knot$/, ''))), `${c.key}: ${m[1]}`).toBe(true);
  }
});
```

- [ ] **Step 2:** Run `npx vitest run src/start`. Expected: FAIL.
- [ ] **Step 3:** Write the content and the SVG step diagrams (3–5 steps per knot, using the same drawing style as the map: strokes 2 px, `currentColor`).
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "content: getting started kit, knots, licence and basics"`

---

### Task 7: Screens (species card, fish list, Getting started)

**Files:**
- Create: `src/species/CardScreen.tsx`, `src/spot/FishRecorded.tsx`, `src/start/StartScreen.tsx`
- Modify: `src/spot/SpotSheet.tsx` (fish list), `src/App.tsx` (screens and Start button), `src/map/MapView.tsx` (`nearSpot` for checked points), `src/shared/types.ts`
- Test: `src/species/CardScreen.test.tsx`, `src/spot/FishRecorded.test.tsx`, `src/start/StartScreen.test.tsx`, `src/map/nearSpot.test.ts`

**Interfaces:**
- Consumes: `CARDS`, `NSW_LIMITS`, `limitText`, `LIMITS_CHECKED`, `decodeFish`, `monthsOf`, `speciesByKey`, `KIT`, `KNOTS`, `LICENCE`, `BASICS`; `meta.json` `limitsChanged`.
- Produces:
  - `<CardScreen speciesKey limitsChanged onClose />`
  - `<FishRecorded fish?: string onOpenCard(key) />`
  - `<StartScreen onClose />`
  - `nearestSpot(candidates: { lon; lat; props: SpotProps }[], lon, lat, maxKm = 1): SpotProps | null`

Copy, exactly:
- Fish list heading `Fish recorded here`, the label from Global Constraints, a row per fish (name + a 12-cell month strip J F M A M J J A S O N D, filled for set months, with `aria-label` "Recorded in Jan, Feb, Dec").
- Limits line `{limitText}`, then `Last checked {d Mon YYYY}`, then the link `Official NSW limits`.
- Card order: name, photo, limits, "Best time", "Where to find it", "Bait rig", "Try a lure", "Sources". A link to FishSmart (`https://www.dpi.nsw.gov.au/fishing/recreational/resources/fishsmart-app`) goes under the sources.
- Start button on the map: `Getting started`.

- [ ] **Step 1: Write the failing tests**

```tsx
it('shows No records nearby when the spot has no fish string', () => {
  render(<FishRecorded fish={undefined} onOpenCard={() => {}} />);
  expect(screen.getByText('No records nearby')).toBeInTheDocument();
});
it('only fish with cards are links', async () => {
  const open = vi.fn();
  render(<FishRecorded fish="ybream.4095.37|salmon.7.5" onOpenCard={open} />);
  await userEvent.click(screen.getByRole('button', { name: /Yellowfin bream/ }));
  expect(open).toHaveBeenCalledWith('ybream');
  expect(screen.queryByRole('button', { name: /Australian salmon/ })).toBeNull();
  expect(screen.getByText('Australian salmon')).toBeInTheDocument();
  expect(screen.getByText('Recorded here (sightings and surveys), not a forecast')).toBeInTheDocument();
});
it('month strip is labelled for screen readers', () => {
  render(<FishRecorded fish="ybream.2049.3" onOpenCard={() => {}} />);
  expect(screen.getByLabelText('Recorded in Jan, Dec')).toBeInTheDocument();
});
it('card shows limits with checked date and official link', () => {
  render(<CardScreen speciesKey="swhiting" limitsChanged={false} onClose={() => {}} />);
  expect(screen.getByText(/^Legal length \d+ cm · Bag \d+/)).toBeInTheDocument();
  expect(screen.getByText(/^Last checked \d{1,2} [A-Z][a-z]{2} 2026$/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Official NSW limits' })).toHaveAttribute('href', NSW_LIMITS_URL);
});
it('card warns when limits may have changed', () => {
  render(<CardScreen speciesKey="swhiting" limitsChanged onClose={() => {}} />);
  expect(screen.getByText(/^NSW limits may have changed since \d{1,2} [A-Z][a-z]{2} 2026\. Check the official page\.$/)).toBeInTheDocument();
});
it('card puts bait before lure', () => {
  render(<CardScreen speciesKey="ybream" limitsChanged={false} onClose={() => {}} />);
  const headings = screen.getAllByRole('heading').map(h => h.textContent);
  expect(headings.indexOf('Bait rig')).toBeLessThan(headings.indexOf('Try a lure'));
});
it('nearestSpot picks the closest within 1 km', () => {
  const a = { lon: 151.13, lat: -34.07, props: { id: 'a' } as any }, b = { lon: 151.135, lat: -34.07, props: { id: 'b' } as any };
  expect(nearestSpot([a, b], 151.134, -34.07)?.id).toBe('b');
  expect(nearestSpot([a, b], 151.2, -34.07)).toBeNull();
});
it('checked point with no nearby spot shows No records nearby', () => {
  render(<SpotSheet place={{ kind: 'point', lat: -34.2, lon: 151.3, zone: null, nearSpot: null }} loadConditions={okConditions} onClose={() => {}} />);
  expect(screen.getByText('No records nearby')).toBeInTheDocument();
});
it('Getting started shows the kit total and both knots', () => {
  render(<StartScreen onClose={() => {}} />);
  expect(screen.getByText(/^About \$\d+–\$\d+ in total$/)).toBeInTheDocument();
  for (const k of KNOTS) expect(screen.getByRole('heading', { name: k.name })).toBeInTheDocument();
});
```

- [ ] **Step 2:** Run `npx vitest run src/`. Expected: new tests FAIL. (Add `@testing-library/user-event` as a dev dependency.)
- [ ] **Step 3:** Implement. `MapView.checkHere` queries rendered `spots` features in a pixel box covering 1 km at the current zoom, and passes `nearestSpot(...)` as `nearSpot`. `SpotSheet` shows `FishRecorded` with `place.spot.fish` or `place.nearSpot?.fish`. `App` reads `limitsChanged` from `meta.json`, and stores the last `meta.json` in `localStorage` so it's still there offline (this also fixes the Phase 1 deferred minor).
- [ ] **Step 4:** Run `npm test && npm run typecheck && npm run build`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: species cards, fish recorded here, getting started screen"`

---

### Task 8: Sydney Harbour eating advice

**Files:**
- Create: `src/zones/eatingAdvice.ts`, `src/spot/EatingBanner.tsx`
- Modify: `src/spot/SpotSheet.tsx`
- Test: `src/zones/eatingAdvice.test.ts`, `src/spot/EatingBanner.test.tsx`

**Interfaces:**
- Produces: `eatingAdvice(lat: number, lon: number): 'west' | 'east' | null`, and `<EatingBanner area="west" | "east" />` with the exact copy from Global Constraints.

Polygons are hand-drawn over Port Jackson waters (all of Port Jackson and its tributaries), split at the Harbour Bridge meridian 151.2108°E:
- `west` covers the Parramatta and Lane Cove rivers and the harbour west of the bridge.
- `east` covers the harbour east of the bridge to the heads, including Middle Harbour to Roseville Bridge.
- Neither includes ocean beaches outside the heads.

Use 15–30 vertices each, and point-in-polygon with ray casting (no turf in the app bundle).

- [ ] **Step 1: Write the failing tests**

```ts
it.each([
  ['Parramatta River at Rydalmere', -33.815, 151.03, 'west'],
  ['Lane Cove River', -33.83, 151.16, 'west'],
  ['Balmain', -33.855, 151.18, 'west'],
  ['Circular Quay', -33.859, 151.212, 'east'],
  ['Rose Bay', -33.868, 151.265, 'east'],
  ['Middle Harbour, Spit Bridge', -33.803, 151.245, 'east'],
  ['Manly ocean beach', -33.797, 151.288, null],
  ['Bondi', -33.891, 151.277, null],
  ['Lilli Pilli', -34.0735, 151.153, null],
  ['Botany Bay', -33.98, 151.19, null],
])('%s → %s', (_n, lat, lon, want) => expect(eatingAdvice(lat, lon)).toBe(want));
```
```tsx
it('zone and eating advice both show', async () => {
  render(<SpotSheet place={spot({ zone: 'restricted', zoneName: 'North Harbour Aquatic Reserve', zoneSource: 'nsw-dpi' }, -33.80, 151.275)} loadConditions={okConditions} onClose={() => {}} />);
  const banners = screen.getAllByText(/North Harbour Aquatic Reserve|Eat only small amounts/);
  expect(banners[0]).toHaveTextContent('North Harbour Aquatic Reserve');
  expect(screen.getByRole('link', { name: 'Official eating advice' })).toBeInTheDocument();
});
```

- [ ] **Step 2:** Run `npx vitest run src/zones src/spot`. Expected: FAIL.
- [ ] **Step 3:** Draw the polygons (check the vertices against the map at zoom 13 in the smoke harness) and implement.
- [ ] **Step 4:** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: Sydney Harbour eating advice banners"`

---

### Task 9: Yash's content review, deploy, acceptance

**Files:**
- Create: `docs/acceptance/phase-2.md`
- Modify: `src/species/cards.ts`, `src/start/*` (review edits)

- [ ] **Step 1:** Publish every card, the kit list, the knots and the licence text into a new "Phase 2 content" tab of the design doc, for Yash to read and comment on.
- [ ] **Step 2:** Apply his edits. Re-run `npm test`. Expected: PASS. Commit: `git commit -m "content: Yash's review edits"`
- [ ] **Step 3:** Run "Build map data", then deploy. Expected: green. The sanity gate passes (Lilli Pilli lists ybream), and `meta.json` has `limitsChanged: false`.
- [ ] **Step 4 (on Yash's iPhone):** at Lilli Pilli and Blakehurst, the spots list fish recorded with month strips. Tapping Yellowfin bream opens its card. The limits match the official page today. Getting started shows the kit total and the knots. A spot in Sydney Harbour west of the bridge shows the "Don't eat" banner, and one east of the bridge shows the "Eat only small amounts" banner. In flight mode, a card and Getting started still open.
- [ ] **Step 5:** Record the results in `docs/acceptance/phase-2.md` and commit.
