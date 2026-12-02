import * as SunCalc from 'suncalc';
import { findSeaPoint, getJson, type DayRange } from '../conditions/openMeteo';
import { moonInfo } from '../conditions/solunar';
import { tideCorrection } from '../conditions/tideCorrection';
import type { Catch, LogData, SeaWeather, Snapshot, TimeOfDay, Trip } from './types';

const H = 3600;
/** Open-Meteo keeps this many past days of weather and sea data. */
export const MAX_PAST_DAYS = 92;

/** Within an hour of sunrise is dawn, of sunset dusk; between sunset and sunrise is night. */
export function timeOfDay(lat: number, lon: number, at: number): TimeOfDay {
  // SunCalc gives the sunrise and sunset of the solar day nearest `at` at this longitude.
  const near = (t: Date | null) => (t ? Math.abs(at - t.getTime() / 1000) <= H : false);
  const day = SunCalc.getTimes(new Date(at * 1000), lat, lon);
  if (near(day.sunrise)) return 'dawn';
  if (near(day.sunset)) return 'dusk';
  const rise = day.sunrise?.getTime() ?? 0, set = day.sunset?.getTime() ?? 0;
  const ms = at * 1000;
  if (rise < set) return ms > rise && ms < set ? 'day' : 'night';
  return ms > set && ms < rise ? 'night' : 'day';
}

/** What the phone can work out on its own: time of day and moon. Weather comes later. */
export const localSnapshot = (lat: number, lon: number, at: number): Snapshot =>
  ({ at, timeOfDay: timeOfDay(lat, lon, at), moon: moonInfo(new Date(at * 1000)).phase, weather: null });

interface Hourly { time: number[]; wind_speed_10m: number[]; wind_direction_10m: number[]; weather_code: number[] }

const ymd = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);

/** Sea and weather for the hour of `at`, now or up to 92 days later. */
export async function fetchSeaWeather(lat: number, lon: number, at: number, fetchImpl: typeof fetch = fetch): Promise<SeaWeather> {
  const range: DayRange = { start: ymd(at - 3 * H), end: ymd(at + 3 * H) };
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
    + '&hourly=wind_speed_10m,wind_direction_10m,weather_code&wind_speed_unit=kmh&timezone=GMT&timeformat=unixtime'
    + `&start_date=${range.start}&end_date=${range.end}`;
  const [w, sea] = await Promise.all([
    getJson<{ hourly: Hourly }>(fetchImpl, url),
    findSeaPoint(lat, lon, fetchImpl, range).catch(() => null),
  ]);
  const hour = Math.floor(at / H) * H;
  const i = w.hourly.time.indexOf(hour);
  if (i < 0) throw new Error('No weather for that hour');

  const mh = sea?.marine.hourly;
  const at_ = new Map<number, number>(mh?.time.map((t, j) => [t, j]) ?? []);
  const level = (t: number): number | null => {
    if (!mh) return null;
    const t0 = Math.floor(t / H) * H;
    const a = mh.sea_level_height_msl[at_.get(t0) ?? -1] ?? null;
    const b = mh.sea_level_height_msl[at_.get(t0 + H) ?? -1] ?? null;
    if (a === null) return null;
    return b === null || t === t0 ? a : a + (b - a) * ((t - t0) / H);
  };
  const shift = (tideCorrection(lat, lon)?.offsetMin ?? 0) * 60;
  const now = level(at - shift), next = level(at - shift + H);
  return {
    windKmh: Math.round(w.hourly.wind_speed_10m[i]),
    windDirDeg: w.hourly.wind_direction_10m[i],
    weatherCode: w.hourly.weather_code[i],
    tideM: now === null ? null : Math.round(now * 100) / 100,
    tide: now === null || next === null || next === now ? null : next > now ? 'rising' : 'falling',
    seaTempC: mh?.sea_surface_temperature[at_.get(hour) ?? -1] ?? null,
  };
}

/** Fill in sea and weather that couldn't be fetched at the time. Returns how many records it filled. */
export async function backfill(
  d: LogData, put: { trip(t: Trip): Promise<void>; catch(c: Catch): Promise<void> }, now: number, fetchImpl: typeof fetch = fetch,
): Promise<number> {
  const recent = (at: number) => now - at <= MAX_PAST_DAYS * 86_400;
  const trips = new Map(d.trips.map(t => [t.id, t]));
  let filled = 0;
  for (const t of d.trips) {
    if (t.deleted || t.startConditions.weather || !recent(t.start)) continue;
    try {
      const weather = await fetchSeaWeather(t.place.lat, t.place.lon, t.start, fetchImpl);
      await put.trip({ ...t, startConditions: { ...t.startConditions, weather }, updatedAt: Date.now() });
      filled++;
    } catch { /* try again next time */ }
  }
  for (const c of d.catches) {
    const t = trips.get(c.tripId);
    if (!t || c.deleted || c.conditions.weather || !recent(c.at)) continue;
    try {
      const weather = await fetchSeaWeather(t.place.lat, t.place.lon, c.at, fetchImpl);
      await put.catch({ ...c, conditions: { ...c.conditions, weather }, updatedAt: Date.now() });
      filled++;
    } catch { /* try again next time */ }
  }
  return filled;
}
