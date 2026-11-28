import { createReadStream, createWriteStream, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { area } from '@turf/turf';
import type { Feature, Geometry, Point } from 'geojson';
import type { SpotProps } from '../src/shared/types';
import { encodeFish } from '../src/shared/fish';
import { annotateSpot, buildAmenityIndex, buildZoneIndex, type AmenityPoint } from './annotate';
import { fishForSpot, type Grid } from './fish-index';
import { classifyOsm, isAmenity, type Tags } from './classify';
import { representativePoint } from './geometry';

type OsmFeature = Feature<Geometry, Record<string, string | number>>;

async function* readSeq(path: string): AsyncGenerator<OsmFeature> {
  const rl = createInterface({ input: createReadStream(path, 'utf8'), crlfDelay: Infinity });
  for await (const raw of rl) {
    const line = raw.replace(/^\x1e/, '').trim();
    if (line) yield JSON.parse(line);
  }
}

function tagsOf(f: OsmFeature): Tags {
  const tags: Tags = {};
  for (const [k, v] of Object.entries(f.properties ?? {})) if (!k.startsWith('@')) tags[k] = String(v);
  return tags;
}

function idOf(f: OsmFeature): string {
  const type = String(f.properties['@type'] ?? 'node');
  return `${type[0]}${f.properties['@id']}`;
}

function areaOf(g: Geometry): number | undefined {
  return g.type === 'Polygon' || g.type === 'MultiPolygon' ? area(g) : undefined;
}

/** Two passes over an osmium GeoJSONSeq export: amenities first, then spots annotated with zones and amenities. */
export async function runBuildSpots(osmPath: string, zonesPath: string, fishPath?: string): Promise<Feature<Point, SpotProps>[]> {
  const out: Feature<Point, SpotProps>[] = [];
  await buildSpots(osmPath, zonesPath, f => out.push(f), fishPath);
  return out;
}

function loadGrids(fishPath?: string): Record<string, Grid> {
  if (!fishPath) return {};
  const raw: Record<string, [string, number[]][]> = JSON.parse(readFileSync(fishPath, 'utf8'));
  return Object.fromEntries(Object.entries(raw).map(([k, cells]) => [k, new Map(cells)]));
}

async function buildSpots(osmPath: string, zonesPath: string, emit: (f: Feature<Point, SpotProps>) => void, fishPath?: string) {
  const zones = buildZoneIndex(JSON.parse(readFileSync(zonesPath, 'utf8')).features);
  const grids = loadGrids(fishPath);
  const amenityPoints: AmenityPoint[] = [];
  for await (const f of readSeq(osmPath)) {
    const kind = isAmenity(tagsOf(f));
    if (kind && f.geometry) {
      const [lon, lat] = representativePoint(f.geometry);
      amenityPoints.push({ lon, lat, kind });
    }
  }
  const amenities = buildAmenityIndex(amenityPoints);
  for await (const f of readSeq(osmPath)) {
    if (!f.geometry) continue;
    const tags = tagsOf(f);
    const type = classifyOsm(tags, areaOf(f.geometry));
    if (!type) continue;
    const coords = representativePoint(f.geometry);
    const props: SpotProps = { id: idOf(f), type, ...annotateSpot(coords, zones, amenities) };
    if (tags.name) props.name = tags.name;
    const fish = fishForSpot(grids, coords[1], coords[0]);
    if (fish.length) props.fish = encodeFish(fish);
    emit({ type: 'Feature', geometry: { type: 'Point', coordinates: coords }, properties: props });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [osm, zones, fishOrOut, maybeOut] = process.argv.slice(2);
  const fishPath = maybeOut ? fishOrOut : undefined;
  const outPath = maybeOut ?? fishOrOut;
  const out = createWriteStream(outPath);
  let n = 0;
  await buildSpots(osm, zones, f => { out.write(JSON.stringify(f) + '\n'); n++; }, fishPath);
  out.end();
  console.log(`spots: ${n} → ${outPath}`);
}
