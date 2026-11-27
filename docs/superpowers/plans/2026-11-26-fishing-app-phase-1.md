# Fishing App — Phase 1 (Map and Spots) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An iPhone home-screen web app that shows fishing spots across Australia on a map, warns about no-take and restricted marine zones, and shows tides, wind, swell, moon/bite times, sea temperature and rain for any spot. All at $0 a month.

**Architecture:** A monthly GitHub Actions job turns OpenStreetMap, NSW DPI marine protected areas and CAPAD 2024 Marine into two PMTiles files (`spots.pmtiles`, `zones.pmtiles`). Spot zone status and the nearest parking and toilets are worked out ahead of time and stored on each spot. A React + TypeScript PWA on GitHub Pages draws them with MapLibre over OpenFreeMap (street) or ArcGIS World Imagery (satellite), with an optional Geoscience Australia depth overlay. The app fetches live conditions from Open-Meteo. The last 10 spots viewed are saved on the phone so they stay readable without signal.

**Tech Stack:** Vite, React 18, TypeScript, Vitest + @testing-library/react (jsdom), maplibre-gl, pmtiles, suncalc, vite-plugin-pwa (Workbox). Pipeline: Node 20 + tsx, @turf/turf, geojson-rbush, kdbush + geokdbush, osmium-tool, tippecanoe (felt).

**Spec:** Fishing App — Design, https://claude.ai/artifact/CTpbJv8cd4vc1139kxk1xW (Phase 1 of its "Build phases").

**Not in this plan:** Phase 2 (fish recorded by month, species cards, Getting started, NSW bag/size limits) and Phase 3 (catch log) get their own plans after Phase 1 is tested at Blakehurst and Lilli Pilli.

**Deferred from Phase 1, with the reason (Yash has been told):**
- Rock platforms as a spot type: OpenStreetMap doesn't tag them reliably.
- Artificial reefs and FADs: each state publishes these differently. They move to Phase 4.
- Lifejacket-zone rules: there's no dataset to load. They're compiled by hand in Phase 4.

## Global Constraints

- Running cost $0. No paid API, no card entered anywhere.
- Hosting: GitHub Pages at `https://<yash-github-user>.github.io/fishing-app/`. Vite `base` is `/fishing-app/`.
- Target: iPhone Safari, installed via Add to Home Screen. `display: standalone`. Layout works at 375 px wide.
- One user. No accounts, no analytics. The only data leaving the phone is coordinates sent to Open-Meteo, ArcGIS and Geoscience Australia tile requests.
- Units: metres for heights and distances, km/h for wind, °C, mm. Times are shown in the spot's local time (Open-Meteo `utc_offset_seconds`).
- The app never says a place is safe or OK to fish. With no zone found, it shows no zone banner at all.
- Tides are labelled exactly: `Modelled tide, not for navigation`.
- Attribution shown in the map's attribution control: `© OpenStreetMap contributors`, `OpenFreeMap`, `Esri, Maxar, Earthstar Geographics` (satellite only), `Weather: Open-Meteo.com (CC BY 4.0)`, `Zones: NSW DPI, CAPAD 2024 (CC BY 4.0)`, `Depth: © Geoscience Australia (CC BY 4.0)`.
- The ArcGIS key is a build-time env var `VITE_ARCGIS_KEY` (GitHub Actions secret `ARCGIS_KEY`). In the ArcGIS dashboard it's restricted to referrer `https://<yash-github-user>.github.io/*`.

## Review Focus

1. **Spot up an estuary where the marine model has no sea cell** (e.g. Blakehurst, Georges River). Expected: tide and swell come from the nearest open-water point, with the label `Tide and swell from open water {d} km away`. Never a blank or a crash. Test: Task 7 `findSeaPoint picks nearest non-null candidate` and `returns null when all candidates are null`.
2. **A protected-area polygon with a zone type the classifier doesn't recognise** (other states' CAPAD wording). Expected: treated as `restricted`, never as allowed. Test: Task 3 `unknown zone type is restricted`.
3. **No signal at the spot.** Expected: the app shell opens, recent spots are listed, and the last-viewed spot shows its saved conditions labelled `Saved {time}`. Test: Task 9 `SpotSheet shows saved conditions when offline`.
4. **Location permission denied on the iPhone.** Expected: the map opens on Sydney (`-33.87, 151.21`, zoom 10) with the message `Location is off. Showing Sydney.` Test: Task 6 `initialView falls back to Sydney when geolocation fails`.
5. **Spot with no name in OpenStreetMap.** Expected: the title is the type label (e.g. `Jetty / pier`) and the subtitle is the coordinates to 4 decimals. Test: Task 8 `unnamed spot uses type label and coordinates`.

## Shared types (defined in Task 2 and Task 3, used everywhere)

```ts
// src/shared/types.ts (imported by app and pipeline)
export type SpotType = 'jetty' | 'breakwall' | 'beach' | 'boat_ramp' | 'lake' | 'fishing_spot';
export type ZoneStatus = 'no-take' | 'restricted' | 'allowed-with-rules' | 'none';
export type ZoneSource = 'nsw-dpi' | 'capad';
export interface SpotProps {
  id: string;            // OSM id with type prefix: "n123", "w456", "r789"
  type: SpotType;
  name?: string;
  zone: ZoneStatus;      // worst zone the spot sits inside
  zoneName?: string;
  zoneSource?: ZoneSource;
  nearNoTake?: string;   // name of a no-take zone within 100 m, when zone !== 'no-take'
  parkingM?: number;     // metres to nearest amenity=parking within 500 m, rounded to 10
  toiletsM?: number;     // same for amenity=toilets
}
export interface ZoneProps { name: string; status: Exclude<ZoneStatus, 'none'>; zoneType: string; source: ZoneSource; }
```

---

