# Phase 4: Catch Log Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A catch log on Yash's phone: trips (blank days included), fish with length, kept or released and bait, conditions saved automatically, PBs and every length per species, bag warnings, "what's working", catches on the map, weight estimates, and backup/restore through Files.

**Architecture:** Pure record logic (`src/log/*.ts`) sits under a small IndexedDB store; a `LogProvider` context loads everything into memory once and exposes actions, so screens stay synchronous. Deletions are tombstones and every record carries `updatedAt`, so a restore merges by id (newest wins) and never doubles. Conditions are a snapshot per trip start and per catch: time of day and moon are computed on the phone; sea and weather come from Open-Meteo for the exact hour, now or later when back online.

**Tech Stack:** React 19, TypeScript, Vitest (jsdom), `idb` (IndexedDB wrapper), `fake-indexeddb` (tests only), SunCalc, Open-Meteo, MapLibre.

**Spec:** Claude Docs design doc "Fishing App — Design" (https://claude.ai/artifact/CTpbJv8cd4vc1139kxk1xW), main tab, section "Phase 4: Catch log" (approved by Yash 2 Dec 2026).

## Global Constraints

- $0 running cost; works offline; everything stays on the phone. No accounts, no keys.
- No photos in this version; records keep room for one later (no field needed now; the store must accept new optional fields).
- Kept and released fish both count towards PBs. Only kept fish count towards the bag. Unmeasured fish are logged but can't be a PB.
- Lengths in cm, tip of the nose to the end of the tail; blue swimmer crab is "Shell width".
- "Today" is the Sydney calendar day (`Australia/Sydney`).
- Trip auto-closes 3 hours after its last activity (start or last catch), or when a trip starts at another place. One trip is one place.
- "Near" a spot only within 2 km; otherwise "Unnamed place". Place names can be edited.
- What's working shows for a species once it has at least 3 catches.
- Backup reminder: no backup in 14 days (counted from the first entry if never backed up), or 10 new fish since the last backup.
- Restore: merge by id, newest `updatedAt` wins, tombstones included; restoring twice changes nothing.
- Past conditions: Open-Meteo returns up to 92 past days; older gaps stay empty.
- Copy rules as the guides: sentences under 25 words; never "safe" or "guarantee". Bag and length warnings link to the official NSW limits page.

## Review Focus

1. Logging with no signal, then coming back online: the catch saves at once, and its sea and weather fill in later (Task 5 `backfill` test).
2. A trip left open overnight: next morning's first fish starts a new trip; last night's trip ended at its last catch (Task 2 `staleEnd` tests).
3. Restoring the same backup twice, or a backup older than an edit made since: nothing doubles and the newer edit stays (Task 1 `mergeLog` tests).
4. Deleting a fish that was a PB: the next longest becomes the PB (Task 3 `personalBests` test).
5. A fish typed under "Other" with different capitals ("Old wife", "old wife"): one species, one PB (Task 3 test).

---

### Task 1: Log records and storage

**Files:**
- Create: `src/log/types.ts`, `src/log/store.ts`
- Modify: `package.json` (add `idb` dependency, `fake-indexeddb` dev dependency), `src/test/setup.ts` (`import 'fake-indexeddb/auto'`)
- Test: `src/log/store.test.ts`

**Interfaces:**
- Produces (`types.ts`):
  ```ts
  export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';
  export interface SeaWeather { tide: 'rising' | 'falling' | null; tideM: number | null; windKmh: number; windDirDeg: number; seaTempC: number | null; weatherCode: number }
  export interface Snapshot { at: number; timeOfDay: TimeOfDay; moon: string; weather: SeaWeather | null } // at: unix s
  export interface Place { name: string; spotId?: string; lat: number; lon: number }
  export interface Trip { id: string; place: Place; start: number; end: number | null; startConditions: Snapshot; updatedAt: number; deleted?: true }
  export type CatchBait = BaitKey | 'lure';
  export interface Catch { id: string; tripId: string; at: number; species: string; otherName?: string; lengthCm: number | null; kept: boolean; bait: CatchBait; note?: string; conditions: Snapshot; updatedAt: number; deleted?: true }
  export interface LogData { trips: Trip[]; catches: Catch[] }
  ```
  `species` is a catalogue key or `'other'` (then `otherName` is set). `start`, `end`, `at` are unix seconds; `updatedAt` is ms.
- Produces (`store.ts`): `interface LogStore { load(): Promise<LogData>; putTrip(t: Trip): Promise<void>; putCatch(c: Catch): Promise<void> }`; `idbStore(name = 'fishing-log'): LogStore` (object stores `trips` and `catches`, keyPath `id`, version 1); `memoryStore(initial?: LogData): LogStore`; `visible(d: LogData): LogData` (drops tombstones); `mergeLog(current: LogData, incoming: LogData): LogData` (only the records to write).

- [ ] **Step 1: Write the failing tests** in `store.test.ts`:
  - `idb store saves and loads trips and catches` → put one trip and one catch into `idbStore('t1')`, `load()` returns them deep-equal.
  - `a put with the same id replaces the record` → put catch, put same id with `lengthCm: 41`, load has one catch with 41.
  - `visible drops deleted records` → `visible({ trips: [t, {...t2, deleted: true}], catches: [] }).trips` equals `[t]`.
  - `mergeLog adds new records and newer edits only` → current has catch A `updatedAt: 200`; incoming has A `updatedAt: 100` and B → result `{ trips: [], catches: [B] }`; incoming A `updatedAt: 300` → result includes A@300.
  - `merging the same backup twice writes nothing the second time` → apply `mergeLog` result to current, then `mergeLog(merged, incoming)` → `{ trips: [], catches: [] }`.
  - `a tombstone beats an older live copy` → current A deleted `updatedAt: 300`, incoming A live `updatedAt: 100` → nothing written.
- [ ] **Step 2: Run** `npx vitest run src/log/store.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement** with `openDB` from `idb`; `memoryStore` keeps two Maps.
- [ ] **Step 4: Run** `npx vitest run src/log/store.test.ts` → PASS.
- [ ] **Step 5: Commit** `feat: catch log records and on-phone storage`.

### Task 2: Trips and places

**Files:**
- Create: `src/log/trips.ts`
- Test: `src/log/trips.test.ts`

**Interfaces:**
- Consumes: Task 1 types; `nearestSpot`, `SpotCandidate` (`src/map/nearSpot.ts`); `SelectedPlace`.
- Produces: `TRIP_IDLE_S = 3 * 3600`; `lastActivity(trip: Trip, catches: Catch[]): number`; `staleEnd(trip: Trip, catches: Catch[], now: number): number | null` (null while open and active; else the time it ended: its `end`, or its last activity once idle); `openTrip(d: LogData, now: number): Trip | null` (the one trip still open and active); `samePlace(a: Place, b: Place): boolean` (same `spotId`, or both without one and within 100 m); `placeFromSelected(p: SelectedPlace): Place`; `placeFromPosition(lat: number, lon: number, candidates: SpotCandidate[]): Place`; `spotTitle(s: SpotProps): string` (moved out of `SpotSheet.tsx` so both use it); `sydneyDay(unix: number): string` (`YYYY-MM-DD`).

- [ ] **Step 1: Write the failing tests:**
  - `a trip is open until 3 hours after its last activity` → trip start `T`, catch at `T+2h`: `openTrip` at `T+4h59m` is the trip; at `T+5h01m` it's null, and `staleEnd` is `T+2h`.
  - `a trip with no fish ends 3 hours after it started` → `staleEnd(trip, [], T+3h+1)` = `T`.
  - `a closed trip keeps its end` → `end: T+1h` → `staleEnd` = `T+1h`.
  - `a spot place takes the spot's name` → `placeFromSelected({ kind: 'spot', spot: { id: 's1', name: 'Wallys Wharf', … } })` = `{ name: 'Wallys Wharf', spotId: 's1', lat, lon }`; an unnamed jetty gets `spotTitle`'s label.
  - `a tapped point is near its spot or unnamed` → `nearSpot` named "Wallys Wharf" → `'near Wallys Wharf'`; `nearSpot: null` → `'Unnamed place'`.
  - `a phone position is near a spot only within 2 km` → candidate 1.5 km away → `'near X'`; 2.5 km → `'Unnamed place'`.
  - `sydney day follows Sydney midnight` → `2026-12-05T13:30Z` → `'2026-12-06'`.
- [ ] **Step 2: Run** `npx vitest run src/log/trips.test.ts` → FAIL.
- [ ] **Step 3: Implement.** `sydneyDay` uses `Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney' })`. Move `spotTitle` from `SpotSheet.tsx` (its title logic) and import it there.
- [ ] **Step 4: Run** `npx vitest run src/log src/spot` → PASS.
- [ ] **Step 5: Commit** `feat: trip and place rules for the catch log`.

### Task 3: Records, bag and what's working

**Files:**
- Create: `src/log/records.ts`
- Test: `src/log/records.test.ts`

**Interfaces:**
- Consumes: Task 1 types; `limitFor`, `Limit` (`src/species/limits.ts`); `speciesByKey`; `sydneyDay`.
- Produces:
  - `speciesId(c: Catch): string` (`c.species`, or `'other:' + otherName.trim().toLowerCase()`); `speciesName(id: string, d: LogData): string` (catalogue name, or the first typed spelling).
  - `personalBests(d: LogData): Map<string, Catch>` (longest measured, the earlier one wins a tie); `lengths(d: LogData, id: string): Catch[]` (every catch of that species, newest first).
  - `GROUP_LABELS: Record<string, string>` = `{ 'bream-tarwhine': 'bream and tarwhine', whiting: 'whiting', trevallies: 'trevallies', leatherjackets: 'leatherjackets', mullet: 'mullet', squid: 'squid', flathead: 'flathead (not dusky)', 'flounder-sole': 'flounder' }`; unshared limits use the species name in lower case.
  - `bagToday(d: LogData, now: number): { label: string; kept: number; bag: number }[]` (groups with kept fish today only).
  - `saveMessages(d: LogData, c: Catch): string[]` (called with `c` not yet in `d`), exact copy:
    - kept and under legal length: `Under the ${legal} cm legal length. It must go back.`
    - kept and over `maxLengthCm`: `Over the ${max} cm maximum. It must go back.`
    - kept and the group's count reaches the bag: `That’s today’s bag limit: ${bag} ${label}. Any more must go back.`
    - kept and over it: `Over today’s bag limit of ${bag} ${label}. This one must go back.`
    - new PB: `New PB: ${len} cm, beats ${prev} cm` ; first measured of a species: `First PB: ${len} cm`
  - `whatsWorking(d: LogData, id: string): { total: number; tide: Count[]; timeOfDay: Count[]; bait: Count[]; place: Count[] } | null` (null under 3 catches; `Count = { label: string; n: number }`, highest first; tide counts skip unknown); `spotHistory(d: LogData): { place: string; trips: number; withFish: number }[]` (most trips first).

- [ ] **Step 1: Write the failing tests:**
  - `PB is the longest measured fish, kept or released` → 41 kept, 52 released, unmeasured → PB 52.
  - `deleting the PB fish hands PB to the next longest` → 52 deleted (tombstone) → PB 41.
  - `typed species group by name, any capitals` → `'Old wife'` 30, `'old wife'` 34 → one id, PB 34, name `'Old wife'`.
  - `lengths lists every catch newest first`.
  - `only kept fish today count towards the bag, shared limits together` → kept bsflat ×4 today + released bsflat + kept bsflat yesterday → `{ label: 'flathead (not dusky)', kept: 4, bag: 10 }`.
  - `undersize kept fish must go back; released say nothing` → dflat 30 kept → `['Under the 36 cm legal length. It must go back.']`; released → `[]`.
  - `over the dusky maximum` → dflat 72 kept → includes `'Over the 70 cm maximum. It must go back.'`.
  - `the 5th kept kingfish reaches the bag; the 6th is over` → exact copy with `5 yellowtail kingfish`.
  - `new PB and first PB messages` → previous 41 then 52 → `'New PB: 52 cm, beats 41 cm'`; first ever 41 → `'First PB: 41 cm'`; a shorter fish → no PB line.
  - `what's working needs 3 catches` → 2 catches → null; 3 → counts, e.g. tide `[{ label: 'rising', n: 2 }, { label: 'falling', n: 1 }]`.
  - `spot history counts blank trips` → 3 trips at Wallys Wharf, 1 with fish → `{ place: 'Wallys Wharf', trips: 3, withFish: 1 }`.
- [ ] **Step 2: Run** `npx vitest run src/log/records.test.ts` → FAIL.
- [ ] **Step 3: Implement** in `records.ts`; tombstones never count (use `visible`).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: PBs, lengths, bag count, warnings and what's working`.

### Task 4: Weight estimates

**Files:**
- Create: `src/log/weights.ts`, `docs/content/phase-4-weights.md` (one row per species: a, b, source URL, checked date)
- Test: `src/log/weights.test.ts`

**Interfaces:**
- Produces: `LENGTH_WEIGHT: Record<string, { a: number; b: number; source: string }>` (total length in cm → grams, `W = a·L^b`); `weightText(species: string, lengthCm: number | null): string | null` → under 1 kg in grams rounded to 10 g (`'≈ 680 g'`), 1 kg and over in kg to one decimal (`'≈ 1.4 kg'`); null without a figure or a length.

- [ ] **Step 1: Research.** For each of the 21 species, open its FishBase (fish) or SeaLifeBase (squid, crab) summary page and copy the length–weight a and b for total length in cm. Flounder uses *Pseudorhombus arsius*; leatherjackets use *Meuschenia trachylepis*. Leave out any species with no published figure. Record each in the sources file.
- [ ] **Step 2: Write the failing tests:** `every figure has a source and sane values` (0 < a < 1, 2.5 < b < 3.5, source https); `weight text rounds by size` → with a test-only figure `{ a: 0.01, b: 3 }`: 40 cm → `'≈ 640 g'`, 60 cm → `'≈ 2.2 kg'`; `no figure or no length gives nothing`.
- [ ] **Step 3: Run** `npx vitest run src/log/weights.test.ts` → FAIL.
- [ ] **Step 4: Implement** `weights.ts` (export `weightFrom(fig, lengthCm)` for the test-only figure).
- [ ] **Step 5: Run** → PASS. **Commit** `feat: weight estimates from published length–weight figures`.

### Task 5: Conditions snapshots

**Files:**
- Create: `src/log/snapshot.ts`
- Modify: `src/conditions/openMeteo.ts` (`findSeaPoint` gains an optional `range`)
- Test: `src/log/snapshot.test.ts`

**Interfaces:**
- Consumes: `findSeaPoint`, `tideCorrection`, `moonInfo`, SunCalc `getTimes`.
- Produces: `findSeaPoint(lat, lon, fetchImpl, range?: { start: string; end: string })` (with `range`: `&start_date=…&end_date=…&timezone=GMT` instead of `&forecast_days=7&timezone=auto`); `timeOfDay(lat: number, lon: number, at: number): TimeOfDay` (within 1 h of sunrise → dawn, of sunset → dusk, otherwise night between sunset and sunrise, else day); `localSnapshot(lat: number, lon: number, at: number): Snapshot` (`weather: null`); `fetchSeaWeather(lat: number, lon: number, at: number, fetchImpl?: typeof fetch): Promise<SeaWeather>` (forecast API `hourly=wind_speed_10m,wind_direction_10m,weather_code&wind_speed_unit=kmh&timezone=GMT&timeformat=unixtime&start_date&end_date` = the UTC dates of `at − 3 h` and `at + 3 h`; marine through `findSeaPoint` with the same range; the row for `floor(at/3600)*3600`; tide height interpolated and shifted by the tide correction; direction from the next hour, like `tideDirection`); `MAX_PAST_DAYS = 92`; `backfill(d: LogData, put: { trip(t: Trip): Promise<void>; catch(c: Catch): Promise<void> }, now: number, fetchImpl?: typeof fetch): Promise<number>` (fills `weather` where null and `at` is within 92 days; returns how many it filled; one failure doesn't stop the rest; filled records get a new `updatedAt`).

- [ ] **Step 1: Write the failing tests** (fake `fetch` returning fixed hourly JSON, like `openMeteo.test.ts`):
  - `time of day at Sydney dawn, noon, dusk and midnight` → 5 Dec 2026 05:30, 12:00, 20:00, 00:30 local → `dawn, day, dusk, night`.
  - `local snapshot has moon and time of day but no weather`.
  - `sea and weather for the exact hour` → fake data with wind 12 km/h at the catch hour and sea level rising → `{ windKmh: 12, tide: 'rising', … }`; the request URLs contain `start_date=2026-12-04` and `end_date=2026-12-05` for an `at` of 4 Dec 23:00 UTC.
  - `backfill fills missing weather once back online` → two catches with `weather: null`, fetch succeeds → returns 2 and each put has weather.
  - `backfill skips catches older than 92 days and keeps going after a failure` → one 100-day-old catch, one failing fetch, one good → returns 1.
- [ ] **Step 2: Run** `npx vitest run src/log/snapshot.test.ts src/conditions` → FAIL (new tests only).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS (old conditions tests still pass).
- [ ] **Step 5: Commit** `feat: conditions snapshots for trips and catches, filled in later when offline`.

### Task 6: Log state, trips on the spot sheet, and logging a fish

**Files:**
- Create: `src/log/LogContext.tsx`, `src/log/LogFishSheet.tsx`, `src/log/TripBar.tsx`
- Modify: `src/spot/SpotSheet.tsx` (renders `TripBar`), `src/main.tsx` (wraps `App` in `LogProvider`), `src/styles.css`
- Test: `src/log/LogContext.test.tsx`, `src/log/LogFishSheet.test.tsx`, `src/log/TripBar.test.tsx`

**Interfaces:**
- Consumes: Tasks 1–5.
- Produces:
  ```ts
  export interface LogApi {
    data: LogData;            // visible records only
    ready: boolean;
    openTrip(now?: number): Trip | null;
    startTrip(place: Place, now?: number): Promise<Trip>;          // ends any open trip elsewhere at `now`
    endTrip(id: string, now?: number): Promise<void>;
    logCatch(input: CatchInput, place: Place, now?: number): Promise<string[]>; // saveMessages; starts a trip at `place` if none is open there
    updateCatch(c: Catch): Promise<void>;
    deleteCatch(id: string): Promise<void>;
    renameTrip(id: string, name: string): Promise<void>;
    deleteTrip(id: string): Promise<void>;                         // tombstones its catches too
    applyRecords(records: LogData): Promise<void>;                 // writes merged records, then reloads; used by restore (Task 8)
  }
  export type CatchInput = Pick<Catch, 'species' | 'otherName' | 'lengthCm' | 'kept' | 'bait' | 'note'>;
  export function LogProvider(props: { store?: LogStore; fetchImpl?: typeof fetch; children: ReactNode }): JSX.Element;
  export function useLog(): LogApi; // outside a provider: empty data, actions throw
  ```
  The provider loads the store once, writes stale trip ends on load, runs `backfill` on load and on the window `online` event, calls `navigator.storage?.persist?.()` once, and snapshots with `localSnapshot` then `fetchSeaWeather` (failures leave `weather: null`).
  - `TripBar({ place }: { place: SelectedPlace })`: no open trip here → button `Start fishing`; open here → `Fishing here since 5:40 am · 2 fish`, buttons `Log a fish` and `Done`; open elsewhere → `Start fishing` still shown (starting moves the trip).
  - `LogFishSheet({ place, onClose }: { place: Place; onClose(): void })`: species `<select>` (recent first, up to 5; then all 21 by name; then `Other…` revealing a name field), length field labelled `Length (cm)` or `Shell width (cm)` for `bscrab` with hint `Legal length 36 cm`, `Kept`/`Released` radio buttons, bait chips (the species' guide baits first, then the rest of `BAITS`, then `Lure`), note field, `Save`. After saving, the messages show in a `role="status"` list with `Official NSW limits` linked when a limit message is shown, plus `Done`.

- [ ] **Step 1: Write the failing tests** (use `memoryStore`, a fake fetch, fixed `now`):
  - `LogContext`: `logging a fish with no trip starts one at that place`; `starting at another spot ends the open trip`; `a trip idle for 3 hours is closed on load`; `deleting a trip removes its fish`; `conditions fill in when the online event fires` (first fetch rejects, then resolves).
  - `TripBar`: `Start fishing starts a trip here`; `an open trip shows since-time, fish count, Log a fish and Done`.
  - `LogFishSheet`: `saving an undersize kept flathead shows the must-go-back message and the limits link`; `Other reveals a name field and saves the typed name`; `crab asks for shell width`; `guide baits come first` (dflat → first chips `Whitebait`, `Peeled prawn`, `Live poddy mullet`); `unmeasured fish save with no length`.
- [ ] **Step 2: Run** `npx vitest run src/log src/spot` → FAIL.
- [ ] **Step 3: Implement** and add `TripBar` under the Forecast/Directions buttons in `SpotSheet`.
- [ ] **Step 4: Run** `npx vitest run` → PASS (all suites).
- [ ] **Step 5: Commit** `feat: start trips and log fish from a spot`.

### Task 7: The Log screen and PBs on guides

**Files:**
- Create: `src/log/LogScreen.tsx`
- Modify: `src/App.tsx` (a `Log` button on the map opens it; it closes Recent/Getting started like they close each other), `src/species/CardScreen.tsx` (PB line), `src/styles.css` (`.log-sheet` joins the full-height sheets rule)
- Test: `src/log/LogScreen.test.tsx`, `src/species/CardScreen.test.tsx`, `src/styles.test.ts`

**Interfaces:**
- Consumes: `useLog`, Task 3 functions, `weightText`, `formatTime`, `dayDate`.
- Produces: `LogScreen({ onClose, onOpenCard, onLogFish }: { onClose(): void; onOpenCard(key: string): void; onLogFish(): void })` with a tab `radiogroup` (`Trips`, `My fish`, `Today`, `What's working`) and a `Log a fish` button.
  - Trips: `Wallys Wharf · Sat 6 Dec · 5:40–8:15 am`, a conditions line (`Rising tide · 12 km/h NE · Full moon`), each fish `Dusky flathead 41 cm kept`; a blank trip says `No fish`; `Rename` and `Delete` per trip, `Edit`/`Delete` per fish (edit reopens `LogFishSheet` with the values).
  - My fish: per species `Dusky flathead · 7 caught`, `PB 52 cm · Lilli Pilli · 14 Dec · released · ≈ 1.4 kg`, then every length newest first with `under 36 cm` notes. Tapping a catalogue species opens its guide.
  - Today: `Flathead (not dusky) 4 of 10`, link `Official NSW limits`, or `No fish kept today`.
  - What's working: per species with 3+ catches, lines `Tide: rising 5, falling 2`, `Time: dawn 4, dusk 2, day 1`, `Bait: prawn 4, lure 3`, `Spot: Wallys Wharf 5, Lilli Pilli 2`; then `Spots: Wallys Wharf 3 of 5 trips with fish`. With nothing yet: `Log 3 of a fish to see what’s working for it.`
  - `CardScreen`: under the limits box, `Your PB: 52 cm · Lilli Pilli · 14 Dec`, only when a PB exists.

- [ ] **Step 1: Write the failing tests** for each tab's lines above using a provider seeded with `memoryStore`, `CardScreen shows your PB only when you have one`, and `styles.test.ts` covering `.log-sheet` in the safe-area rule.
- [ ] **Step 2: Run** `npx vitest run src/log src/species src/styles.test.ts` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run` → PASS; render a preview of each tab (the `.superpowers/prev` way) and look at it.
- [ ] **Step 5: Commit** `feat: Log screen with trips, PBs, today's bag and what's working`.

### Task 8: Backup and restore

**Files:**
- Create: `src/log/backup.ts`
- Modify: `src/log/LogScreen.tsx` (`Back up`, `Restore`, reminder banner)
- Test: `src/log/backup.test.ts`, `src/log/LogScreen.test.tsx`

**Interfaces:**
- Produces: `BACKUP_KIND = 'fishing-app-catch-log'`, `BACKUP_VERSION = 1`; `backupFile(d: LogData, now: number): File` (`fishing-log-2026-12-06.json`, JSON `{ kind, version, exportedAt, trips, catches }` including tombstones); `parseBackup(text: string): LogData` (throws `Error('This isn’t a catch log backup.')` for wrong kind or bad JSON, `Error('This backup is from a newer version of the app.')` for a higher version); `saveBackup(file: File): Promise<'shared' | 'downloaded'>` (`navigator.share({ files })` when `navigator.canShare({ files })`, otherwise an `<a download>` click); `backupDue(d: LogData, last: { at: number; fishCount: number } | null, now: number): boolean`; `readLastBackup()` / `writeLastBackup(v)` in `localStorage` key `fishing.log.backup.v1`.
  - The reminder banner: `Back up your log: it only lives on this phone.` with a `Back up` button. Restore result: `Restored: 3 trips and 7 fish added or updated.` or the error text.

- [ ] **Step 1: Write the failing tests:** `a backup round-trips through parseBackup`; `wrong file and newer version give plain errors`; `backup is due after 14 days or 10 new fish, counted from the first entry when never backed up` (13 days → false, 14 → true; 9 new fish → false, 10 → true); `restoring the same file twice adds nothing the second time` (LogScreen with `memoryStore`, upload via the file input twice, second message says `0 trips and 0 fish`).
- [ ] **Step 2: Run** `npx vitest run src/log` → FAIL.
- [ ] **Step 3: Implement.** Restore = `parseBackup` → `mergeLog(current, incoming)` → `applyRecords`.
- [ ] **Step 4: Run** `npx vitest run` → PASS.
- [ ] **Step 5: Commit** `feat: back up and restore the catch log through Files`.

### Task 9: Your catches on the map, and logging from anywhere

**Files:**
- Create: `src/log/markers.ts`
- Modify: `src/map/layers.ts` (`myCatchesLayers()`), `src/map/MapView.tsx` (`catches` prop, GeoJSON source `my-catches`), `src/App.tsx` (passes markers; `onLogFish` from the Log screen uses the open trip's place, or the phone's position named by `placeFromPosition` with spots from `map.querySourceFeatures('spots', { sourceLayer: 'spots' })`)
- Test: `src/log/markers.test.ts`, `src/map/layers.test.ts`

**Interfaces:**
- Produces: `catchMarkers(d: LogData): FeatureCollection<Point, { name: string; fish: number; pb: boolean }>` (one feature per place: same `spotId`, or within 100 m; `fish` counts all catches there; `pb` true if any species' PB was caught there; places with only blank trips appear with `fish: 0`); `myCatchesLayers(): [CircleLayerSpecification, SymbolLayerSpecification]` (circle `my-catches`, radius 10, fill `#35c3f0`, stroke `#f2b84b` width 3 when `pb` else `#ffffff` width 1.5; symbol `my-catches-count`, `text-field` `['to-string', ['get', 'fish']]`, `text-font` `['Noto Sans Bold']`, size 12). `MapViewProps.catches?: FeatureCollection` updates the source with `setData`.

- [ ] **Step 1: Write the failing tests:** `markers group catches by place and flag PB places`; `a blank trip's place shows 0 fish`; `deleted fish don't count`; `layers read the my-catches source with a gold stroke for PBs`.
- [ ] **Step 2: Run** `npx vitest run src/log/markers.test.ts src/map` → FAIL.
- [ ] **Step 3: Implement.** If geolocation is refused when logging from the Log screen with no open trip, show `Choose your spot on the map, then tap Start fishing.`
- [ ] **Step 4: Run** `npx vitest run` and `npm run build` → PASS.
- [ ] **Step 5: Commit** `feat: your catches on the map`.

### Task 10: Ship

**Files:**
- Create: `docs/acceptance/phase-4.md` (the spec's four checks, results left for the phone)

- [ ] **Step 1:** `npx vitest run` and `npm run build` → green.
- [ ] **Step 2:** Merge `phase-4` to `main`, push, and confirm the Pages deploy run is green.
- [ ] **Step 3:** Commit the acceptance doc `docs: Phase 4 acceptance checklist`; Yash runs the phone checks.
