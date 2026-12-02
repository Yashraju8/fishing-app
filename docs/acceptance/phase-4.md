# Phase 4 acceptance: catch log

Built 2 Dec 2026 from `docs/superpowers/plans/2026-12-02-fishing-app-phase-4-catch-log.md` and the design doc's "Phase 4: Catch log" section.

| Check (phone) | Result |
|---|---|
| A trip with two fish, then Done: both show under Trips with conditions | Pass (2 Dec): Wallys Wharf 1:01–1:03 pm, two dusky flathead, "Rising tide · 12 km/h NNE · Last quarter" |
| A kept undersize fish gives the must-go-back warning; a released one doesn't | Pass for the kept fish (30 cm dusky: "Under the 36 cm legal length. It must go back."); the released case is covered by tests only |
| A new longest fish shows the New PB message and appears on that fish's guide | Pass: "New PB: 100 cm, beats 30 cm", and the dusky flathead guide shows "Your PB: 100 cm · Wallys Wharf · 2 Dec" |
| Back up, delete the app's data, restore: everything comes back once | Back up passes: the phone saved `fishing-log-2026-12-02.json` (1 trip, 2 fish, plus the deleted empty trip as a tombstone). Restoring that file twice in a test adds nothing, on the same phone or a fresh one, and the deleted trip stays deleted. Restore on the phone passes: "Restored: 0 trips and 0 fish added or updated." with nothing doubled |
| Your catches show on the map with their counts (gold edge for PB places) | Pass: a "2" dot with a gold edge at Wallys Wharf |

Also seen: an empty trip was started, ended and deleted; it left Trips and What's working.

Automated: 421 tests pass; `npm run build` green.

## Found in the phone check and fixed (2 Dec)

- My fish flagged an undersize fish ("under 36 cm") but not one over a maximum. A 100 cm dusky now shows "over 70 cm".
- The Today card had a stray line above its first row.
- Numbers wrapped away from their units ("≈" at the end of a line, "6.9 kg" on the next; "under 36" / "cm"). They now stay together.

## Decisions made during the build

- Kept/Released starts on Released, bait on the guide's main bait, and the fish on the one you logged last.
- Dusky flathead's length hint shows its slot: "Legal length 36–70 cm".
- Deleting a trip asks first; deleting one fish doesn't.
- The 14-day backup reminder only shows if something changed since your last backup.
- Weight estimates use FishBase's length–weight figures for each fish; squid and crab have none (`docs/content/phase-4-weights.md`).
- A tapped point 1–2 km from a spot is "Unnamed place" (rename it in Trips).
- Every fish now shows its estimated weight, not just the PB: in My fish ("… · kept · ≈ 6.9 kg · over 70 cm") and in Trips ("Dusky flathead 100 cm (≈ 6.9 kg) kept"). Squid, crab, other fish and unmeasured fish show none. Wrapped lines never start with "·". (Asked for by Yash, 2 Dec.)
