import { backfill, fetchSeaWeather, localSnapshot, timeOfDay } from './snapshot';
import { fish, snap, trip } from './testing';

const LAT = -33.85, LON = 151.28; // Sydney, outside any tide-correction box
const H = 3600;
const AT = Date.UTC(2026, 11, 4, 23, 0) / 1000; // 5 Dec 2026, 10:00 am Sydney
const DAY0 = Date.UTC(2026, 11, 4) / 1000;
const hours = Array.from({ length: 48 }, (_, i) => DAY0 + i * H);

/** Fake Open-Meteo: weather has 12 km/h E wind at AT; sea level rises 5 cm an hour; sea at 21 °C. */
function fakeFetch(urls: string[] = [], fail = (_u: string) => false): typeof fetch {
  return (async (input: string) => {
    const url = String(input);
    urls.push(url);
    if (fail(url)) return { ok: false, status: 500, json: async () => ({}) };
    if (url.includes('api.open-meteo.com/v1/forecast')) {
      return { ok: true, json: async () => ({ utc_offset_seconds: 0, hourly: {
        time: hours, wind_speed_10m: hours.map(t => (t === AT ? 12 : 5)), wind_direction_10m: hours.map(() => 90),
        weather_code: hours.map(() => 3), precipitation: hours.map(() => 0), wind_gusts_10m: hours.map(() => 9),
      } }) };
    }
    const n = new URL(url).searchParams.get('latitude')!.split(',').length;
    const one = { utc_offset_seconds: 0, hourly: {
      time: hours, sea_level_height_msl: hours.map((_, i) => -1 + i * 0.05), wave_height: hours.map(() => 1),
      swell_wave_height: hours.map(() => 1), swell_wave_period: hours.map(() => 8), swell_wave_direction: hours.map(() => 90),
      sea_surface_temperature: hours.map(() => 21),
    } };
    return { ok: true, json: async () => (n === 1 ? one : Array.from({ length: n }, () => one)) };
  }) as unknown as typeof fetch;
}

it('time of day at Sydney dawn, noon, dusk and midnight', () => {
  const local = (h: number, m: number) => Date.UTC(2026, 11, 5, h - 11, m) / 1000; // AEDT is UTC+11
  expect(timeOfDay(LAT, LON, local(5, 30))).toBe('dawn');
  expect(timeOfDay(LAT, LON, local(12, 0))).toBe('day');
  expect(timeOfDay(LAT, LON, local(20, 0))).toBe('dusk');
  expect(timeOfDay(LAT, LON, local(0, 30))).toBe('night');
});
it('local snapshot has moon and time of day but no weather', () => {
  const s = localSnapshot(LAT, LON, AT);
  expect(s).toMatchObject({ at: AT, timeOfDay: 'day', weather: null });
  expect(s.moon).toMatch(/moon|quarter|crescent|gibbous/i);
});
it('sea and weather for the exact hour', async () => {
  const urls: string[] = [];
  const w = await fetchSeaWeather(LAT, LON, AT, fakeFetch(urls));
  expect(w).toMatchObject({ windKmh: 12, windDirDeg: 90, weatherCode: 3, tide: 'rising', seaTempC: 21 });
  expect(w.tideM).toBeCloseTo(-1 + 23 * 0.05, 2);
  expect(urls.every(u => u.includes('start_date=2026-12-04') && u.includes('end_date=2026-12-05'))).toBe(true);
});
it('backfill fills missing weather once back online', async () => {
  const puts: string[] = [];
  const d = { trips: [trip({ place: { name: 'x', lat: LAT, lon: LON }, startConditions: snap(AT, { weather: null }) })],
    catches: [fish({ id: 'a', at: AT }), fish({ id: 'b', at: AT })] };
  const n = await backfill(d, { trip: async t => { puts.push(t.id); }, catch: async c => { puts.push(c.id); expect(c.conditions.weather?.windKmh).toBe(12); } }, AT + H, fakeFetch());
  expect(n).toBe(3);
  expect(puts.sort()).toEqual(['a', 'b', 't1']);
});
it('backfill skips catches older than 92 days and keeps going after a failure', async () => {
  const other = { name: 'y', lat: -33.9, lon: 151.28 };
  const d = { trips: [trip({ place: { name: 'x', lat: LAT, lon: LON }, startConditions: snap(AT, { weather: { tide: null, tideM: null, windKmh: 1, windDirDeg: 0, seaTempC: null, weatherCode: 0 } }) }),
    trip({ id: 't2', place: other, startConditions: snap(AT, { weather: { tide: null, tideM: null, windKmh: 1, windDirDeg: 0, seaTempC: null, weatherCode: 0 } }) })],
    catches: [fish({ id: 'old', at: AT - 100 * 86_400 }), fish({ id: 'bad', tripId: 't2', at: AT }), fish({ id: 'good', at: AT })] };
  const n = await backfill(d, { trip: async () => {}, catch: async () => {} }, AT + H, fakeFetch([], u => u.includes('latitude=-33.9&')));
  expect(n).toBe(1);
});
