# Phase 6 acceptance: new look

Built 17 Dec 2026 from `docs/superpowers/plans/2026-12-17-fishing-app-phase-6-new-look.md` and the design doc's "Phase 6: New look" section. Look D ("field notebook in night tide") from the design canvas.

| Check (phone) | Result |
|---|---|
| Map, Guides and Log open from the tab bar, and each keeps your place when you come back | To check |
| The Murray cod guide matches look D (eyebrow, serif name, italic scientific name, Open now chip, three tiles, season card, Best months bar, Don’t mix it up box) | Checked in a local headless browser; to check on the phone |
| Layers switches between Map, Satellite and Depth | To check (Satellite needs the deployed key) |
| The map is dark navy with cyan diamond spots; no-take spots have a red edge | To check: the tile host can’t be reached from the build machine |
| In Log a fish, “flatty” finds the flatheads, the weight rolls as you type a length, Save stays pinned, and the tick draws | Checked locally; to check on the phone |
| Swiping a catch shows Edit and Delete, and a deleted catch folds away | Swipe to check on the phone (the More button was checked locally) |
| Holding Delete trip for a second deletes it; letting go early keeps it | Tests; to check on the phone |
| With Reduce Motion on, nothing animates | To check |
| In airplane mode the fonts and look stay the same | To check |
| At Lilli Pilli, Nearby shows bream and leatherjackets with numbers, most first; A–Z lists all 32; every picture is a clean cut-out; tapping a fish opens its guide | Checked locally with a sample near.json; after the data rebuild, to check on the phone |

Automated: 569 tests pass; `npm run build` green (95 precached files, 4.6 MB, including 32 grid pictures at 524 KB and the fonts).

## Decisions made during the build

- The Guides tab opens with Getting started as a card; it opens as its own page with Back. The fish grid moved off Getting started.
- Nearby counts Atlas of Living Australia records since 2000 within 10 km of you, or of the map’s centre when your location is off. Before the first data rebuild (or with no location and no map yet), Nearby says records aren’t available and A–Z lists every fish without numbers, rather than showing zeros.
- Grid pictures are cut-outs of freely licensed photos (see `docs/content/phase-6-grid-pictures.md`). Silver trevally is a public-domain 1920s plate because no clean photo turned up; dusky flathead keeps its greenish underwater photo.
- The guide follows the canvas order: name and scientific name above the photo. Bream-style shared bags read “10 in total”; possession limits read “· 4 held”.
- One cyan button per screen: Forecast on a spot, except while you’re fishing there, when Log a fish is the cyan one.
- No-take spots keep a red edge on their diamond.
- Buttons and fields use the app font; knot diagrams are light strokes on a dark card.
- Find a fish knows NSW nicknames (flatty, kingie, blackfish, jewie, yakka, yellowbelly, bonnie, sambo and more) and forgives a one-letter slip.

## Found by looking at screenshots

A local headless browser (with a stand-in map style) caught: the Nearby/A–Z highlight missing on a tab that was hidden when drawn, a navy crosshair invisible on the dark map, swipe rows not covering their buttons, “PB” printed twice, white primary buttons, the system font on Close and Retry, and the Check here card peeking above short sheets. Each now has a test.