### Task 1: Project skeleton, installable PWA, deploy to GitHub Pages

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/shared/types.ts`, `src/config.ts`, `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/apple-touch-icon.png`, `.github/workflows/deploy.yml`, `vitest.config.ts`, `src/test/setup.ts`
- Test: `src/App.test.tsx`

**Interfaces:**
- Produces: `src/config.ts` exports `BASE = import.meta.env.BASE_URL`, `DATA_URL = new URL(BASE + 'data/', location.origin).href`, `SYDNEY = { lat: -33.87, lon: 151.21, zoom: 10 }`, `ARCGIS_KEY = import.meta.env.VITE_ARCGIS_KEY ?? ''`. `src/shared/types.ts` as in "Shared types". npm scripts `dev`, `build`, `test` (`vitest run`), `typecheck` (`tsc --noEmit`).

**Before this task, Yash (with steps from Claude):** creates an empty public repo `fishing-app` on GitHub. He sets Settings → Pages → Source to "GitHub Actions". He creates an ArcGIS Location Platform account and an API key with the privilege "Basemaps → Static basemap tiles", restricted to referrer `https://<user>.github.io/*`, and adds it as repo secret `ARCGIS_KEY`. Claude attaches the repo with push access.

- [ ] **Step 1: Write the failing test** `src/App.test.tsx`

```tsx
it('renders the app title for screen readers', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Fishing spots' })).toBeInTheDocument();
});
```
(MapView is mocked in `src/test/setup.ts`: `vi.mock('./map/MapView', () => ({ MapView: () => <div data-testid="map" /> }))`. MapLibre needs WebGL, which jsdom lacks.)

- [ ] **Step 2:** Run `npx vitest run src/App.test.tsx`. Expected: FAIL, `App` not found.
- [ ] **Step 3:** Scaffold with `npm create vite@latest . -- --template react-ts`. Add vitest, jsdom, @testing-library/react, @testing-library/jest-dom and vite-plugin-pwa. `App` renders a visually hidden `<h1>Fishing spots</h1>`. In `vite.config.ts`, set `base: '/fishing-app/'`. Configure `VitePWA({ registerType: 'autoUpdate', manifest: { name: 'Fishing Spots', short_name: 'Fishing', display: 'standalone', background_color: '#0b2530', theme_color: '#0b2530', start_url: '/fishing-app/', icons: [192, 512 png] } })`. `index.html` gets `<meta name="apple-mobile-web-app-capable" content="yes">`, `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` and `<link rel="apple-touch-icon" href="/fishing-app/icons/apple-touch-icon.png">`. Icons: a simple fish glyph on #0b2530, generated with a small sharp script and committed as PNGs.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npm run build`. Expected: all pass, and `dist/manifest.webmanifest` exists.
- [ ] **Step 5:** Write `.github/workflows/deploy.yml`. It triggers on push to `main`, `workflow_dispatch`, and `workflow_run` of "Build map data" completed. Job steps: checkout → setup-node 20 → `npm ci` → `npm test` → `npm run build` with `VITE_ARCGIS_KEY: ${{ secrets.ARCGIS_KEY }}` → `gh release download data-latest -p '*.pmtiles' -p 'meta.json' -D dist/data || echo "no data yet"` (env `GH_TOKEN`) → `actions/upload-pages-artifact` (path `dist`) → `actions/deploy-pages`. Permissions: `pages: write`, `id-token: write`, `contents: read`.
- [ ] **Step 6:** Commit and push. Expected: the Actions run is green, and `https://<user>.github.io/fishing-app/` shows a blank page with the title. On the iPhone, Safari → Share → Add to Home Screen opens it full screen with the fish icon.

```bash
git add -A && git commit -m "feat: installable PWA skeleton deployed to GitHub Pages"
```

---

### Task 2: Classify OpenStreetMap features into spots

**Files:**
- Create: `pipeline/classify.ts`, `pipeline/geometry.ts`
- Test: `pipeline/classify.test.ts`, `pipeline/geometry.test.ts`

**Interfaces:**
- Consumes: `SpotType` from `src/shared/types.ts`.
- Produces: `classifyOsm(tags: Record<string, string>, areaM2?: number): SpotType | null`, `isAmenity(tags): 'parking' | 'toilets' | null`, `representativePoint(geom: Geometry): [lon: number, lat: number]`, `SPOT_LABEL: Record<SpotType, string>` (exported from `src/shared/labels.ts` so the app shares it).

Tag rules (first match wins):

| Tags | SpotType |
| --- | --- |
| `man_made=pier` | jetty |
| `man_made=breakwater` or `man_made=groyne` | breakwall |
| `natural=beach` | beach |
| `leisure=slipway` | boat_ramp |
| `leisure=fishing` | fishing_spot |
| `natural=water` and `water` in (`lake`, `reservoir`) and has `name` and `areaM2 >= 50000` | lake |

`SPOT_LABEL`: jetty `Jetty / pier`, breakwall `Breakwall / groyne`, beach `Beach`, boat_ramp `Boat ramp`, lake `Lake / dam`, fishing_spot `Fishing spot`.

- [ ] **Step 1: Write the failing tests**

