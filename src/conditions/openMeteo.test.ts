import { fetchConditions, findSeaPoint, seaCandidates } from './openMeteo';
import { bothMock, marineMock, NOW } from './testing';

it('candidates go spot first, then rings outward clockwise from north', () => {
  const c = seaCandidates(-34, 151);
  expect(c).toHaveLength(33);
  expect(c[0]).toEqual([-34, 151]);
  expect(c[1][0]).toBeGreaterThan(-34);       // 2 km north
  expect(c[3][1]).toBeGreaterThan(151);       // 2 km east
  expect(c[9][0]).toBeGreaterThan(c[1][0]);   // 5 km north is further north
});
it('findSeaPoint picks nearest non-null candidate', async () => {
  const p = await findSeaPoint(-33.99, 151.12, marineMock({ nonNullIndexes: [10, 3] }));
  expect(p!.distanceKm).toBeGreaterThan(1.5);
  expect(p!.distanceKm).toBeLessThan(3);
});
it('findSeaPoint returns null when all candidates are null', async () => {
  expect(await findSeaPoint(-33.99, 151.12, marineMock({ nonNullIndexes: [] }))).toBeNull();
});
it('fetchConditions sums past rain only', async () => {
  const c = await fetchConditions(-34.07, 151.15, bothMock({ pastRainMm: [2, 3], futureRainMm: [10] }), new Date(NOW));
  expect(c.rainLast72hMm).toBe(5);
});
it('fetchConditions returns upcoming tides, hours and the sea point', async () => {
  const c = await fetchConditions(-34.07, 151.15, bothMock({}), new Date(NOW));
  expect(c.seaPoint).toEqual({ lat: -34.07, lon: 151.15, distanceKm: 0 });
  expect(c.tides.length).toBeGreaterThanOrEqual(4);
  expect(c.tides.every(t => t.time >= NOW / 1000)).toBe(true);
  expect(c.hours[0]).toMatchObject({ windKmh: 18, gustKmh: 27, windDirDeg: 157, swellM: 1, seaTempC: 21.4 });
  expect(c.utcOffsetSec).toBe(39600);
  expect(c.solunar.majors).toHaveLength(2);
});
it('fetchConditions throws a friendly error when weather fails', async () => {
  const failing = (async () => ({ ok: false, status: 500, json: async () => ({}) })) as unknown as typeof fetch;
  await expect(fetchConditions(-34, 151, failing, new Date(NOW))).rejects.toThrow('Could not load conditions');
});
