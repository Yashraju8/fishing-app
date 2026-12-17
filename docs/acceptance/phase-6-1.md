# Phase 6.1 acceptance: motion touches

Built 17 Dec 2026 from `docs/superpowers/plans/2026-12-17-fishing-app-phase-6-1-motion.md` and the design doc's "Phase 6.1: Motion touches" section. Yash picked these four from four Instagram reels (19 animation terms, microinteractions parts 1 and 2, 10 tab bars).

| Check (phone) | Result |
|---|---|
| Swiping from the left edge closes a fish guide; a short swipe springs back; Log a fish doesn't swipe away | Checked in a local headless browser with a mouse drag; to check with a thumb on the phone |
| On Guides and My log the title collapses into the top bar, and the tab labels tuck away while scrolling down | Checked locally; to check on the phone |
| A new PB bursts once; an ordinary fish doesn't | Checked locally (New PB: 35 cm, beats 29 cm); to check on the phone |
| A fish guide grows out of the tile you tapped and shrinks back into it | Checked locally; to check on the phone (the grow takes 0.28 s) |
| With Reduce Motion on, none of it slides or bursts | Tests; to check on the phone |

Automated: 607 tests pass; `npm run build` green (95 precached files, 4.6 MB). No new dependencies.

## Decisions made during the build

- Any button or link can be where a guide grows from (fish names on Good times, My fish titles); fish tiles and fish cards on a spot grow as the whole card.
- A swiped guide shrinks into its tile from where your finger left it; Getting started and Photo credits slide the rest of the way off.
- A flick counts when it's over 20 px and faster than 0.5 px/ms within a quarter of a second.
- A drag that goes more up-and-down than sideways is left to scroll.
- The fish guide's header swaps "SALTWATER GUIDE" for the fish's name once the big name scrolls away.
- The tab bar brings its labels back when you scroll up, reach the top, or switch tabs.
- The PB scales pass behind the message card so they never cover the words.

## Found by looking at screenshots

After a swipe, the guide shrank toward the tile beside the one tapped: the page was measured while still dragged. Fixed, with a test.
