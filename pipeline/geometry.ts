import { along, length, lineString, pointOnFeature } from '@turf/turf';
import type { Geometry } from 'geojson';

/** One point that stands for a feature: lines use their midpoint, polygons a point guaranteed inside. */
export function representativePoint(geom: Geometry): [number, number] {
  switch (geom.type) {
    case 'Point':
      return [geom.coordinates[0], geom.coordinates[1]];
    case 'LineString': {
      const line = lineString(geom.coordinates);
      return along(line, length(line) / 2).geometry.coordinates as [number, number];
    }
    case 'MultiLineString': {
      const longest = geom.coordinates.reduce((a, b) => (length(lineString(b)) > length(lineString(a)) ? b : a));
      return representativePoint({ type: 'LineString', coordinates: longest });
    }
    default:
      return pointOnFeature(geom).geometry.coordinates as [number, number];
  }
}
