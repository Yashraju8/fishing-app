import { createReadStream, createWriteStream, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { area } from '@turf/turf';
import type { Feature, Geometry, Point } from 'geojson';
import type { SpotProps } from '../src/shared/types';
import { annotateSpot, buildAmenityIndex, buildZoneIndex, type AmenityPoint } from './annotate';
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
export async function runBuildSpots(osmPath: string, zonesPath: string): Promise<Feature<Point, SpotProps>[]> {
  const out: Feature<Point, SpotProps>[] = [];
  await buildSpots(osmPath, zonesPath, f => out.push(f));
  return out;
}

async function buildSpots(osmPath: string, zonesPath: string, emit: (f: Feature<Point, SpotProps>) => void) {
  const zones = buildZoneIndex(JSON.parse(readFileSync(zonesPath, 'utf8')).features);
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
    emit({ type: 'Feature', geometry: { type: 'Point', coordinates: coords }, properties: props });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [osm, zones, outPath] = process.argv.slice(2);
  const out = createWriteStream(outPath);
  let n = 0;
  await buildSpots(osm, zones, f => { out.write(JSON.stringify(f) + '\n'); n++; });
  out.end();
  console.log(`spots: ${n} → ${outPath}`);
}
