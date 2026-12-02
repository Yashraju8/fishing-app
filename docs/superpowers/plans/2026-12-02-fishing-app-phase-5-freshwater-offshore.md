# Phase 5: Freshwater and Offshore Fish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eleven new fish guides, plus the freshwater rules the coastal fish never needed: seasons that depend on the water, "only 1 over" limits and pest fish, shown on guides, badges and the catch log.

**Architecture:** Rules stay data in `src/species/limits.ts`, with a new `src/species/seasons.ts` working out season dates (fixed days, or the NSW long weekends). The guide, badges and log read those helpers; no screen knows a fish's rules by name. Guides are data in `cards.ts`, copied from the approved "Phase 5 content" tab.

**Tech Stack:** Vite, React 19, TypeScript, Vitest (jsdom), the existing photo pipeline (`pipeline/photos.ts` on the Probe workflow, `pipeline/pick-photos.ts` locally).

**Spec:** Claude Docs design doc CTpbJv8cd4vc1139kxk1xW, main tab section "Phase 5: Freshwater and offshore fish" (approved 2 Dec 2026), and the "Phase 5 content" tab (guide drafts, approved 2 Dec 2026: "build it").

## Global Constraints

- Approach A: a warning says where a rule applies; the app never guesses river or dam.
- Season checks use the catch's own time, in Sydney time.
- June long weekend ends on the King's Birthday Monday (2nd Monday of June); October long weekend = Labour Day (1st Monday of October). Trout streams close the Tuesday after the June long weekend through the Friday before the October one, inclusive.
- Bass closure 1 May to 31 Aug (official tables).
- Freshwater fish link to `https://www.dpi.nsw.gov.au/fishing/recreational/fishing-rules-and-regs/freshwater-bag-and-size-limits`, checked 2026-12-02; saltwater fish keep the saltwater page and its 2026-11-28 date.
- "SEASON RULES" replaces "IN SEASON" while a season rule is in force; never both.
- Pest fish start on Kept; releasing one gives NSW's advice, not a "must".
- A fish kept during a season still counts in Today's bag.
- Photos from iNaturalist and Wikimedia Commons only. No live-finfish baits in freshwater guides.
- Card sentences stay under 25 words (existing test); split approved sentences rather than cut facts.

## Review Focus

1. A trout caught on the closure's first or last day, or the day after: inside, inside, outside.
2. An edited catch moved to another date: warnings follow the catch time, not today.
3. A catch with species `other` or no limit row: no season, pest or "only 1 over" logic runs.
4. A second bass over 35 cm on the same Sydney day, when the first was released: no warning (only kept fish count).
5. Today with only freshwater fish kept shows the freshwater link; mixed waters show both.

---

### Task 1: Season dates

**Files:** Create `src/species/seasons.ts`, `src/species/seasons.test.ts`

**Interfaces — Produces:**
- `type DayRule = { m: number; d: number } | 'june-lw-tue' | 'oct-lw-fri'`
- `interface Season { from: DayRule; to: DayRule; guide: string; warning: string; now: string }` — texts may hold `{dates}` ("15 Jun to 1 Oct 2027") and `{end}` ("1 Oct").
- `seasonDates(s: Season, year: number): { start: string; end: string }` — ISO dates.
- `seasonStatus(s: Season, unix: number): { inForce: boolean; start: string; end: string }` — the window in force, else the next one.
- `fillSeason(text: string, st: { start: string; end: string }): string`

- [ ] Tests: trout 2026 = 2026-06-09..2026-10-02, 2027 = 2027-06-15..2027-10-01; bass {5,1}..{8,31}; status on 2027-06-15 (in), 2027-10-01 (in), 2027-10-02 (out, next 2028), 2026-12-02 (out, next 2027); fill gives "15 Jun to 1 Oct 2027" and "1 Oct".
- [ ] Watch fail, implement with UTC date arithmetic and `sydneyDay` from `src/log/trips.ts`, pass, commit.

### Task 2: Rules for the new fish

**Files:** Modify `src/species/limits.ts`, `src/species/limits.test.ts`

**Interfaces — Produces** (on `Limit`): `fresh?: true`, `season?: Season`, `oneOver?: { cm: number; where?: string; warning: string }`, `pest?: { guide: string; released: string }`. Exports `NSW_FRESH_LIMITS_URL`, `FRESH_LIMITS_CHECKED = '2026-12-02'`, `limitsUrl(l)`, `checkedFor(l)`, `seasonNow(key, unix)` (the status when the fish has a season in force, else null). `limitText` appends "Only 1 over N cm[ where]".

