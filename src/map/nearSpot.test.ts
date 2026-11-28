import { nearestSpot, pxForKm } from './nearSpot';

it('nearestSpot picks the closest within 1 km', () => {
  const a = { lon: 151.13, lat: -34.07, props: { id: 'a' } as any }, b = { lon: 151.135, lat: -34.07, props: { id: 'b' } as any };
  expect(nearestSpot([a, b], 151.134, -34.07)?.id).toBe('b');
  expect(nearestSpot([a, b], 151.2, -34.07)).toBeNull();
  expect(nearestSpot([], 151.2, -34.07)).toBeNull();
});

it('pxForKm grows with zoom and covers 1 km on screen', () => {
  // MapLibre's world is 512 px wide at zoom 0, so at zoom 14 near Sydney it's ~3.96 m per pixel: 1 km ≈ 252 px.
  expect(pxForKm(1, -34, 14)).toBeGreaterThan(245);
  expect(pxForKm(1, -34, 14)).toBeLessThan(260);
  expect(pxForKm(1, -34, 15)).toBeCloseTo(2 * pxForKm(1, -34, 14), 5);
});
