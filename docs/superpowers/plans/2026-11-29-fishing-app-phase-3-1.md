# Phase 3.1: Six More Guides and Better Photos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the six records-only fish (yellowtail kingfish, Australian salmon, trumpeter whiting, bluespotted flathead, flounder, rock blackfish) full guides, and replace weak photos with free-to-reuse ones from iNaturalist and Wikimedia Commons.

**Architecture:** The six become ordinary cards in `src/species/cards.ts`, so every screen that lists card fish (Fish recorded, Fish guides, Baits, Good times) picks them up with no new data path. Cards gain two optional parts (`outfit`, `caution`). The photo probe gains an iNaturalist search beside Commons; picks stay a by-eye step.

**Tech Stack:** Vite, React 19, TypeScript, Vitest, sharp (photo picker), GitHub Actions (photo probe, Pages deploy).

**Spec:** Claude Docs design doc "Fishing App — Design" (https://claude.ai/artifact/CTpbJv8cd4vc1139kxk1xW): section "Phase 3.1: six more guides and better photos", and the "Phase 3.1 content" tab (the guide wording, as Yash approves it).

## Global Constraints

- Card text: every sentence under 25 words; never "safe" or "guarantee" (existing `cards.test.ts` rules apply to the new fields too).
- Every card has ≥ 3 rig steps, ≥ 2 sources, at least one on `dpi.nsw.gov.au`, months 1–12, and a lure line.
- Card wording comes from the approved "Phase 3.1 content" tab, word for word. Changes Yash asks for in review go in the tab first.
- Photos: iNaturalist and Wikimedia Commons only; licence CC0, CC BY or CC BY-SA (any version) or public domain; never NC or ND. No Google Images, no Flickr.
- Every bundled photo has a credit, licence and source link in `src/photos/credits.json` and on the Photo credits screen.
- Don't add keys or secrets. iNaturalist's read API needs none.

## Review Focus

1. A spot whose records include one of the six: the fish name must be a button that opens its guide (previously plain text).
2. Good times for a fish with no tide or time preference (trumpeter whiting, flounder): the reason line reads "Any tide, any time" and the chart still draws.
3. A card with `outfit` or `caution` missing (all fifteen old cards): no empty "Outfit" row or empty box.
4. An iNaturalist photo whose own licence is NC, though the observation is CC BY: the photo licence decides, so it is skipped.
5. A spot with no card fish at all (empty fish list): Good times still shows the general "Any fish" chart.

---

### Task 1: Six new guides, their limits, and the Outfit and Caution parts

**Files:**
- Modify: `src/species/catalogue.ts` (drop `extra()` and `hasCard`; all 21 use `card()`)
- Modify: `src/species/limits.ts` (six rows)
- Modify: `src/species/cards.ts` (Card gains `outfit?`, `caution?`; new `src` entries; six cards)
- Modify: `src/species/CardScreen.tsx` (Outfit row, Caution box)
- Modify: `src/styles.css` (`.caution` box)
- Modify: `src/spot/FishRecorded.tsx` (always a button)
- Create: `docs/content/phase-3-1-sources.md` (claim-to-source table, Phase 2 format)
- Test: `src/species/catalogue.test.ts`, `cards.test.ts`, `limits.test.ts`, `CardScreen.test.tsx`, `src/spot/FishRecorded.test.tsx`, `src/forecast/GoodTab.test.tsx`, `src/spot/SpotSheet.test.tsx`

**Interfaces:**
- Produces: `SpeciesDef` without `hasCard`; `CARDS` has 21 entries in catalogue order; `NSW_LIMITS` has 21 rows; `Card.outfit?: string` (gear stronger than the kit, with a rough price) and `Card.caution?: string` (a warning shown under "Where to find it").

- [ ] **Step 1: Write the failing tests.**
  - `catalogue.test.ts`: `has 21 species, each with a guide, and unique keys` → `SPECIES` length 21 and `CARDS.map(c => c.key)` equals `SPECIES.map(s => s.key)` (same order).
  - `CardScreen.test.tsx`: `kingfish shows the Outfit row, tailor has none` → `CardScreen speciesKey="king"` has `getByText('Outfit')` and text matching `/\$100–240/`; `speciesKey="tailor"` has no `Outfit`. `rock blackfish shows the Caution box, tailor has none` → `getByRole('note', { name: 'Caution' })` contains `/lifejacket/`; tailor has no `note`.
  - `cards.test.ts`: add `c.outfit ?? ''` and `c.caution ?? ''` to the sentence-length texts; replace the "one card per card species" test with `one card per species`; add `kingfish needs extra gear` → `cardByKey.king.outfit` matches `/\$100–240/`; add `rock blackfish carries the rock fishing caution` → `cardByKey.drummer.caution` matches `/lifejacket/`.
  - `limits.test.ts`: `every species has a limit entry` over all `SPECIES`; `new limits match the official page` → `limitFor('king')` = `{ legalLengthCm: 65, dailyBag: 5 }`, `salmon` = `null`/5, `twhiting` = `null`/20 shared `whiting`, `bsflat` = 33/10 shared `flathead`, possession 20, `flounder` = 25/20 shared `flounder-sole`, `drummer` = 30/10.
  - `FishRecorded.test.tsx`: salmon is now `getByRole('button', { name: 'Australian salmon' })` and opens `salmon`; the "no card, no season" line becomes: salmon in November shows IN SEASON (Oct–Apr).
  - `GoodTab.test.tsx`: the 6-fish test now expects `Show all 6 fish`; "no card fish recorded" uses `good([])`.
  - `GoodTab.test.tsx`: `a fish with no preference says so` → `good(['flounder'])` row shows `Any tide, any time`.
- [ ] **Step 2: Run** `npx vitest run` → the new tests FAIL (15 cards, missing limits, salmon not a button, no Outfit or Caution).
- [ ] **Step 3: Implement.**
  - Card type and screen: add the two optional fields. In the rig `<dl>`, put `<dt>Outfit</dt><dd>…</dd>` first when `card.outfit` is set. Under "Where to find it", render `<div role="note" aria-label="Caution" className="caution"><strong>Caution</strong><p>…</p></div>` when `card.caution` is set. `.caution`: 3px left border in a new `--warn: #f2b84b` token (amber), `--card2` background, 12px padding, 8px radius.
  - Catalogue: delete `extra`, `hasCard`; the six lines use `card()`.
  - Limits (`notes` exactly): `king` 65/5; `salmon` null/5; `twhiting` null/20, `sharedGroup: 'whiting'`, notes `Shared with other whiting: 20 in total.`; `bsflat` 33/10, `sharedGroup: 'flathead'`, `possession: 20`, notes `Shared with other listed flathead (not dusky): 10 in total.`; `flounder` 25/20, `sharedGroup: 'flounder-sole'`, notes `Grouped with sole, which can’t be kept.`; `drummer` 30/10. `LIMITS_CHECKED` stays `2026-11-28`.
  - Cards: copy each field from the approved content tab. Bite prefs: king `{ tide: ['moving'], time: [] }`; salmon `{ tide: ['high'], time: ['dawn-dusk'] }`; twhiting and flounder `{ tide: [], time: [] }`; bsflat `{ tide: ['falling'], time: [] }`; drummer `{ tide: ['rising'], time: ['dawn-dusk'] }`. Months: king, twhiting, bsflat, flounder `ALL_YEAR`; salmon `[10, 11, 12, 1, 2, 3, 4]`; drummer `[5, 6, 7, 8, 9]`. Baits: king `['squidstrip', 'pilchard', 'livebait']`; salmon `['pilchard', 'whitebait', 'worm']`; twhiting `['worm', 'prawn']`; bsflat `['fishstrip', 'prawn', 'worm', 'livebait']`; flounder `['worm', 'prawn', 'pilchard', 'fishstrip']`; drummer `['bread', 'prawn', 'weed']`. Sources: the URLs in the content tab, added to `src` with titles as shown there; reuse existing `src` entries where the URL already exists.
  - FishRecorded: the name is always the button.
  - Sources doc: one row per new card, columns as Phase 2.
- [ ] **Step 4: Run** `npx vitest run` → PASS, and `npx tsc --noEmit` → no errors.
- [ ] **Step 5: Commit** `feat: full guides for kingfish, salmon, trumpeter whiting, bluespotted flathead, flounder and rock blackfish`.

### Task 2: iNaturalist photo search

**Files:**
- Modify: `pipeline/photos.ts`
- Test: `pipeline/photos.test.ts`

**Interfaces:**
- Produces: `inatLicenceOk(code: string | null): boolean`, `inatCredit(attribution: string): string`, `inatLarge(url: string): string`; candidates from iNaturalist land in the same `candidates.json` shape (`{ n, title, sourceUrl, credit, licence }`), numbered after the Commons ones.

- [ ] **Step 1: Write the failing tests** in `pipeline/photos.test.ts`:
  - `inatLicenceOk` → true for `cc0`, `cc-by`, `cc-by-sa`; false for `cc-by-nc`, `cc-by-nd`, `cc-by-nc-sa`, `null`, `''`.
  - `inatCredit('(c) Jane Citizen, some rights reserved (CC BY)')` → `Jane Citizen`; `'no rights reserved, uploaded by Sam'` → `Sam`; `'(c) Kim'` → `Kim`.
  - `inatLarge('https://inaturalist-open-data.s3.amazonaws.com/photos/1/square.jpg')` → `…/photos/1/large.jpg`.
- [ ] **Step 2: Run** `npx vitest run pipeline` → FAIL (not exported).
- [ ] **Step 3: Implement.** For each FISH key, call `https://api.inaturalist.org/v1/observations?taxon_name=<first scientific term>&quality_grade=research&photo_license=cc0,cc-by,cc-by-sa&photos=true&per_page=30&order_by=votes` with the existing User-Agent; take each observation's photos whose own `license_code` passes `inatLicenceOk`, up to 6 per subject; licence text `CC0` / `CC BY` / `CC BY-SA` from the code; `sourceUrl` = the observation's `uri`; `title` = `iNaturalist observation <id>`. Wait 1 s between iNaturalist calls. Add Commons terms for `frames`: `fish frame`, `fish carcass`, `fish skeleton`, `fish heads`.
- [ ] **Step 4: Run** `npx vitest run pipeline` → PASS.
- [ ] **Step 5: Commit** `feat: photo search also looks on iNaturalist`.

### Task 3: Pick and ship the new photos

**Files:**
- Modify: `pipeline/photo-picks.json`, `public/photos/*.webp`, `src/photos/credits.json`
- Test: `src/photos/photos.test.tsx`

- [ ] **Step 1: Write the failing test**: `every fish and bait has a credited photo` → for every `SPECIES` key and every `BaitKey` (including `frames`), `photoFor(key)` is defined with non-empty `credit`, `licence` and an `https://` `sourceUrl`.
- [ ] **Step 2: Run** `npx vitest run src/photos` → FAIL on `frames`.
- [ ] **Step 3: Run the probe** on a pushed `phase-3-1` branch: dispatch `probe.yml` with `inputs[script]=pipeline/photos.ts snapper twhiting frames king salmon bsflat flounder drummer`; download the `probe-out` release asset; make contact sheets with `pick-photos.ts sheets`; pick by eye (a clear, whole, live or freshly caught fish; no drawings, mounts or watermarks). Update `photo-picks.json` only where the new pick is clearly better; run `pick-photos.ts write`.
- [ ] **Step 4: Run** `npx vitest run` → PASS; build a preview of the Photo credits screen and the six guides and look at them.
- [ ] **Step 5: Commit** `feat: better photos for snapper, trumpeter whiting, fish frames and the six new guides`.

### Task 4: Ship and record

**Files:**
- Create: `docs/acceptance/phase-3-1.md` (the four checks from the spec, with results)

- [ ] **Step 1:** `npx vitest run` and `npm run build` → green.
- [ ] **Step 2:** Merge to `main` after Yash's go-ahead, push, and confirm the Pages deploy run is green.
- [ ] **Step 3:** Phone check by Yash: each of the six opens from a spot; kingfish shows 65 cm and the Outfit line; rock blackfish shows the Caution box; Photo credits list the new photos. Record results in `docs/acceptance/phase-3-1.md` and commit `docs: record Phase 3.1 phone results`.