```ts
it('maps a pier to jetty', () => expect(classifyOsm({ man_made: 'pier' })).toBe('jetty'));
it('maps groyne to breakwall', () => expect(classifyOsm({ man_made: 'groyne' })).toBe('breakwall'));
it('keeps a named reservoir of 6 ha', () => expect(classifyOsm({ natural: 'water', water: 'reservoir', name: 'Lake Parramatta' }, 60000)).toBe('lake'));
it('drops an unnamed pond', () => expect(classifyOsm({ natural: 'water', water: 'pond' }, 90000)).toBeNull());
it('drops a small named lake', () => expect(classifyOsm({ natural: 'water', water: 'lake', name: 'Duck Pond' }, 4000)).toBeNull());
it('ignores unrelated tags', () => expect(classifyOsm({ highway: 'residential' })).toBeNull());
it('finds amenities', () => { expect(isAmenity({ amenity: 'parking' })).toBe('parking'); expect(isAmenity({ amenity: 'toilets' })).toBe('toilets'); });
it('uses the midpoint of a line', () => {
  const [lon, lat] = representativePoint({ type: 'LineString', coordinates: [[151.0, -34.0], [151.002, -34.0]] });
  expect(lon).toBeCloseTo(151.001, 4); expect(lat).toBeCloseTo(-34.0, 4);
});
it('puts a polygon point inside the polygon', () => {
  const poly = { type: 'Polygon', coordinates: [[[0,0],[4,0],[4,1],[1,1],[1,4],[0,4],[0,0]]] } as const; // L-shape
  expect(booleanPointInPolygon(representativePoint(poly), poly)).toBe(true);
});
```

- [ ] **Step 2:** Run `npx vitest run pipeline/`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement. `representativePoint`: Point → itself. LineString/MultiLineString → `turf.along` at half of `turf.length`. Polygon/MultiPolygon → `turf.pointOnFeature`, not centroid, so L-shaped beaches stay inside.
- [ ] **Step 4:** Run `npx vitest run pipeline/`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(pipeline): classify OSM features into spot types"`

---

### Task 3: Classify marine zones

**Files:**
- Create: `pipeline/zones.ts`
- Test: `pipeline/zones.test.ts`

**Interfaces:**
- Produces: `zoneStatus(zoneType: string | undefined, iucn: string | undefined): Exclude<ZoneStatus, 'none'>`, `worstZone(a: ZoneStatus, b: ZoneStatus): ZoneStatus` (order `no-take` > `restricted` > `allowed-with-rules` > `none`), `toZoneProps(feature, source: ZoneSource): ZoneProps`.

Rules, checked in order against `ZONE_TYPE` (case-insensitive):
1. `/sanctuary|national park zone|marine national park|no[- ]take|green zone|preservation|scientific reference/` → `no-take`
2. `/restrictions apply|special purpose|aquatic reserve|fish habitat|research|recreational use zone|restricted/` → `restricted`
3. `/general use|habitat protection|multiple use|conservation park|buffer/` → `allowed-with-rules`
4. No `ZONE_TYPE` match and `IUCN` in `IA`, `IB`, `II` → `no-take`
5. Anything else → `restricted` (Review Focus 2)

- [ ] **Step 1: Write the failing tests**

```ts
it('NSW sanctuary zone is no-take', () => expect(zoneStatus('Sanctuary Zone (IUCN II)', 'II')).toBe('no-take'));
it('NSW aquatic reserve sanctuary is no-take', () => expect(zoneStatus('Aquatic Reserve (Sanctuary) (IUCN II)', 'II')).toBe('no-take'));
it('plain aquatic reserve is restricted', () => expect(zoneStatus('Aquatic Reserve (IUCN IV)', 'IV')).toBe('restricted'));
it('HPZ with restrictions is restricted', () => expect(zoneStatus('Habitat Protection Zone (Restrictions Apply) (IUCN IV)', 'IV')).toBe('restricted'));
it('habitat protection zone allows fishing with rules', () => expect(zoneStatus('Habitat Protection Zone (IUCN IV)', 'IV')).toBe('allowed-with-rules'));
it('general use zone allows fishing with rules', () => expect(zoneStatus('General Use Zone (IUCN VI)', 'VI')).toBe('allowed-with-rules'));
it('Commonwealth national park zone is no-take', () => expect(zoneStatus('National Park Zone (IUCN II)', 'II')).toBe('no-take'));
it('IUCN II with no zone type is no-take', () => expect(zoneStatus(undefined, 'II')).toBe('no-take'));
it('unknown zone type is restricted', () => expect(zoneStatus('Zone X (IUCN V)', 'V')).toBe('restricted'));
it('worstZone prefers no-take', () => expect(worstZone('allowed-with-rules', 'no-take')).toBe('no-take'));
```

- [ ] **Step 2:** Run `npx vitest run pipeline/zones.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement as specified.
- [ ] **Step 4:** Run it again. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(pipeline): classify marine protected zones (unknown = restricted)"`

---

### Task 4: Annotate spots with zones and amenities, write GeoJSONSeq

**Files:**
- Create: `pipeline/annotate.ts`, `pipeline/build-spots.ts`, `pipeline/build-zones.ts`, `pipeline/fixtures/osm-sample.geojsonseq`, `pipeline/fixtures/zones-sample.geojson`
- Test: `pipeline/annotate.test.ts`, `pipeline/build.test.ts`

**Interfaces:**
- Consumes: `classifyOsm`, `isAmenity`, `representativePoint` (Task 2); `zoneStatus`, `worstZone`, `toZoneProps` (Task 3).
- Produces: `annotateSpot(point: [number, number], zones: ZoneIndex, amenities: AmenityIndex): Pick<SpotProps, 'zone'|'zoneName'|'zoneSource'|'nearNoTake'|'parkingM'|'toiletsM'>`. `buildZoneIndex(features: Feature<Polygon|MultiPolygon, ZoneProps>[]): ZoneIndex` (geojson-rbush). `buildAmenityIndex(points: {lon,lat,kind}[]): AmenityIndex` (kdbush + geokdbush). CLI: `tsx pipeline/build-spots.ts <osm.geojsonseq> <zones.geojson> <out-spots.geojsonseq>`, `tsx pipeline/build-zones.ts <nsw.geojson> <capad.geojson> <out-zones.geojson>`.

Rules: a spot inside several zones gets the worst one. `nearNoTake` is set when the spot isn't inside a no-take zone but is within 100 m of one (`turf.pointToPolygonDistance`, metres). Amenity distances only count within 500 m and are rounded to 10 m. `build-zones` takes all NSW DPI features with `source: 'nsw-dpi'`, plus CAPAD features where `STATE !== 'NSW'` with `source: 'capad'`. Spot ids come from osmium's `@type`/`@id` (`node`→`n`, `way`→`w`, `relation`→`r`).