- [ ] Tests: every new key has a row matching the design's rules table (bass, cod, gperch, rtrout, btrout, carp, redfin, tflat, mahi, bonito, morwong); tflat shares `flathead`; trout share `trout`; bass `bass-perch`; freshwater rows link the freshwater page; `limitText` for bass and mahi; `seasonNow('cod', 1 Oct 2027)` in force, `seasonNow('dflat', …)` null.
- [ ] Watch fail, implement, pass, commit.

### Task 3: Catalogue, baits, weights, search terms

**Files:** Modify `src/species/catalogue.ts`, `src/photos/baits.ts`, `src/log/weights.ts`, `pipeline/photos.ts`, their tests; create `pipeline/probe-taxa.ts`, `docs/content/phase-5-weights.md`.

Keys and ALA names: tflat *Platycephalus richardsoni*, mahi *Coryphaena hippurus*, bonito *Sarda australis*, morwong *Nemadactylus douglasii*, bass *Percalates novemaculeata* (confirm on ALA), cod *Maccullochella peelii*, gperch *Macquaria ambigua*, rtrout *Oncorhynchus mykiss*, btrout *Salmo trutta*, carp *Cyprinus carpio*, redfin *Perca fluviatilis*. Saltwater first, then freshwater, after `drummer`. Baits: earthworm, fwshrimp, fwyabby, grub, mudeye, corn. Weights: FishBase "Bayesian length-weight" per species.

- [ ] Tests: 32 species; every species (except squid, bscrab) has a weight; 17 baits. Probe script prints ALA record counts for the new queries; run it on the Probe workflow and fix any name with no records.
- [ ] Commit.

### Task 4: Guides

**Files:** Modify `src/species/cards.ts`, `src/species/cards.test.ts`

Eleven cards from the approved tab, in catalogue order. `bite` from each "Good times" line; carp, redfin, tflat, morwong `{ tide: [], time: [] }`. Offshore cards carry the boat caution; bonito also the rock caution.

- [ ] Tests: one card per species (existing), offshore cautions, cod caution-free but season-bearing, freshwater cards use only fresh baits. Existing completeness and sentence-length tests pass.
- [ ] Commit.

### Task 5: Guide screen and Getting started

**Files:** Modify `src/species/CardScreen.tsx`, `src/start/StartScreen.tsx`, their tests, `src/styles.css`.

- [ ] Tests: bass guide shows the season line; on 2027-06-20 trout guide shows "Closed now" with the end date; carp guide shows a "Pest fish" note; freshwater guide links the freshwater page with "Last checked 2 Dec 2026"; Getting started lists guides under "Saltwater" and "Freshwater".
- [ ] Commit.

### Task 6: Badges

**Files:** Modify `src/spot/FishRecorded.tsx`, `src/forecast/GoodTab.tsx`, `src/spot/SpotSheet.tsx`, tests.

`FishRecorded` gains `now?: number` (unix s). While `seasonNow` is in force the badge reads SEASON RULES (class `badge warn`), never IN SEASON.

- [ ] Tests for both screens; commit.

### Task 7: Log rules

**Files:** Modify `src/log/records.ts`, `src/log/LogFishSheet.tsx`, `src/log/LogScreen.tsx`, tests.

- `saveMessages`: season warning (kept, in force at `c.at`), "only 1 over" (kept, over cm, another kept same species same Sydney day over cm), pest advice (released).
- `GROUP_LABELS`: `bass-perch` "bass and estuary perch", `trout` "trout and salmon".
- `bagToday` rows carry `fresh?: true`; Today shows a link per water present (saltwater when none).
- LogFishSheet: pest fish start on Kept unless Yash changed it; picker optgroups "Saltwater fish" / "Freshwater fish"; result link uses the fish's page; link shows for any rule message.

- [ ] Tests for each, including the Review Focus cases; commit.

### Task 8: Photos

Run `pipeline/photos.ts` for the 17 new subjects on the Probe workflow (phase-5 branch), make contact sheets, pick by eye, write with `pick-photos.ts write`. Photos test coverage passes.

### Task 9: Ship

Sources doc `docs/content/phase-5-sources.md`, acceptance `docs/acceptance/phase-5.md`, full suite + build, self-review, merge to main, deploy, dispatch Build map data, confirm the new fish appear in the tiles.
