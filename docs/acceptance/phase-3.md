# Phase 3 acceptance

Phase 3 (pictures and graphs): 31 licensed photos for fish and baits, a dark theme, a redesigned spot page
(fish photo cards, baits, next 24 hours charts) and a Forecast sheet with Weather and Good times tabs.
Deployed 28 Nov 2026 from main @ 9817547 (deploy run 46141780871, green).

Checks on Yash's iPhone, 29 Nov 2026 (Wallys Wharf, online and in flight mode). Yash: "Everything works fine but the close button on the top right is too high up to the point I cannot click on it. Same as the recentering button in the top right." Both were fixed the same day (main @ 3dd8eeb, deploy run 46223278768, green): full-height sheets and the map's locate button now sit below the status bar.

| # | Check | Result |
|---|---|---|
| 1 | Lilli Pilli wharf shows photo cards for the fish recorded (records and IN SEASON), "Baits for …" with photos, and the Tide, Good times and Wind and rain charts for the next 24 hours | pass — photo cards with records and IN SEASON, baits with photos, next 24 hours charts (screenshots) |
| 2 | Forecast (or Full forecast) opens the Weather tab: now summary, hour ruler, readout and six charts lined up by hour; tapping an hour changes the readout; swiping one chart sideways moves them all; the ruler stays at the top while scrolling down | pass — readout, lined-up Weather charts, sticky ruler (screenshots) |
| 3 | Good times shows charts for the fish recorded there (Show all for more), with best windows; tapping a fish name opens its card | pass — per-fish charts, Show all 10 fish, best windows (screenshots) |
| 4 | A fish card shows its photo and "Photo: … · licence" credit, and photo tiles for its baits; Getting started shows fish guides as photo tiles and a Photo credits list | pass, with one bug: the card's Close sat under the status bar and couldn't be tapped — fixed in 3dd8eeb |
| 5 | Directions opens Apple Maps to the spot; Fish guides opens Getting started at the guides | pass — Directions opened Apple Maps to the spot (screenshot); Fish guides reported working |
| 6 | In flight mode: photos, cards and Getting started still show; a spot opened before shows its saved forecast, and the Forecast sheet says "Saved forecast from …" | pass — flight mode showed the saved forecast with "Saved 2:55 pm · Sun 29 Nov" (screenshot) |

## Decisions made during the build

Calls I made where the plan was silent or didn't fit, with what it costs if a call is wrong.

**Forecast data**
- The forecast now runs 48 hours from the start of the current hour; "rain in the last 3 days" counts hours before that. *If wrong:* up to one hour of rain moves between the two.
- Moon feeding times cover the whole 48 hours (3–4 major periods). *If wrong:* nothing visible.
- Forecasts saved by Phase 2 aren't used offline any more (they lack the new values); reopening a spot online saves a new one. *If wrong:* offline, a spot saved before this update says "Couldn't load conditions" until it is reopened online.

**Photos**
- 31 photos from Wikimedia Commons, all CC0, CC BY, CC BY-SA or public domain, each checked by eye. A second search round replaced bad first results (skeletons, maps, New Zealand whitebait).
- No usable free photo of fish frames, so that bait shows a named placeholder. Trumpeter whiting uses an old public-domain drawing.
- Two credits were tidied: snapper's file credited only a web link (now "Auckland War Memorial Museum"); bream's had a long rights line (now "Mark McGrouther, Australian Museum").
- The bluespotted flathead photo shows a lifejacket brand on the angler's jacket; it was the only photo of the right species.
- The photo search ran on GitHub and left a scratch release called "Probe output (scratch)" (37 MB). This session isn't allowed to delete releases; you can delete it under Releases. *If kept:* only clutter.

**Charts**
- Sun and moon curves are drawn from rise and set times, so their heights are a sketch, not the real angle. *If wrong:* the curve heights look the same every day.
- The tide notes from Phase 1 are unchanged and sit under the tide charts. Sea temperature and rain in the last 3 days sit under the swell chart.
- The hour ruler (and the Weather readout) stays at the top while you scroll the charts; the Forecast sheet says when it is showing a saved forecast, or that one has run out.

**Good times**
- Each fish's preferences come only from what its card says: whiting and luderick have no "daytime" boost, tarwhine has no dawn/dusk boost, and yellowtail's "towards evening" counts as dawn/dusk. *If wrong:* those charts are flatter than they should be.
- Dawn, dusk and tide-change boosts last a little longer (full strength for 45 min either side of dawn or dusk) so good windows run 2–3 hours, like the mockup, instead of single hours.
- Window reasons use plain words: Dawn, Dusk, tide turning/rising/falling, moon feeding time, after dark.
- A fish's name opens its card; the chips under "Best windows for …" pick which fish the list is for.

**Spot page**
- The header shows the spot type and how far away it is; there's no area name because spots don't carry one.
- Fish cards keep the Phase 2 month strip under the photo.
- Next 24 hours uses the fish with the most records here (or "Any fish") for its Good times chart.
- The Forecast button waits until conditions have loaded (or a saved forecast exists). Fish guides opens Getting started at its fish list.

**Found on the phone and fixed**
- Close on full-height sheets and the map's locate button were under the iPhone status bar and couldn't be tapped. Phase 3 had made those sheets 94% of the screen (Phase 2 used 88%), and the locate button never had a status-bar offset. Both now start below `env(safe-area-inset-top)`; a test checks the rules.

**Build and checks**
- The probe workflow was made safer: its input is passed as data and the script step gets no write access.
- Screens were checked against the mockups using sample data, because the map and weather sites can't be reached from where I build. The map buttons in the dark theme are covered by phone check 1.
- Not fixed (small): if the weather service ever returned no hours, chart descriptions would read "Infinity".