Fixture: `zones-sample.geojson` holds a 60 m-deep polygon off Little Turriel Point with `NAME: 'Shiprock Aquatic Reserve'`, `ZONE_TYPE: 'Aquatic Reserve (Sanctuary) (IUCN II)'`, `IUCN: 'II'`, `STATE: 'NSW'`. `osm-sample.geojsonseq` holds one pier inside it, one pier 80 m outside it, one unnamed jetty, one parking node 120 m from the second pier, and one pond to be dropped.

- [ ] **Step 1: Write the failing tests**

```ts
it('pier inside Shiprock is no-take', () => {
  const a = annotateSpot(PIER_INSIDE, zones, amenities);
  expect(a).toMatchObject({ zone: 'no-take', zoneName: 'Shiprock Aquatic Reserve', zoneSource: 'nsw-dpi' });
});
it('pier 80 m outside is flagged near no-take', () => {
  expect(annotateSpot(PIER_OUTSIDE, zones, amenities)).toMatchObject({ zone: 'none', nearNoTake: 'Shiprock Aquatic Reserve', parkingM: 120 });
});
it('no amenity within 500 m leaves distances unset', () => {
  expect(annotateSpot(FAR_POINT, zones, amenities).parkingM).toBeUndefined();
});
it('build-spots writes only classified spots with ids', async () => {
  const out = await runBuildSpots('pipeline/fixtures/osm-sample.geojsonseq', 'pipeline/fixtures/zones-sample.geojson');
  expect(out.map(f => f.properties.type).sort()).toEqual(['jetty', 'jetty', 'jetty']);
  expect(out.every(f => /^[nwr]\d+$/.test(f.properties.id))).toBe(true);
  expect(out.every(f => f.geometry.type === 'Point')).toBe(true);
});
```

- [ ] **Step 2:** Run `npx vitest run pipeline/`. Expected: new tests FAIL.
- [ ] **Step 3:** Implement. `build-spots` streams the input line by line with `readline`, because the Australia file is large. First pass collects amenities, second pass emits spots.
- [ ] **Step 4:** Run `npx vitest run pipeline/`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(pipeline): annotate spots with zone status and nearby parking/toilets"`

---

### Task 5: Monthly data job → PMTiles on a release

**Files:**
- Create: `pipeline/run.sh`, `pipeline/fetch-nsw-zones.ts`, `.github/workflows/data.yml`
- Test: `pipeline/fetch-nsw-zones.test.ts` (paging logic with a mocked `fetch`)

**Interfaces:**
- Consumes: CLIs from Task 4.
- Produces: release `data-latest` with assets `meta.json`, `spots.pmtiles` (layer `spots`, z5–z14, `-r1 --drop-densest-as-needed` below z10) and `zones.pmtiles` (layer `zones`, z4–z14, `--coalesce-densest-as-needed`). Task 1's deploy workflow copies them to `dist/data/`.

Sources (fixed; CAPAD switched to the paged FeatureServer query during review):
- OSM: `https://download.geofabrik.de/australia-oceania/australia-latest.osm.pbf`
- NSW zones: `https://spatial.industry.nsw.gov.au/arcgis/rest/services/PUBLIC/Marine_Protected_Areas/MapServer/0/query?where=1%3D1&outFields=NAME,TYPE_ABBR,ZONE_TYPE,IUCN,STATE&outSR=4326&f=geojson&resultOffset={o}&resultRecordCount=1000`, paged until a page returns fewer than 1000 features.
- CAPAD 2024 Marine: `https://fed.dcceew.gov.au/api/download/v1/items/0b6e7b6c48a64a3a82c225fa48aee13d/geojson?layers=1`

`run.sh` steps: download pbf → `osmium tags-filter australia-latest.osm.pbf nwr/man_made=pier,breakwater,groyne nwr/natural=beach,water nwr/leisure=slipway,fishing nwr/amenity=parking,toilets -o filtered.osm.pbf` → `osmium export filtered.osm.pbf -f geojsonseq -a type,id -o osm.geojsonseq` → `tsx pipeline/fetch-nsw-zones.ts nsw.geojson` → `curl -fL -o capad.geojson <CAPAD URL>` → `build-zones` → `build-spots` → `tippecanoe` for both files. It also writes `meta.json` as `{"builtAt": "<ISO date>"}`. It ends with a sanity gate: fail if `spots.geojsonseq` has fewer than 5 000 lines, or if `zones.geojson` has no feature named `Shiprock Aquatic Reserve` with status `no-take`.

- [ ] **Step 1: Write the failing test** `fetch-nsw-zones.test.ts`

```ts
it('pages until a short page', async () => {
  const pages = [1000, 1000, 37];
  const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ type: 'FeatureCollection', features: Array(pages.shift()).fill(F) }) }));
  const fc = await fetchNswZones(fetchMock as any);
  expect(fc.features).toHaveLength(2037);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});
it('throws on an HTTP error', async () => {
  await expect(fetchNswZones(vi.fn(async () => ({ ok: false, status: 503 })) as any)).rejects.toThrow('503');
});
```

