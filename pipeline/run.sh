#!/usr/bin/env bash
# Builds spots.pmtiles, zones.pmtiles and meta.json from free public data. Runs monthly in GitHub Actions.
set -euo pipefail
OUT=${OUT:-pipeline/out}
mkdir -p "$OUT"
cd "$OUT"
ROOT=$(git rev-parse --show-toplevel)
TSX="npx --prefix $ROOT tsx"

echo "== OpenStreetMap: Australia extract"
curl -fL --retry 3 -o australia-latest.osm.pbf https://download.geofabrik.de/australia-oceania/australia-latest.osm.pbf
osmium tags-filter australia-latest.osm.pbf \
  nwr/man_made=pier,breakwater,groyne nwr/natural=beach,water nwr/leisure=slipway,fishing nwr/amenity=parking,toilets \
  -o filtered.osm.pbf --overwrite
osmium export filtered.osm.pbf -f geojsonseq -a type,id -o osm.geojsonseq --overwrite

echo "== Marine zones: NSW DPI + CAPAD 2024 Marine"
$TSX "$ROOT/pipeline/fetch-nsw-zones.ts" nsw.geojson
curl -fL --retry 3 -o capad.geojson "https://fed.dcceew.gov.au/api/download/v1/items/0b6e7b6c48a64a3a82c225fa48aee13d/geojson?layers=1"
$TSX "$ROOT/pipeline/build-zones.ts" nsw.geojson capad.geojson zones.geojson

echo "== Spots"
$TSX "$ROOT/pipeline/build-spots.ts" osm.geojsonseq zones.geojson spots.geojsonseq

echo "== Sanity checks"
SPOTS=$(wc -l < spots.geojsonseq)
echo "spots: $SPOTS"
if [ "$SPOTS" -lt 5000 ]; then echo "Too few spots ($SPOTS) — refusing to publish"; exit 1; fi
node -e '
  const fc = JSON.parse(require("fs").readFileSync("zones.geojson", "utf8"));
  const s = fc.features.find(f => f.properties.name === "Shiprock Aquatic Reserve");
  if (!s || s.properties.status !== "no-take") { console.error("Shiprock Aquatic Reserve missing or not no-take — refusing to publish"); process.exit(1); }
  console.log("zones:", fc.features.length, "· Shiprock no-take OK");
'

echo "== Tiles"
tippecanoe -o spots.pmtiles -l spots -Z5 -z14 -B10 --drop-densest-as-needed -P --force spots.geojsonseq
tippecanoe -o zones.pmtiles -l zones -Z4 -z14 --coalesce-densest-as-needed --no-tiny-polygon-reduction --detect-shared-borders --force zones.geojson
printf '{"builtAt":"%s"}\n' "$(date -u +%Y-%m-%d)" > meta.json
ls -lh spots.pmtiles zones.pmtiles meta.json
