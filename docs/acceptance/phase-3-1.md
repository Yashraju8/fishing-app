# Phase 3.1 acceptance: six more guides and better photos

Built 29 Nov 2026 from `docs/superpowers/plans/2026-11-29-fishing-app-phase-3-1.md`. Guide wording approved by Yash in the design doc's "Phase 3.1 content" tab.

| Check (phone) | Result |
|---|---|
| Each of the six (kingfish, salmon, trumpeter whiting, bluespotted flathead, flounder, rock blackfish) opens a guide from a spot's Fish recorded | waiting for phone check |
| Kingfish shows the 65 cm minimum and the Outfit line | waiting for phone check |
| Rock blackfish shows the Caution box | waiting for phone check |
| Photo credits list every new photo with its licence | waiting for phone check |

Automated: 329 tests pass; `npm run build` green.

## Decisions made during the build

- Kingfish shows squid strip and pilchard photos only: the app's live-bait photo is a poddy mullet, which the guide doesn't recommend for kingfish.
- Trumpeter whiting and flounder have no tide or time preference (the sources give none), so Good times says "Any tide, any time".
- New photos: snapper (a real catch, turned to landscape, said in its credit), salmon (shows its spots), trumpeter whiting (a photo, not a drawing), rock blackfish (blue-black adults). Other photos stayed: nothing found was clearly better.
- Fish frames keep the placeholder tile: neither Wikimedia Commons nor iNaturalist had a free photo of filleted fish frames.
- Photo credits now say photos come from Wikimedia Commons and iNaturalist.