- [ ] **Step 2:** Run `npx vitest run pipeline/fetch-nsw-zones.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `fetchNswZones(fetchImpl = fetch): Promise<FeatureCollection>` and `run.sh`. `data.yml` runs monthly on `schedule: cron '0 15 1 * *'` (15:00 UTC on the 1st) and on `workflow_dispatch`, on `ubuntu-latest`. Steps: `apt-get install osmium-tool`, build tippecanoe from `https://github.com/felt/tippecanoe` (`make -j && sudo make install`), `npm ci`, `bash pipeline/run.sh`, then `gh release upload data-latest meta.json spots.pmtiles zones.pmtiles --clobber`. The release is created on first run with `gh release create data-latest --title "Map data" --notes "Rebuilt monthly"` if it doesn't exist. Permissions: `contents: write`.
- [ ] **Step 4:** Run `npx vitest run pipeline/`. Expected: PASS. Then push and trigger "Build map data" manually. Expected: green run, release assets present, `spots.pmtiles` between 5 and 200 MB.
- [ ] **Step 5:** After deploy, run `curl -sI -H 'Range: bytes=0-16383' https://<user>.github.io/fishing-app/data/spots.pmtiles`. Expected: `HTTP/2 206`. (If not 206, stop and report: the fallback is Cloudflare Pages, which is a design change.)
- [ ] **Step 6:** Commit: `git commit -m "feat(pipeline): monthly job builds spots and zones PMTiles"`

---

### Task 6: Map screen

**Files:**
- Create: `src/map/MapView.tsx`, `src/map/layers.ts`, `src/map/initialView.ts`, `src/map/BasemapSwitcher.tsx`
- Modify: `src/App.tsx`
- Test: `src/map/layers.test.ts`, `src/map/initialView.test.ts`

**Interfaces:**
- Consumes: `DATA_URL`, `SYDNEY`, `ARCGIS_KEY` (Task 1); `SpotProps`, `ZoneProps`.
- Produces: `MapView` props `{ basemap: 'street' | 'satellite'; showDepth: boolean; onSelect(place: SelectedPlace): void; onReady(map: maplibregl.Map): void }`. `type SelectedPlace = { kind: 'spot'; lon: number; lat: number; spot: SpotProps } | { kind: 'point'; lon: number; lat: number; zone: ZoneProps | null }`. `initialView(getPosition: () => Promise<{lat:number; lon:number}>): Promise<{ lat; lon; zoom; message?: string }>`. `spotLayer()`, `zoneLayers()`, `satelliteSource(key)`, `depthSource()` return MapLibre spec objects.

Decisions:
- Street style `https://tiles.openfreemap.org/styles/liberty`. Satellite is a raster source `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${key}`, tileSize 256, maxzoom 19, added under the spot layers. The switcher toggles visibility.
- Depth is a raster WMS source `https://services.ga.gov.au/gis/services/Bathymetry_Topography/MapServer/WMSServer?service=WMS&request=GetMap&version=1.3.0&layers=Australian_Bathymetry_and_Topography&styles=&crs=EPSG:3857&bbox={bbox-epsg-3857}&width=256&height=256&format=image/png&transparent=true`, opacity 0.6.
- PMTiles: `maplibregl.addProtocol('pmtiles', new Protocol().tile)`. Sources are `pmtiles://${DATA_URL}spots.pmtiles` and `zones.pmtiles`.
- Zone fill colours: no-take `#d7263d` at opacity 0.35, restricted `#f4a259` at 0.3, allowed-with-rules `#3a86ff` at 0.15. The outline is the same colour at width 1.5.
- Spot circles: radius 6 (z≥12) or 4 (below z12), coloured by type (jetty `#0077b6`, breakwall `#6c757d`, beach `#e9c46a`, boat_ramp `#2a9d8f`, lake `#4361ee`, fishing_spot `#e76f51`), with a white 1.5 px stroke. A spot whose `zone` is `no-take` gets a red stroke `#d7263d`, 3 px.
- Tapping a spot calls `onSelect({ kind: 'spot', … })`. A floating **Check here** button calls `onSelect({ kind: 'point', lon, lat, zone })` for the map centre, where `zone` is the worst of `map.queryRenderedFeatures(centrePixel, { layers: ['zones-fill'] })`.
- Geolocation uses MapLibre `GeolocateControl` (`trackUserLocation: false`). The initial view uses `initialView` with a 5 s timeout.

- [ ] **Step 1: Write the failing tests**

```ts
it('initialView uses the phone location at zoom 13', async () => {
  expect(await initialView(async () => ({ lat: -34.06, lon: 151.13 }))).toEqual({ lat: -34.06, lon: 151.13, zoom: 13 });
});
it('initialView falls back to Sydney when geolocation fails', async () => {
  expect(await initialView(async () => { throw new Error('denied'); })).toEqual({ lat: -33.87, lon: 151.21, zoom: 10, message: 'Location is off. Showing Sydney.' });
});
it('zone fill colour maps each status', () => {
  const fill = zoneLayers().find(l => l.id === 'zones-fill')!;
  expect(JSON.stringify(fill.paint)).toContain('#d7263d');
  expect(JSON.stringify(fill.paint)).toContain('#f4a259');
});
it('no-take spots get a red stroke', () => {
  expect(JSON.stringify(spotLayer().paint)).toMatch(/no-take.*#d7263d/);
});
it('satellite source carries the key', () => {
  expect(satelliteSource('abc').tiles[0]).toContain('token=abc');
});
```

