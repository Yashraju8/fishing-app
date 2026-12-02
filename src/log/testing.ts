import type { Catch, Snapshot, Trip } from './types';

/** Test helpers: a trip and a catch with sensible defaults. Times are unix seconds. */
export const T = Date.UTC(2026, 11, 5, 19, 0) / 1000; // 6 Dec 2026, 6:00 am Sydney

export const snap = (at: number, over: Partial<Snapshot> = {}): Snapshot => ({ at, timeOfDay: 'dawn', moon: 'Full moon', weather: null, ...over });

export const trip = (over: Partial<Trip> = {}): Trip => ({
  id: 't1', place: { name: 'Wallys Wharf', spotId: 's1', lat: -34.05, lon: 151.1 }, start: T, end: null,
  startConditions: snap(T), updatedAt: T * 1000, ...over,
});

export const fish = (over: Partial<Catch> = {}): Catch => ({
  id: 'c1', tripId: 't1', at: T + 1800, species: 'dflat', lengthCm: 41, kept: true, bait: 'prawn',
  conditions: snap(T + 1800), updatedAt: (T + 1800) * 1000, ...over,
});

/** A fake Open-Meteo for any requested days: wind 12 km/h E, sea level rising, sea 21 °C. */
export function fakeOpenMeteo(): typeof fetch {
  return (async (input: string) => {
    const url = new URL(String(input));
    const start = Date.parse(`${url.searchParams.get('start_date') ?? '2026-12-05'}T00:00:00Z`) / 1000;
    const hours = Array.from({ length: 72 }, (_, i) => start + i * 3600);
    if (url.hostname === 'api.open-meteo.com') {
      return { ok: true, json: async () => ({ utc_offset_seconds: 0, hourly: {
        time: hours, wind_speed_10m: hours.map(() => 12), wind_direction_10m: hours.map(() => 90), weather_code: hours.map(() => 1),
      } }) };
    }
    const n = url.searchParams.get('latitude')!.split(',').length;
    const one = { utc_offset_seconds: 0, hourly: {
      time: hours, sea_level_height_msl: hours.map((_, i) => i * 0.01), wave_height: hours.map(() => 1), swell_wave_height: hours.map(() => 1),
      swell_wave_period: hours.map(() => 8), swell_wave_direction: hours.map(() => 90), sea_surface_temperature: hours.map(() => 21),
    } };
    return { ok: true, json: async () => (n === 1 ? one : Array.from({ length: n }, () => one)) };
  }) as unknown as typeof fetch;
}

/** No signal. */
export const offline = (async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
