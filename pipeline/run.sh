#!/usr/bin/env bash
# Builds spots.pmtiles, zones.pmtiles, near.json and meta.json from free public data. Runs monthly in GitHub Actions.
set -euo pipefail
OUT=${OUT:-pipeline/out}
mkdir -p "$OUT"
cd "$OUT"
ROOT=$(git rev-parse --show-toplevel)
TSX="$ROOT/node_modules/.bin/tsx"

echo "== OpenStreetMap: Australia extract"
curl -fL --retry 3 -o australia-latest.osm.pbf https://download.geofabrik.de/australia-oceania/australia-latest.osm.pbf
osmium tags-filter australia-latest.osm.pbf \
  nwr/man_made=pier,breakwater,groyne nwr/natural=beach,water nwr/leisure=slipway,fishing nwr/amenity=parking,toilets \
  -o filtered.osm.pbf --overwrite
osmium export filtered.osm.pbf -f geojsonseq -a type,id -o osm.geojsonseq --overwrite

echo "== Marine zones: NSW DPI + CAPAD 2024 Marine"
$TSX "$ROOT/pipeline/fetch-zones.ts" nsw nsw.geojson
$TSX "$ROOT/pipeline/fetch-zones.ts" capad capad.geojson
$TSX "$ROOT/pipeline/build-zones.ts" nsw.geojson capad.geojson zones.geojson

echo "== Fish recorded (Atlas of Living Australia)"
$TSX "$ROOT/pipeline/fetch-fish.ts" fish.json

echo "== Records near you (refuses to publish without bream near Lilli Pilli)"
$TSX "$ROOT/pipeline/build-near.ts" fish.json near.json

echo "== Spots"
$TSX "$ROOT/pipeline/build-spots.ts" osm.geojsonseq zones.geojson fish.json spots.geojsonseq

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
node -e '
  const lines = require("fs").readFileSync("spots.geojsonseq", "utf8").trim().split("\n");
  let best = null, bestD = Infinity;
  for (const l of lines) { const f = JSON.parse(l); const [x, y] = f.geometry.coordinates; const d = (x - 151.153) ** 2 + (y + 34.0735) ** 2; if (d < bestD) { bestD = d; best = f; } }
  if (!best || !/(^|\|)ybream\./.test(best.properties.fish || "")) { console.error("Spot near Lilli Pilli wharf has no bream records — refusing to publish", best && best.properties); process.exit(1); }
  console.log("Lilli Pilli fish:", best.properties.fish);
'

echo "== Tiles"
tippecanoe -o spots.pmtiles -l spots -Z5 -z14 -B10 --drop-densest-as-needed -P --force spots.geojsonseq
tippecanoe -o zones.pmtiles -l zones -Z4 -z14 --coalesce-densest-as-needed --no-tiny-polygon-reduction --detect-shared-borders --force zones.geojson
printf '{"builtAt":"%s"}\n' "$(date -u +%Y-%m-%d)" > meta.json
ls -lh spots.pmtiles zones.pmtiles near.json meta.json
