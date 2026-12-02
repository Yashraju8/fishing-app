import type { SelectedPlace, SpotProps } from '../shared/types';
import { fish, T, trip } from './testing';
import { openTrip, placeFromPosition, placeFromSelected, samePlace, spotTitle, staleEnd, sydneyDay, sydneyOffset } from './trips';

const H = 3600;
const spot = (over: Partial<SpotProps> = {}): SpotProps => ({ id: 's1', type: 'jetty', zone: 'none', name: 'Wallys Wharf', ...over });

it('a trip is open until 3 hours after its last activity', () => {
  const d = { trips: [trip()], catches: [fish({ at: T + 2 * H })] };
  expect(openTrip(d, T + 4 * H + 59 * 60)?.id).toBe('t1');
  expect(openTrip(d, T + 5 * H + 60)).toBeNull();
  expect(staleEnd(d.trips[0], d.catches, T + 5 * H + 60)).toBe(T + 2 * H);
  expect(staleEnd(d.trips[0], d.catches, T + 4 * H)).toBeNull();
});
it('a trip with no fish ends 3 hours after it started', () => {
  expect(staleEnd(trip(), [], T + 3 * H + 1)).toBe(T);
});
it('a closed trip keeps its end', () => {
  expect(staleEnd(trip({ end: T + H }), [], T + 10)).toBe(T + H);
  expect(openTrip({ trips: [trip({ end: T + H })], catches: [] }, T + 2 * H)).toBeNull();
});
it('a trip left open overnight is not the open trip next morning', () => {
  const d = { trips: [trip()], catches: [fish({ at: T + H })] };
  expect(openTrip(d, T + 24 * H)).toBeNull();
});
it('deleted trips and fish are ignored', () => {
  expect(openTrip({ trips: [trip({ deleted: true })], catches: [] }, T + 60)).toBeNull();
  expect(staleEnd(trip(), [fish({ at: T + 2 * H, deleted: true })], T + 3 * H + 60)).toBe(T);
});
it('a spot place takes the spot name', () => {
  const p: SelectedPlace = { kind: 'spot', lat: -34.05, lon: 151.1, spot: spot() };
  expect(placeFromSelected(p)).toEqual({ name: 'Wallys Wharf', spotId: 's1', lat: -34.05, lon: 151.1 });
  expect(placeFromSelected({ ...p, spot: spot({ name: undefined }) }).name).toBe(spotTitle(spot({ name: undefined })));
  expect(spotTitle(spot({ name: undefined }))).toBe('Jetty / pier');
});
it('a tapped point is near its spot or unnamed', () => {
  expect(placeFromSelected({ kind: 'point', lat: -34, lon: 151, zone: null, nearSpot: spot() }).name).toBe('near Wallys Wharf');
  expect(placeFromSelected({ kind: 'point', lat: -34, lon: 151, zone: null, nearSpot: null })).toEqual({ name: 'Unnamed place', lat: -34, lon: 151 });
});
it('a phone position is near a spot only within 2 km', () => {
  const at = (km: number) => ({ lat: -34 - km / 111.2, lon: 151, props: spot({ name: 'X' }) });
  expect(placeFromPosition(-34, 151, [at(1.5)]).name).toBe('near X');
  expect(placeFromPosition(-34, 151, [at(2.5)]).name).toBe('Unnamed place');
});
it('places match by spot, or within 100 m without one', () => {
  expect(samePlace({ name: 'a', spotId: 's1', lat: 0, lon: 0 }, { name: 'b', spotId: 's1', lat: 1, lon: 1 })).toBe(true);
  expect(samePlace({ name: 'a', lat: -34, lon: 151 }, { name: 'b', lat: -34.0005, lon: 151 })).toBe(true);
  expect(samePlace({ name: 'a', lat: -34, lon: 151 }, { name: 'b', lat: -34.002, lon: 151 })).toBe(false);
  expect(samePlace({ name: 'a', spotId: 's1', lat: -34, lon: 151 }, { name: 'b', lat: -34, lon: 151 })).toBe(false);
});
it('sydney day follows Sydney midnight', () => {
  expect(sydneyDay(Date.UTC(2026, 11, 5, 13, 30) / 1000)).toBe('2026-12-06');
  expect(sydneyDay(Date.UTC(2026, 11, 5, 12, 30) / 1000)).toBe('2026-12-05');
});
it('sydney offset follows daylight saving', () => {
  expect(sydneyOffset(Date.UTC(2026, 11, 5) / 1000)).toBe(11 * 3600);
  expect(sydneyOffset(Date.UTC(2026, 6, 5) / 1000)).toBe(10 * 3600);
});
