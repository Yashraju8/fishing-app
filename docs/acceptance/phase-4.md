# Phase 4 acceptance: catch log

Built 2 Dec 2026 from `docs/superpowers/plans/2026-12-02-fishing-app-phase-4-catch-log.md` and the design doc's "Phase 4: Catch log" section.

| Check (phone) | Result |
|---|---|
| A trip with two fish, then Done: both show under Trips with conditions | waiting for phone check |
| A kept undersize fish gives the must-go-back warning; a released one doesn't | waiting for phone check |
| A new longest fish shows the New PB message and appears on that fish's guide | waiting for phone check |
| Back up, delete the app's data, restore: everything comes back once | waiting for phone check |
| Your catches show on the map with their counts (gold edge for PB places) | waiting for phone check |

Automated: 416 tests pass; `npm run build` green.

## Decisions made during the build

- Kept/Released starts on Released, bait on the guide's main bait, and the fish on the one you logged last.
- Dusky flathead's length hint shows its slot: "Legal length 36–70 cm".
- Deleting a trip asks first; deleting one fish doesn't.
- The 14-day backup reminder only shows if something changed since your last backup.
- Weight estimates use FishBase's length–weight figures for each fish; squid and crab have none (`docs/content/phase-4-weights.md`).
- A tapped point 1–2 km from a spot is "Unnamed place" (rename it in Trips).
