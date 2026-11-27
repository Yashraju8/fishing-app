import type { SpotType } from '../src/shared/types';

export type Tags = Record<string, string>;

const MIN_LAKE_AREA_M2 = 50_000;

/** Decide which kind of fishing spot an OSM feature is, or null to drop it. First match wins. */
export function classifyOsm(tags: Tags, areaM2?: number): SpotType | null {
  if (tags.man_made === 'pier') return 'jetty';
  if (tags.man_made === 'breakwater' || tags.man_made === 'groyne') return 'breakwall';
  if (tags.natural === 'beach') return 'beach';
  if (tags.leisure === 'slipway') return 'boat_ramp';
  if (tags.leisure === 'fishing') return 'fishing_spot';
  if (
    tags.natural === 'water' &&
    (tags.water === 'lake' || tags.water === 'reservoir') &&
    tags.name &&
    (areaM2 ?? 0) >= MIN_LAKE_AREA_M2
  ) {
    return 'lake';
  }
  return null;
}

export function isAmenity(tags: Tags): 'parking' | 'toilets' | null {
  if (tags.amenity === 'parking') return 'parking';
  if (tags.amenity === 'toilets') return 'toilets';
  return null;
}
