# Phase 6.2: Baits, rigs and lures Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every fish guide gets fuller Baits, Rigs and Lures sections; each lure names a real BCF product with a "See it at BCF" button.

**Architecture:** A new data file `src/species/tackle.ts` holds a `Tackle` record per fish (bait tips, extra rigs, lures). `CardScreen` replaces "Bait rig" and "Try a lure" with three sections built from `cards.ts` (starter rig) and `tackle.ts`. Products were checked on bcf.com.au on 17 Dec 2026 and listed in `docs/content/phase-6-2-lures.md`.

**Tech Stack:** React 19, TypeScript, Vitest + Testing Library.

**Spec:** Claude Docs design doc CTpbJv8cd4vc1139kxk1xW, main tab, section "Phase 6.2: Baits, rigs and lures" (rev 40). Yash chose option 3 (no product picture: name plus "See it at BCF" button) and "build it with 1" (all 32 fish at once).

## Global Constraints

- No BCF or brand product photos, no prices, no affiliate links.
- Buy button: `https://www.bcf.com.au/search?q=<encoded words>`, `target="_blank"`, `rel="noreferrer"`, label "See it at BCF", aria-label `See <lure name> at BCF`.
- A note under the lures: "Lures checked 17 Dec 2026 at BCF. Stock and names change."
- Copy: every sentence under 25 words; never "safe" or "guarantee".
- Freshwater fish: freshwater baits only, never live fish; trout keep the roe ban.
- Each fish: 2–4 bait tips; at least one extra rig; 0–3 lures. No lures needs a `lureNote` saying why.
- Bait photos stay the existing iNaturalist/Commons ones (via `Photo`).

## Review Focus

1. Fish with no lures (mullet, drummer, morwong, carp): the Lures section shows the note, never an empty list.
2. Search words with `/` or spaces (e.g. "Bassman spinner bait 3/8oz") are URL-encoded.
3. Long product names wrap on a 320 px wide iPhone without pushing the button off screen.
4. Every bait key on a card (`card.baits`) still shows a bait photo in the new Baits section.
5. Gear titles change per fish (Squid jigs, Crab gear, Bait jigs, Floats) so a crab guide never says "Lures".

---

### Task 1: Tackle data for all 32 fish

**Files:**
- Create: `src/species/tackle.ts`
- Test: `src/species/tackle.test.ts`

**Interfaces:**
- Produces:
  - `interface BaitTip { bait: BaitKey | null; name: string; where: string; how: string }`
  - `interface Buy { name: string; bcf: string }`
  - `interface Rig { name: string; when: string; line: string; leader: string; hook: string; sinker: string; buy?: Buy }`
  - `interface Lure { name: string; type: string; size: string; colour: string; how: string; bcf: string }`
  - `type GearTitle = 'Lures' | 'Squid jigs' | 'Crab gear' | 'Bait jigs' | 'Floats'`
  - `interface Tackle { baits: BaitTip[]; rigs: Rig[]; lures: Lure[]; lureTitle?: GearTitle; lureNote?: string }`
  - `const TACKLE: Record<string, Tackle>`, `const TACKLE_CHECKED = '2026-12-17'`
  - `function bcfSearchUrl(words: string): string`

- [ ] **Step 1: Write the failing tests** in `tackle.test.ts`:
  - `bcfSearchUrl('Bassman spinner bait 3/8oz')` → `'https://www.bcf.com.au/search?q=Bassman%20spinner%20bait%203%2F8oz'`
  - one Tackle per card key; 2–4 baits; ≥1 rig; ≤3 lures; `lures.length > 0 || lureNote`
  - every `card.baits` key appears as a `bait` in that fish's tips
  - no `$` anywhere in TACKLE; no `safe`/`guarantee`; sentences under 25 words
  - freshwater fish (bass, cod, gperch, rtrout, btrout, carp, redfin): bait keys from the freshwater list; no "live" fish
  - `squid` → 'Squid jigs', `bscrab` → 'Crab gear', `yscad` → 'Bait jigs', `luderick` → 'Floats'; crab note names the 4-net limit
  - `TACKLE_CHECKED === '2026-12-17'`
- [ ] **Step 2: Run** `npx vitest run src/species/tackle.test.ts` — Expected: FAIL (module not found).
- [ ] **Step 3: Write `tackle.ts`** from `docs/content/phase-6-2-lures.md`.
- [ ] **Step 4: Run** the same command — Expected: PASS.
- [ ] **Step 5: Commit** "Phase 6.2: baits, rigs and lures for every fish".

### Task 2: Baits, Rigs and Lures sections in the guide

**Files:**
- Modify: `src/species/CardScreen.tsx`, `src/styles.css`
- Test: `src/species/CardScreen.test.tsx`

**Interfaces:**
- Consumes: `TACKLE`, `bcfSearchUrl`, `TACKLE_CHECKED` from Task 1; `card.bait`, `card.outfit` from `cards.ts`.

- [ ] **Step 1: Write the failing tests:**
  - Yellowfin bream guide has headings "Baits", "Rigs", "Lures" and no "Bait rig" or "Try a lure".
  - Baits list: a "Peeled prawn" item with its where and how text.
  - Rigs: "Starter rig" (the existing rig with its steps) plus "Running sinker rig".
  - Lures: link named "See Berkley Gulp Shrimp 2in at BCF" with href `bcfSearchUrl(...)`, `target=_blank`, `rel=noreferrer`; the note "Lures checked 17 Dec 2026 at BCF".
  - Blue swimmer crab guide (`bscrab`) heading "Crab gear"; mullet guide shows its lure note and no "See" links.
  - Snapper paternoster rig shows a "See it at BCF" button for the ready-made rig.
  - No `img` inside the Lures section.
- [ ] **Step 2: Run** `npx vitest run src/species/CardScreen.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Build the sections** (bait rows with thumb photo; rig cards using `.rig` dl; lure cards; `.bcf-link` button) and styles.
- [ ] **Step 4: Run** the same command, then `npx vitest run` — Expected: PASS, whole suite green.
- [ ] **Step 5: Commit** "Phase 6.2: Baits, Rigs and Lures sections".

### Task 3: Records and checks

**Files:**
- Create: `docs/acceptance/phase-6-2.md`
- Modify: `docs/content/phase-6-2-lures.md` (final per-fish list)

- [ ] **Step 1:** `npm run build` — Expected: success.
- [ ] **Step 2:** Screenshots at 390 px and 320 px of the bream, blue swimmer crab and mullet guides; check wrapping.
- [ ] **Step 3:** Write the acceptance checklist for Yash's phone.
- [ ] **Step 4: Commit** "Phase 6.2: acceptance notes".

## Final checks

- `npx vitest run` — Expected: all pass.
- `npx tsc -b` — Expected: no errors.