- [ ] **Step 2:** Run `npx vitest run src/map/`. Expected: FAIL.
- [ ] **Step 3:** Implement as decided. `App` holds `basemap`, `showDepth` and `selected` state, and shows `message` from `initialView` as a 4 s toast.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npm run build`. Expected: PASS. Then `npm run dev` with real PMTiles copied to `public/data/`. Expected: pins around Port Hacking, Shiprock shaded red, and satellite and depth toggles working.
- [ ] **Step 5:** Commit: `git commit -m "feat: map with spots, marine zones, satellite and depth layers"`

---

### Task 7: Live conditions (tides, swell, wind, rain, sea temperature, moon and bite times)

**Files:**
- Create: `src/conditions/openMeteo.ts`, `src/conditions/tides.ts`, `src/conditions/solunar.ts`, `src/conditions/format.ts`, `src/conditions/types.ts`
- Test: `src/conditions/openMeteo.test.ts`, `src/conditions/tides.test.ts`, `src/conditions/solunar.test.ts`, `src/conditions/format.test.ts`

**Interfaces:**
- Produces:

```ts
export interface TideExtreme { time: number; heightM: number; kind: 'high' | 'low' }   // unix seconds
export interface Period { start: number; end: number }                                 // unix seconds
export interface HourRow { time: number; windKmh: number; gustKmh: number; windDirDeg: number; waveM: number | null; swellM: number | null; swellPeriodS: number | null; swellDirDeg: number | null; seaTempC: number | null; rainMm: number }
export interface Conditions {
  fetchedAt: number; utcOffsetSec: number;
  seaPoint: { lat: number; lon: number; distanceKm: number } | null;   // null = no sea data within ~25 km
  tides: TideExtreme[]; hours: HourRow[]; rainLast72hMm: number;
  moon: { phase: string; illuminationPct: number };
  solunar: { majors: Period[]; minors: Period[] };
}
export function fetchConditions(lat: number, lon: number, fetchImpl?: typeof fetch, now?: Date): Promise<Conditions>;
export function findSeaPoint(lat: number, lon: number, fetchImpl: typeof fetch): Promise<{ lat; lon; distanceKm; marine: MarineResponse } | null>;
export function findTideExtremes(times: number[], heights: (number | null)[]): TideExtreme[];
export function solunarPeriods(day: Date, lat: number, lon: number): { majors: Period[]; minors: Period[] };
export function moonInfo(at: Date): { phase: string; illuminationPct: number };
export function phaseLabel(phase: number): string;                       // 0..1 from SunCalc
export function formatTime(unix: number, utcOffsetSec: number): string;   // "6:42 am"
export function compass(deg: number): string;                               // 16-point, e.g. "SSE"
```

Requests:
- Weather: `https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&hourly=temperature_2m,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m&wind_speed_unit=kmh&past_days=3&forecast_days=7&timezone=auto&timeformat=unixtime`
- Marine (one call, 33 points), in this order: the spot itself, then rings at 2, 5, 11 and 22 km (`turf.destination`), each ring at bearings 0, 45, 90 … 315. So candidate 1 is 2 km north, candidate 3 is 2 km east and candidate 9 is 5 km north. Comma-separated `latitude=` and `longitude=` lists, with `hourly=sea_level_height_msl,wave_height,swell_wave_height,swell_wave_period,swell_wave_direction,sea_surface_temperature&forecast_days=7&timezone=auto&timeformat=unixtime`. The response is an array in request order.

Algorithms:
- `findSeaPoint`: among candidates whose `sea_level_height_msl` has at least 24 non-null values, pick the one with the smallest great-circle distance to the spot. If there are none, return `null`.
- `findTideExtremes`: for each index `i` with non-null `h[i-1]`, `h[i]`, `h[i+1]`, where `h[i]` is a strict local max (or min) of the three, fit a parabola through the three points. `time = t[i] + 3600 * 0.5 * (h[i-1] - h[i+1]) / (h[i-1] - 2h[i] + h[i+1])`. Height is the parabola value at that time, rounded to 0.01 m.
- `solunarPeriods`: sample `SunCalc.getMoonPosition` altitude every 5 min across the local day. The moon's highest altitude (overhead) and lowest (underfoot) are the centres of the 2 h majors. `SunCalc.getMoonTimes` rise and set are the centres of the 1 h minors. A missing rise or set is skipped.
- `moonInfo`: `phaseLabel(SunCalc.getMoonIllumination(at).phase)`, illumination `Math.round(fraction * 100)`. `phaseLabel(phase: number)` uses 8 equal buckets centred on 0, 0.125 … 0.875, labelled `New moon`, `Waxing crescent`, `First quarter`, `Waxing gibbous`, `Full moon`, `Waning gibbous`, `Last quarter`, `Waning crescent`.
- `rainLast72hMm`: sum of `precipitation` for hours with `time < now`.

- [ ] **Step 1: Write the failing tests**

```ts
it('findTideExtremes finds a high and a low on a sine tide', () => {
  const t = Array.from({ length: 26 }, (_, i) => 1_700_000_000 + i * 3600);
  const h = t.map(x => Math.sin(((x - t[0]) / 3600) * (2 * Math.PI / 12.42)));
  const ex = findTideExtremes(t, h);
  expect(ex[0]).toMatchObject({ kind: 'high' }); expect(ex[0].heightM).toBeCloseTo(1, 1);
  expect(Math.abs(ex[0].time - (t[0] + 3.105 * 3600))).toBeLessThan(600);
  expect(ex[1]).toMatchObject({ kind: 'low' });
});
it('findTideExtremes skips gaps', () => {
  expect(findTideExtremes([0, 3600, 7200], [0.1, null, 0.2])).toEqual([]);
});
it('findSeaPoint picks nearest non-null candidate', async () => {
  const fetchMock = marineMock({ nonNullIndexes: [10, 3] }); // candidate 3 = 2 km east, candidate 10 = 5 km NE
  const p = await findSeaPoint(-33.99, 151.12, fetchMock);
  expect(p!.distanceKm).toBeLessThan(3);
});
it('findSeaPoint returns null when all candidates are null', async () => {
  expect(await findSeaPoint(-33.99, 151.12, marineMock({ nonNullIndexes: [] }))).toBeNull();
});
it('fetchConditions sums past rain only', async () => {
  const c = await fetchConditions(-34.07, 151.15, bothMock({ pastRainMm: [2, 3], futureRainMm: [10] }), new Date(NOW));
  expect(c.rainLast72hMm).toBe(5);
});
it('formatTime uses the spot offset', () => {
  expect(formatTime(Date.UTC(2026, 10, 27, 19, 42) / 1000, 39600)).toBe('6:42 am');
});
it('compass names SSE', () => expect(compass(157)).toBe('SSE'));
it('solunar gives two majors on a normal day in Sydney', () => {
  const s = solunarPeriods(new Date('2026-11-27T00:00:00+11:00'), -34.07, 151.15);
  expect(s.majors).toHaveLength(2);
  expect(s.majors.every(p => p.end - p.start === 7200)).toBe(true);
});
it('phaseLabel buckets', () => { expect(phaseLabel(0)).toBe('New moon'); expect(phaseLabel(0.98)).toBe('New moon'); expect(phaseLabel(0.25)).toBe('First quarter'); expect(phaseLabel(0.5)).toBe('Full moon'); });
```

- [ ] **Step 2:** Run `npx vitest run src/conditions/`. Expected: FAIL.
- [ ] **Step 3:** Implement per the signatures and algorithms above. `fetchConditions` runs weather and marine in parallel. If the weather call fails, it throws `ConditionsError('Could not load conditions')`. If no sea point is found, it returns `seaPoint: null`, `tides: []` and null marine fields.
- [ ] **Step 4:** Run `npx vitest run src/conditions/`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: live conditions with nearest-sea tides and solunar times"`

