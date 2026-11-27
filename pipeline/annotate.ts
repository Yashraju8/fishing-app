import { booleanPointInPolygon, point, pointToPolygonDistance } from '@turf/turf';
import geojsonRbush from 'geojson-rbush';
import KDBush from 'kdbush';
import { around, distance } from 'geokdbush';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import type { SpotProps, ZoneProps, ZoneStatus } from '../src/shared/types';
import { worstZone } from './zones';

export type ZoneFeature = Feature<Polygon | MultiPolygon, ZoneProps>;
export type ZoneIndex = ReturnType<typeof geojsonRbush<Polygon | MultiPolygon, ZoneProps>>;
export interface AmenityPoint { lon: number; lat: number; kind: 'parking' | 'toilets' }
export interface AmenityIndex { tree: KDBush; points: AmenityPoint[] }

const NEAR_M = 100;
const AMENITY_MAX_M = 500;
const SEARCH_PAD_DEG = 0.0015; // a little over 100 m in both directions at Australian latitudes

export function buildZoneIndex(features: ZoneFeature[]): ZoneIndex {
  const tree = geojsonRbush<Polygon | MultiPolygon, ZoneProps>();
  tree.load(features);
  return tree;
}

export function buildAmenityIndex(points: AmenityPoint[]): AmenityIndex {
  const tree = new KDBush(Math.max(points.length, 1));
  for (const p of points) tree.add(p.lon, p.lat);
  tree.finish();
  return { tree, points };
}

function nearestAmenityM(idx: AmenityIndex, lon: number, lat: number, kind: AmenityPoint['kind']): number | undefined {
  if (idx.points.length === 0) return undefined;
  const [id] = around(idx.tree, lon, lat, 1, AMENITY_MAX_M / 1000, (i: number) => idx.points[i].kind === kind);
  if (id === undefined) return undefined;
  const p = idx.points[id];
  return Math.round((distance(lon, lat, p.lon, p.lat) * 1000) / 10) * 10;
}

type Annotation = Pick<SpotProps, 'zone' | 'zoneName' | 'zoneSource' | 'nearNoTake' | 'nearNoTakeSource' | 'parkingM' | 'toiletsM'>;

/** Zone status (worst zone the point sits in), a nearby no-take warning, and walking distance to parking and toilets. */
export function annotateSpot([lon, lat]: [number, number], zones: ZoneIndex, amenities: AmenityIndex): Annotation {
  const pt = point([lon, lat]);
  const candidates = zones.search([lon - SEARCH_PAD_DEG, lat - SEARCH_PAD_DEG, lon + SEARCH_PAD_DEG, lat + SEARCH_PAD_DEG]).features;

  let zone: ZoneStatus = 'none';
  let inside: ZoneFeature | undefined;
  let near: ZoneFeature | undefined;
  for (const z of candidates) {
    if (booleanPointInPolygon(pt, z)) {
      if (worstZone(zone, z.properties.status) !== zone) {
        zone = z.properties.status;
        inside = z;
      }
    } else if (z.properties.status === 'no-take' && !near) {
      if (Math.abs(pointToPolygonDistance(pt, z, { units: 'meters' })) <= NEAR_M) near = z;
    }
  }

  const out: Annotation = { zone };
  if (inside) {
    out.zoneName = inside.properties.name;
    out.zoneSource = inside.properties.source;
  }
  if (near && zone !== 'no-take') {
    out.nearNoTake = near.properties.name;
    out.nearNoTakeSource = near.properties.source;
  }
  const parkingM = nearestAmenityM(amenities, lon, lat, 'parking');
  const toiletsM = nearestAmenityM(amenities, lon, lat, 'toilets');
  if (parkingM !== undefined) out.parkingM = parkingM;
  if (toiletsM !== undefined) out.toiletsM = toiletsM;
  return out;
}
