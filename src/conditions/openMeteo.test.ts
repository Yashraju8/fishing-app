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
  expect(c.solunar.majors.length).toBeGreaterThanOrEqual(3); // both days (Phase 3)
});
it('fetchConditions throws a friendly error when weather fails', async () => {
  const failing = (async () => ({ ok: false, status: 500, json: async () => ({}) })) as unknown as typeof fetch;
  await expect(fetchConditions(-34, 151, failing, new Date(NOW))).rejects.toThrow('Could not load conditions');
});

it('rain total only covers the last 72 hours', async () => {
  const now = NOW / 1000;
  const time = Array.from({ length: 96 + 24 }, (_, i) => now - 96 * 3600 + i * 3600);
  const precipitation = time.map(t => (t === now - 90 * 3600 ? 10 : t === now - 10 * 3600 ? 2 : 0));
  const weather = { utc_offset_seconds: 39600, hourly: { time, precipitation, wind_speed_10m: time.map(() => 10), wind_gusts_10m: time.map(() => 15), wind_direction_10m: time.map(() => 90) } };
  const f = (async (url: string) => ({ ok: true, status: 200, json: async () => (String(url).includes('marine-api') ? [] : weather) })) as unknown as typeof fetch;
  expect((await fetchConditions(-34, 151, f, new Date(NOW))).rainLast72hMm).toBe(2);
});
it('falls back to the spot alone if the many-point marine request fails', async () => {
  const single = marineMock({ nonNullIndexes: [0] });
  const f = (async (url: string) => {
    if (String(url).includes('latitude=') && String(url).split('latitude=')[1].split('&')[0].includes(',')) return { ok: false, status: 400, json: async () => ({}) };
    const r = await (single as any)(url);
    return { ok: true, status: 200, json: async () => (await r.json())[0] };
  }) as unknown as typeof fetch;
  const p = await findSeaPoint(-34.07, 151.15, f);
  expect(p?.distanceKm).toBe(0);
});

it('keeps a tide from the last hour so an early model cannot hide it', async () => {
  const c = await fetchConditions(-32.92, 151.78, bothMock({}), new Date(NOW + 3.5 * 3600 * 1000)); // outside any tide correction
  // sine high is at ~3.1 h after NOW; asked at 3.5 h it is 24 min old and still listed
  expect(c.tides[0].kind).toBe('high');
  expect(c.tides[0].time).toBeLessThan(NOW / 1000 + 3.5 * 3600);
});

it('shifts tide times by the area correction and says so', async () => {
  const raw = await fetchConditions(-32.92, 151.78, bothMock({}), new Date(NOW));
  const fixed = await fetchConditions(-34.0695, 151.1301, bothMock({}), new Date(NOW));
  expect(raw.tideCorrection).toBeNull();
  expect(fixed.tideCorrection).toEqual({ name: 'Sydney estuaries', offsetMin: 30 });
  expect(fixed.tides[0].time - raw.tides[0].time).toBe(1800);
});

// Phase 3: 48 hours of richer rows.
const sine = (t: number) => Math.round(Math.sin(((t - NOW / 1000) / 3600) * (2 * Math.PI / 12.42)) * 100) / 100;

it('hours start at the current hour and run 48 rows', async () => {
  const c = await fetchConditions(-34.07, 151.15, bothMock({}), new Date(NOW + 20 * 60 * 1000));
  expect(c.hours[0].time).toBe(NOW / 1000);
  expect(c.hours).toHaveLength(48);
  expect(c.hours[47].time).toBe(NOW / 1000 + 47 * 3600);
});
it('hours carry temperature, feels like, pressure, weather code and cloud', async () => {
  const c = await fetchConditions(-34.07, 151.15, bothMock({}), new Date(NOW));
  expect(c.hours[0]).toMatchObject({ tempC: 21, feelsC: 20, pressureHpa: 1012.3, weatherCode: 61, cloudPct: 80 });
});
it('hourly tide height is shifted by the tide correction', async () => {
  const fixed = await fetchConditions(-34.0695, 151.1301, bothMock({}), new Date(NOW));
  const raw = await fetchConditions(-32.92, 151.78, bothMock({}), new Date(NOW));
  const t2 = NOW / 1000 + 2 * 3600;
  expect(fixed.hours[2].tideM).toBe(Math.round(((sine(t2 - 3600) + sine(t2)) / 2) * 100) / 100);
  expect(raw.hours[2].tideM).toBe(sine(t2));
});
it('hourly tide height is null without a sea point', async () => {
  const noSea = (async (url: string) => {
    const r = await (bothMock({}) as any)(url);
    return String(url).includes('marine-api') ? { ok: true, status: 200, json: async () => [] } : r;
  }) as unknown as typeof fetch;
  const c = await fetchConditions(-34.07, 151.15, noSea, new Date(NOW));
  expect(c.seaPoint).toBeNull();
  expect(c.hours.every(h => h.tideM === null)).toBe(true);
});
it('solunar covers both days', async () => {
  const c = await fetchConditions(-34.07, 151.15, bothMock({}), new Date(NOW));
  const start = c.hours[0].time, end = c.hours[47].time + 3600;
  expect(c.solunar.majors.length).toBeGreaterThanOrEqual(3);
  expect(c.solunar.majors.every(p => p.end > start && p.start < end)).toBe(true);
  expect(c.solunar.majors.some(p => p.start > start + 24 * 3600)).toBe(true);
});
it('sky events cover the 48 hours', async () => {
  const c = await fetchConditions(-34.07, 151.15, bothMock({}), new Date(NOW));
  expect(c.sky.filter(e => e.kind === 'sunrise')).toHaveLength(2);
  expect(c.sky.filter(e => e.kind === 'sunset')).toHaveLength(2);
});