---

### Task 8: Spot detail sheet

**Files:**
- Create: `src/spot/SpotSheet.tsx`, `src/spot/ZoneBanner.tsx`, `src/spot/ConditionsPanel.tsx`, `src/shared/labels.ts` (if not already from Task 2)
- Modify: `src/App.tsx`
- Test: `src/spot/SpotSheet.test.tsx`, `src/spot/ZoneBanner.test.tsx`

**Interfaces:**
- Consumes: `SelectedPlace` (Task 6), `fetchConditions`, `formatTime`, `compass`, `Conditions` (Task 7), `SPOT_LABEL`.
- Produces: `<SpotSheet place={SelectedPlace} loadConditions={(lat, lon) => Promise<Conditions>} saved?: { conditions: Conditions; savedAt: number } onClose={() => void} />`. `<ZoneBanner status name source near? updated? />` (`updated`: ISO date string).

Exact copy:
- no-take: `No fishing here. {name} is a no-take area.` (red, role `alert`)
- near no-take: `Close to a no-take area ({name}). Check the boundary before you cast.` (amber)
- restricted: `Restricted area: {name}. Some fishing is banned here. Check the rules.` (amber)
- allowed-with-rules: `Inside {name}. Fishing is allowed, but marine park rules apply.` (blue)
- When source is `capad`, add the line `From national data. Confirm on your state fisheries website.`
- Every banner ends with `Zone map updated {Mon YYYY}`, from `builtAt` in `${DATA_URL}meta.json`. `App` fetches it once and passes it as the `updated` prop. If it's missing, the line is left out.
- When source is `nsw-dpi`, add the link `Official NSW rules` → `https://www.dpi.nsw.gov.au/fishing/marine-protected-areas`
- Title: `name`, or `SPOT_LABEL[type]` when unnamed. Subtitle: the type label, and when unnamed also `{lat.toFixed(4)}, {lon.toFixed(4)}`.
- Access line: `Parking {parkingM} m · Toilets {toiletsM} m`, leaving out whichever is unset. If both are unset: `No parking or toilets mapped nearby`.
- Conditions panel: next 4 tide extremes (`High 1.62 m · 6:42 am`); the line `Modelled tide, not for navigation`, plus `Tide and swell from open water {d} km away` when `distanceKm >= 1`; `No sea data nearby` when `seaPoint` is null. A wind row for now, +3 h and +6 h (`18 km/h SSE, gusts 27`). Swell `1.4 m SE @ 11 s`. `Sea {t} °C`. `Rain last 3 days {r} mm`. Moon phase and illumination. Bite times `Major 5:10–7:10 am, 5:35–7:35 pm · Minor 11:02–12:02 pm`.
- States: loading `Loading conditions…`; error `Couldn't load conditions. Check your signal and try again.` with a Retry button.

- [ ] **Step 1: Write the failing tests**

```tsx
it('no-take banner is an alert with the zone name', () => {
  render(<ZoneBanner status="no-take" name="Shiprock Aquatic Reserve" source="nsw-dpi" />);
  expect(screen.getByRole('alert')).toHaveTextContent('No fishing here. Shiprock Aquatic Reserve is a no-take area.');
  expect(screen.getByRole('link', { name: 'Official NSW rules' })).toHaveAttribute('href', 'https://www.dpi.nsw.gov.au/fishing/marine-protected-areas');
});
it('shows when the zone map was updated', () => {
  render(<ZoneBanner status="no-take" name="Shiprock Aquatic Reserve" source="nsw-dpi" updated="2026-12-01" />);
  expect(screen.getByText('Zone map updated Dec 2026')).toBeInTheDocument();
});
it('capad zones carry the confirm line', () => {
  render(<ZoneBanner status="restricted" name="Some Park" source="capad" />);
  expect(screen.getByText('From national data. Confirm on your state fisheries website.')).toBeInTheDocument();
});
it('no zone shows no banner and no "safe" wording', () => {
  render(<SpotSheet place={spot({ zone: 'none' })} loadConditions={okConditions} onClose={() => {}} />);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(document.body.textContent).not.toMatch(/safe|ok to fish/i);
});
it('unnamed spot uses type label and coordinates', () => {
  render(<SpotSheet place={spot({ name: undefined, type: 'jetty' }, -34.0712, 151.1534)} loadConditions={okConditions} onClose={() => {}} />);
  expect(screen.getByRole('heading', { name: 'Jetty / pier' })).toBeInTheDocument();
  expect(screen.getByText(/-34\.0712, 151\.1534/)).toBeInTheDocument();
});
it('shows the open-water distance when the sea point is far', async () => {
  render(<SpotSheet place={spot({})} loadConditions={async () => cond({ seaPoint: { lat: 0, lon: 0, distanceKm: 3.2 } })} onClose={() => {}} />);
  expect(await screen.findByText('Tide and swell from open water 3.2 km away')).toBeInTheDocument();
  expect(screen.getByText('Modelled tide, not for navigation')).toBeInTheDocument();
});
it('shows retry on error', async () => {
  render(<SpotSheet place={spot({})} loadConditions={async () => { throw new Error('x'); }} onClose={() => {}} />);
  expect(await screen.findByText("Couldn't load conditions. Check your signal and try again.")).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
});
```

