# Phase 5 acceptance: freshwater and offshore fish

Built 2 Dec 2026 from `docs/superpowers/plans/2026-12-02-fishing-app-phase-5-freshwater-offshore.md` and the design doc's "Phase 5: Freshwater and offshore fish" section, with guide wording from its "Phase 5 content" tab.

| Check (phone) | Result |
|---|---|
| The 11 guides open from Getting started under Freshwater and Saltwater | To check |
| Bass, Murray cod and trout guides show their seasons; trout shows 15 Jun to 1 Oct 2027 | To check |
| A kept bass logged in June gets the rivers warning; a released one doesn't | Tests only for now: the form logs at the current time, so this shows on the phone from 1 May |
| Carp starts on Kept, and releasing one shows the pest advice | To check |
| A kept tiger flathead counts in the same bag as bluespotted flathead | To check (Today: "Flathead (not dusky) 2 of 10") |
| After the map data rebuild, a lake spot shows freshwater fish in Fish recorded here | Data checked (2 Dec): the rebuilt tiles list the new fish on spots, e.g. Pilby Lagoon: carp, golden perch, rainbow trout. Bass on 2,460 spots, carp 1,592, redfin 725, golden perch 589, Murray cod 557. To check on the phone |

Automated: 464 tests pass; `npm run build` green.

The first map rebuild failed: with 32 fish, the Atlas of Living Australia rate-limited the build (HTTP 429) at carp. The build now waits and retries when that happens, and the second rebuild passed.

## Decisions made during the build

- The "closed now" line on a guide is the season's own sentence in the warning colour, e.g. "Trout streams are closed now, until 1 Oct." Bass reads "Catch and release only in rivers and estuaries now, until 31 Aug.", since bass aren't closed, only release-only.
- Carp and redfin guides have a "Pest fish" box with NSW's advice.
- Freshwater guides link "Official NSW freshwater limits" with their own "Last checked 2 Dec 2026"; saltwater guides keep "Official NSW limits" (28 Nov 2026). Each page's 6-month reminder counts from its own date.
- Today shows the saltwater link, the freshwater link, or both, depending on which fish were kept today.
- In the log form, every message except a PB gets the official link. Carp and redfin start on Kept until you tap Kept or Released yourself.
- Season warnings fire for kept fish only, as designed, even though trout streams are closed to all fishing. The guide and the SEASON RULES badge say so.
- "Only 1 over" counts kept fish of the same kind on the same Sydney day; a released big bass doesn't count.
- Photos: tiger flathead's only free photo is a tall shot turned on its side (credited "turned to landscape"); bonito and brown trout are public-domain drawings; freshwater shrimp is an iNaturalist sighting of the glass shrimp used as bait.
- Bass records on the map use the name ALA files them under, *Macquaria novemaculeata*.

Sources: `docs/content/phase-5-sources.md`. Weights: `docs/content/phase-5-weights.md`.
