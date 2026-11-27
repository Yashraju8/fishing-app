import { readFileSync } from 'node:fs';
import { annotateSpot, buildAmenityIndex, buildZoneIndex } from './annotate';

const zonesFc = JSON.parse(readFileSync('pipeline/fixtures/zones-sample.geojson', 'utf8'));
const zones = buildZoneIndex(zonesFc.features);
const amenities = buildAmenityIndex([{ lon: 151.13, lat: -34.0692, kind: 'parking' }]);

const PIER_INSIDE: [number, number] = [151.13, -34.0713];
const PIER_OUTSIDE: [number, number] = [151.13, -34.07028]; // ~80 m north of the reserve edge
const FAR_POINT: [number, number] = [151.2, -34.1];

it('pier inside Shiprock is no-take', () => {
  expect(annotateSpot(PIER_INSIDE, zones, amenities)).toMatchObject({
    zone: 'no-take', zoneName: 'Shiprock Aquatic Reserve', zoneSource: 'nsw-dpi',
  });
});
it('pier 80 m outside is flagged near no-take, with parking 120 m away', () => {
  const a = annotateSpot(PIER_OUTSIDE, zones, amenities);
  expect(a).toMatchObject({ zone: 'none', nearNoTake: 'Shiprock Aquatic Reserve', parkingM: 120 });
  expect(a.toiletsM).toBeUndefined();
});
it('a no-take spot is not also flagged as near', () => {
  expect(annotateSpot(PIER_INSIDE, zones, amenities).nearNoTake).toBeUndefined();
});
it('no amenity within 500 m leaves distances unset', () => {
  const a = annotateSpot(FAR_POINT, zones, amenities);
  expect(a.parkingM).toBeUndefined();
  expect(a.zone).toBe('none');
  expect(a.nearNoTake).toBeUndefined();
});

it('records which dataset the nearby no-take zone came from', () => {
  expect(annotateSpot(PIER_OUTSIDE, zones, amenities).nearNoTakeSource).toBe('nsw-dpi');
});