- [ ] **Step 2:** Run `npx vitest run src/spot/`. Expected: FAIL.
- [ ] **Step 3:** Implement. The sheet is a bottom sheet covering up to 70% of the height, with an internal scroll and a close button labelled `Close`. A `point` place shows the title `Selected point` and its coordinates.
- [ ] **Step 4:** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: spot detail sheet with zone warnings, access and conditions"`

---

### Task 9: Works without signal (last viewed + recent spots)

**Files:**
- Create: `src/offline/recent.ts`, `src/offline/RecentList.tsx`, `src/offline/useOnline.ts`
- Modify: `src/App.tsx`, `src/spot/SpotSheet.tsx`, `vite.config.ts` (Workbox runtime caching)
- Test: `src/offline/recent.test.ts`, `src/spot/SpotSheet.offline.test.tsx`

**Interfaces:**
- Consumes: `SelectedPlace`, `Conditions`, `SpotSheet` (`saved` prop).
- Produces: `saveRecent(place: SelectedPlace, conditions: Conditions, now = Date.now()): void`, `loadRecent(): RecentEntry[]` (newest first, max 10, de-duplicated by spot id or by coordinates rounded to 4 dp), `type RecentEntry = { place: SelectedPlace; conditions: Conditions; savedAt: number }`. Storage key `fishing.recent.v1` in `localStorage`, read inside try/catch, falling back to `[]`. `useOnline(): boolean`.

Decisions: `SpotSheet` calls `saveRecent` after every successful load. When `useOnline()` is false, or the load fails and a saved entry exists for the place, it shows the saved conditions under the label `Saved {formatTime(savedAt)} · {day}`. Workbox runtime caching: OpenFreeMap style, glyphs, sprites and tiles (`/^https:\/\/tiles\.openfreemap\.org\//`) are CacheFirst, max 3000 entries, 30 days. ArcGIS imagery is CacheFirst, max 1500 entries, 14 days. The app shell is precached. PMTiles range requests and Open-Meteo calls are not cached by the service worker, because saved conditions cover them. The app shows the banner `No signal. Showing saved info.` while offline, and the Recent button opens `RecentList`.

- [ ] **Step 1: Write the failing tests**

```ts
it('keeps the newest 10 and de-duplicates by spot id', () => {
  for (let i = 0; i < 12; i++) saveRecent(spotPlace(`n${i % 11}`), COND, 1000 + i);
  const r = loadRecent();
  expect(r).toHaveLength(10); expect(r[0].savedAt).toBe(1011);
  expect(new Set(r.map(e => (e.place as any).spot.id)).size).toBe(10);
});
it('survives corrupt storage', () => { localStorage.setItem('fishing.recent.v1', '{bad'); expect(loadRecent()).toEqual([]); });
```
```tsx
it('SpotSheet shows saved conditions when offline', async () => {
  render(<SpotSheet place={spot({})} loadConditions={async () => { throw new Error('offline'); }} saved={{ conditions: COND, savedAt: 1_764_190_000_000 }} onClose={() => {}} />);
  expect(await screen.findByText(/^Saved /)).toBeInTheDocument();
  expect(screen.getByText('Modelled tide, not for navigation')).toBeInTheDocument();
});
```

- [ ] **Step 2:** Run `npx vitest run src/offline/ src/spot/`. Expected: FAIL.
- [ ] **Step 3:** Implement as decided.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npm run build`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: recent spots and saved conditions work without signal"`

---

### Task 10: Acceptance at Blakehurst and Lilli Pilli

**Files:**
- Create: `docs/acceptance/phase-1.md` (results table: check · expected · actual · pass/fail · date)

No code. Every check from the spec's "Test spots and how we know it works" that applies to Phase 1 is run against the deployed app.

- [ ] **Step 1:** Run "Build map data", then deploy. Expected: both green, and `/data/spots.pmtiles` returns 206 (Task 5 Step 5).
- [ ] **Step 2 (Lilli Pilli):** Open the map at `-34.0735, 151.1530`. Expected: Shiprock Aquatic Reserve is shaded red and its outline matches the [official map](https://www.dpi.nsw.gov.au/fishing/marine-protected-areas/aquatic-reserves/shiprock-aquatic-reserve) (about 60 m from shore off Little Turriel Point). Check here on the reserve shows the no-take alert. A spot within 100 m shows the near-no-take banner.
- [ ] **Step 3 (Blakehurst):** Open the map around `-33.99, 151.11`. Expected: pins for the public jetties, wharves and boat ramps along the Georges River foreshore. Record any obvious missing spots as OSM gaps, not app bugs.
- [ ] **Step 4 (tides):** For both spots, compare the next 4 high and low times against official predictions for the nearest station (Port Hacking / Botany Bay on the BOM tide tables). Record the differences. If they're consistently over 30 minutes, note it for a Phase 4 per-spot offset.
- [ ] **Step 5 (iPhone):** Yash installs from Safari to the home screen. Expected: it opens full screen. The location prompt appears; allowing it centres on him, and denying it shows `Location is off. Showing Sydney.` In flight mode, the app opens, Recent lists both spots, and each shows `Saved …` conditions.
- [ ] **Step 6 (cost):** Check the ArcGIS dashboard usage is inside the free tier, and that nothing paid is set up anywhere.
- [ ] **Step 7:** Commit the results: `git add docs/acceptance/phase-1.md && git commit -m "docs: phase 1 acceptance results"`
