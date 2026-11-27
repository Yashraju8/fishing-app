import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon } from 'geojson';
import type { ZoneProps, ZoneSource } from '../src/shared/types';
import { toZoneProps } from './zones';

type Raw = Feature<Geometry | null, Record<string, any> | null>;

function convert(features: Raw[], source: ZoneSource): Feature<Polygon | MultiPolygon, ZoneProps>[] {
  return features
    .filter((f): f is Feature<Polygon | MultiPolygon, any> => f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon')
    .map(f => ({ type: 'Feature', geometry: f.geometry, properties: toZoneProps(f, source) }));
}

/** NSW comes from NSW DPI's zone layer; every other state comes from CAPAD 2024 Marine. */
export function runBuildZones(nswPath: string, capadPath: string): FeatureCollection<Polygon | MultiPolygon, ZoneProps> {
  const nsw: Raw[] = JSON.parse(readFileSync(nswPath, 'utf8')).features;
  const capad: Raw[] = JSON.parse(readFileSync(capadPath, 'utf8')).features;
  const others = capad.filter(f => (f.properties?.STATE ?? '').toUpperCase() !== 'NSW');
  return { type: 'FeatureCollection', features: [...convert(nsw, 'nsw-dpi'), ...convert(others, 'capad')] };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [nsw, capad, out] = process.argv.slice(2);
  const fc = runBuildZones(nsw, capad);
  writeFileSync(out, JSON.stringify(fc));
  console.log(`zones: ${fc.features.length} features → ${out}`);
}
