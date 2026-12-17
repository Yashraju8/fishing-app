# Phase 6.2 acceptance: baits, rigs and lures

Check on the iPhone, from the Home Screen app, after closing and reopening it.

## Every guide

- [ ] Open any fish from Guides. Under "Where to find it" there are three new sections: **Baits**, **Rigs**, **Lures** (or the fish's own gear title). "Bait rig" and "Try a lure" are gone.
- [ ] **Baits**: each bait has a photo (or a plain dark tile), its name, a "Get it" line and a "Use it" line.
- [ ] **Rigs**: the first card is "Starter rig" with the old rig and its numbered steps. At least one more rig follows, with Line, Leader, Hook and Sinker.
- [ ] **Lures**: each lure shows its name, type, size and colour, how to fish it, and a "See it at BCF ↗" button. No product photos, no prices.
- [ ] Tap "See it at BCF" on Yellowfin bream → Berkley Gulp Shrimp 2in. Safari opens a BCF search for that lure. Swipe back to the app: the guide is still open where you left it.
- [ ] Under the lures: "Lures checked 17 Dec 2026 at BCF. Stock and names change."

## Special guides

- [ ] **Blue swimmer crab**: the section is called "Crab gear", with the NSW net rules (4 nets, labelled float, return females with eggs), two drop nets and a float.
- [ ] **Squid**: "Squid jigs" with two Yamashita jigs. **Yellowtail scad**: "Bait jigs". **Luderick**: "Floats".
- [ ] **Sea mullet**, **Rock blackfish**, **Grey morwong**, **Carp**: the Lures section shows a note saying why lures rarely work, and no buttons.
- [ ] **Snapper**, **Tiger flathead**, **Grey morwong**: the "Ready-made paternoster" rig has its own "See it at BCF" button.
- [ ] **Rainbow trout** and **Brown trout**: the Trout dough bait says roe is banned as bait in NSW.

## Small screens

- [ ] Long names (e.g. "Bassman Double Colorado Spinner Bait 3/8oz" on Australian bass) wrap inside the card; the button stays on screen.

## Checked here (17 Dec 2026)

- 624 tests pass (`npx vitest run`), including 9 new data checks and 9 new guide checks.
- Screenshots at 390 px (Yellowfin bream) and 320 px (Blue swimmer crab, Sea mullet, Snapper, Luderick): nothing wider than the screen.
- Every product was found on bcf.com.au on 17 Dec 2026; the pages are listed in `docs/content/phase-6-2-lures.md`.
