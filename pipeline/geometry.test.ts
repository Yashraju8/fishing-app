import { booleanPointInPolygon } from '@turf/turf';
import type { Polygon } from 'geojson';
import { representativePoint } from './geometry';

it('keeps a point as is', () => {
  expect(representativePoint({ type: 'Point', coordinates: [151.1, -34.1] })).toEqual([151.1, -34.1]);
});
it('uses the midpoint of a line', () => {
  const [lon, lat] = representativePoint({ type: 'LineString', coordinates: [[151.0, -34.0], [151.002, -34.0]] });
  expect(lon).toBeCloseTo(151.001, 4);
  expect(lat).toBeCloseTo(-34.0, 4);
});
it('puts a polygon point inside an L-shaped polygon', () => {
  const poly: Polygon = { type: 'Polygon', coordinates: [[[0, 0], [4, 0], [4, 1], [1, 1], [1, 4], [0, 4], [0, 0]]] };
  expect(booleanPointInPolygon(representativePoint(poly), poly)).toBe(true);
});
