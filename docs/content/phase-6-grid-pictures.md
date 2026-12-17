# Phase 6 grid pictures

The Guides tab's fish grid shows each fish cut out of a freely licensed photo, background removed (`pipeline/cutout.py`: rembg `isnet-general-use`, largest connected part kept, trimmed; then 360×200 WebP with transparency, `pipeline/grid.ts`). Picks are in `pipeline/grid-picks.json`; credits in `src/photos/grid-credits.json`, shown on the Photo credits screen as "<fish> (grid picture)" with "(background removed)".

Every guide photo was cut out first and checked by eye on a navy contact sheet. Where a cut-out showed a hand, a ruler, a second fish, line or a washed-out colour, new candidates came from Wikimedia Commons and iNaturalist (`pipeline/photos.ts --grid`, 17 Dec 2026): CC0, CC BY, CC BY-SA and public domain only. Two are FDA Regulatory Fish Encyclopedia specimen photos (public domain, hosted on Commons). No government fish artwork (NSW DPI, WA Fisheries) and no images made from it.

| Fish | Source | Credit | Licence | Page | Why |
|---|---|---|---|---|---|
| Australian bass | Guide photo | Greg Wallis | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Percalates_novemaculeatus_11288728.jpg | cut out cleanly |
| Australian bonito | Guide photo | Arthur Bartholomew (1834-1909) | Public domain | https://commons.wikimedia.org/wiki/File:Sarda_australis_2.jpg | cut out cleanly |
| Australian salmon | Guide photo | Lek Khauv | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Arripis_trutta_99690716.jpg | cut out cleanly |
| Blue swimmer crab | New pick | Sockrosma | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Portunus_armatus_350135547.jpg | guide photo had a hand; crab on sand, legs spread |
| Bluespotted flathead | New pick | Bryce Watts-Parker | CC BY | https://www.inaturalist.org/observations/280132639 | guide photo curled; flat on a boat deck, top view |
| Brown trout | Guide photo | Duane Raver, U.S. Fish and Wildlife Service | Public domain | https://commons.wikimedia.org/wiki/File:Bachforelle_Zeichnung.jpg | cut out cleanly |
| Carp | Guide photo | Dezidor | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Cyprinus_carpio.jpeg | cut out cleanly |
| Dusky flathead | Guide photo | Richard Ling from NSW, Australia | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:Platycephalus_fuscus_1.jpg | kept: the only clean alternative was a drawing (greenish underwater photo) |
| Eastern sea garfish | New pick | Thomas Mesaglio | CC BY | https://www.inaturalist.org/observations/15385992 | guide photo was a bundle on ice; one fish on sand |
| Flounder | Guide photo | Hamid Badar Osmany | CC BY 3.0 | https://commons.wikimedia.org/wiki/File:Pseudorhombus_arsius.jpg | cut out cleanly |
| Golden perch | Guide photo | Codman | CC BY-SA 3.0 | https://commons.wikimedia.org/wiki/File:Golden_perch.JPG | cut out cleanly |
| Grey morwong | Guide photo | Unknown author | Public domain | https://commons.wikimedia.org/wiki/File:Nemadactylus_douglasii_(Porae).jpg | cut out cleanly |
| Leatherjackets | New pick | Lek Khauv | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Meuschenia_trachylepis_312026645_(cropped).jpg | guide photo tilted and small; one fish on a deck |
| Luderick | Guide photo | Shaun Lee | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Girella_tricuspidata_344750037.jpg | cut out cleanly |
| Mahi mahi | Guide photo | Hugues Evano, Ifremer | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Coryph%C3%A8ne_commune_(Coryphaena_hippurus)_(Ifremer_00763-87546).jpg | cut out cleanly |
| Mulloway | Guide photo | Bernard DUPONT from FRANCE | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:Dusky_Kobs_(Argyrosomus_japonicus)_(52891466415).jpg | cut out cleanly |
| Murray cod | Guide photo | James H | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Maccullochella_peelii_596575228.jpg | cut out cleanly |
| Rainbow trout | Guide photo | USFWS | Public domain | https://commons.wikimedia.org/wiki/File:Steelhead_(Oncorhynchus_mykiss).png | cut out cleanly |
| Redfin | Guide photo | George Chernilevsky | Public domain | https://commons.wikimedia.org/wiki/File:Perca_fluviatilis_2008_G1.jpg | cut out cleanly |
| Rock blackfish | New pick | jonathon love | CC BY | https://www.inaturalist.org/observations/327087886 | guide photo was a school; one fish side-on |
| Sand whiting | New pick | Thomas Mesaglio | CC BY | https://www.inaturalist.org/observations/66953364 | guide photo had a ruler; one fish on sand |
| Sea mullet | Guide photo | Diego Delso | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:M%C3%BAjol_(Mugil_cephalus),_Parque_natural_de_la_Arr%C3%A1bida,_Portugal,_2021-09-09,_DD_25.jpg | cut out cleanly |
| Silver trevally | New pick | Edgar Ravenswood Waite | Public domain | https://commons.wikimedia.org/wiki/File:FMIB_45662_Caranx_georgianus.jpeg | guide photo was a school; no clean photo in two searches, so a 1920s plate (correct species) |
| Snapper | New pick | The U.S. Food and Drug Administration | Public domain | https://commons.wikimedia.org/wiki/File:Pagrus_auratus_(RFEIMG-0100).jpg | guide photo washed out; FDA specimen photo |
| Southern calamari | Guide photo | Lek Khauv | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Sepioteuthis_australis_2.jpg | cut out cleanly |
| Tailor | Guide photo | SEFSC Pascagoula Laboratory; Collection of Brandi Noble, NOAA/NMFS/SEFSC. | Public domain | https://commons.wikimedia.org/wiki/File:Fish4397_-_Flickr_-_NOAA_Photo_Library.jpg | cut out cleanly |
| Tarwhine | Guide photo | James K. Douch | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Rhabdosargus_sarba_302655426_(cropped).jpg | cut out cleanly |
| Tiger flathead | Guide photo | Bryce Watts-Parker (turned to landscape) | CC BY | https://www.inaturalist.org/observations/336647186 | guide photo cropped to leave out the hand and pliers |
| Trumpeter whiting | Guide photo | Oscar Dove | CC BY | https://www.inaturalist.org/observations/134268571 | cut out cleanly |
| Yellowfin bream | Guide photo | Mark McGrouther, Australian Museum | CC BY 3.0 au | https://commons.wikimedia.org/wiki/File:Acanthopagrus_australis_ALA.jpg | cut out cleanly |
| Yellowtail kingfish | New pick | The U.S. Food and Drug Administration | Public domain | https://commons.wikimedia.org/wiki/File:Seriola_lalandi_(RFEIMG-0260).jpg | guide photo had a second fish under it; FDA specimen photo |
| Yellowtail scad | New pick | Saryu Mae 前 朝琉 | CC BY | https://www.inaturalist.org/observations/107176950 | guide photo had two fish; one fish on rock |
