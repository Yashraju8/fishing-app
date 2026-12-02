import { catchMarkers } from './markers';
import { fish, T, trip } from './testing';

const L = { name: 'Lilli Pilli', spotId: 's2', lat: -34.07, lon: 151.12 };
it('markers group catches by place and flag PB places', () => {
  const d = {
    trips: [trip(), trip({ id: 't2', start: T + 86_400 }), trip({ id: 't3', place: L })],
    catches: [fish({ id: 'a', lengthCm: 41 }), fish({ id: 'b', tripId: 't2', lengthCm: 38 }), fish({ id: 'c', tripId: 't3', species: 'ybream', lengthCm: 25 })],
  };
  const fc = catchMarkers(d);
  expect(fc.type).toBe('FeatureCollection');
  const byName = Object.fromEntries(fc.features.map(f => [f.properties.name, f]));
  expect(byName['Wallys Wharf'].properties).toEqual({ name: 'Wallys Wharf', fish: 2, pb: true });
  expect(byName['Wallys Wharf'].geometry.coordinates).toEqual([151.1, -34.05]);
  expect(byName['Lilli Pilli'].properties).toEqual({ name: 'Lilli Pilli', fish: 1, pb: true });
});
it('a place is not a PB place when its fish were beaten elsewhere', () => {
  const d = { trips: [trip(), trip({ id: 't3', place: L })], catches: [fish({ id: 'a', lengthCm: 41 }), fish({ id: 'b', tripId: 't3', lengthCm: 50 })] };
  const byName = Object.fromEntries(catchMarkers(d).features.map(f => [f.properties.name, f.properties]));
  expect(byName['Wallys Wharf'].pb).toBe(false);
  expect(byName['Lilli Pilli'].pb).toBe(true);
});
it('a blank trip’s place shows 0 fish', () => {
  expect(catchMarkers({ trips: [trip()], catches: [] }).features[0].properties).toEqual({ name: 'Wallys Wharf', fish: 0, pb: false });
});
it('deleted fish and trips don’t count', () => {
  const d = { trips: [trip(), trip({ id: 't3', place: L, deleted: true })], catches: [fish({ deleted: true })] };
  const fc = catchMarkers(d);
  expect(fc.features).toHaveLength(1);
  expect(fc.features[0].properties.fish).toBe(0);
});
