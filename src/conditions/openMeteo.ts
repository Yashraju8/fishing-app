import { tideCorrection } from './tideCorrection';
import { findTideExtremes } from './tides';
import { moonInfo, skyEvents, solunarPeriods } from './solunar';
import type { Conditions, HourRow } from './types';

export class ConditionsError extends Error {}

const RINGS_KM = [2, 5, 11, 22];
const BEARINGS = [0, 45, 90, 135, 180, 225, 270, 315];
const R_KM = 6371;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

function destination(lat: number, lon: number, km: number, bearing: number): [number, number] {
  const d = km / R_KM, b = rad(bearing), p1 = rad(lat), l1 = rad(lon);
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  return [Math.round(deg(p2) * 1e5) / 1e5, Math.round(deg(l2) * 1e5) / 1e5];
}

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dp = rad(lat2 - lat1), dl = rad(lon2 - lon1);
  const a = Math.sin(dp / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dl / 2) ** 2;
  return 2 * R_KM * Math.asin(Math.sqrt(a));
}

/** The spot, then rings at 2, 5, 11 and 22 km, each clockwise from north. */
export function seaCandidates(lat: number, lon: number): [number, number][] {
  const out: [number, number][] = [[lat, lon]];
  for (const km of RINGS_KM) for (const b of BEARINGS) out.push(destination(lat, lon, km, b));
  return out;
}

interface MarineResponse {
  utc_offset_seconds: number;
  hourly: {
    time: number[]; sea_level_height_msl: (number | null)[]; wave_height: (number | null)[];
    swell_wave_height: (number | null)[]; swell_wave_period: (number | null)[]; swell_wave_direction: (number | null)[];
    sea_surface_temperature: (number | null)[];
  };
}
interface WeatherResponse {
  utc_offset_seconds: number;
  hourly: {
    time: number[]; precipitation: number[]; wind_speed_10m: number[]; wind_gusts_10m: number[]; wind_direction_10m: number[];
    temperature_2m?: number[]; apparent_temperature?: number[]; pressure_msl?: number[]; weather_code?: number[]; cloud_cover?: number[];
  };
}

export async function getJson<T>(fetchImpl: typeof fetch, url: string): Promise<T> {
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** A span of whole UTC days (YYYY-MM-DD) to ask for instead of the next 7 days. Open-Meteo keeps 92 past days. */
export interface DayRange { start: string; end: string }

/** Nearest of 33 nearby points that the marine model actually covers (estuary spots often aren't). */
const marineUrl = (pts: [number, number][], range?: DayRange) => 'https://marine-api.open-meteo.com/v1/marine'
  + `?latitude=${pts.map(c => c[0]).join(',')}&longitude=${pts.map(c => c[1]).join(',')}`
  + '&hourly=sea_level_height_msl,wave_height,swell_wave_height,swell_wave_period,swell_wave_direction,sea_surface_temperature'
  + (range ? `&start_date=${range.start}&end_date=${range.end}&timezone=GMT` : '&forecast_days=7&timezone=auto') + '&timeformat=unixtime';

export async function findSeaPoint(lat: number, lon: number, fetchImpl: typeof fetch, range?: DayRange) {
  let cands = seaCandidates(lat, lon);
  let list: MarineResponse[];
  try {
    const json = await getJson<MarineResponse | MarineResponse[]>(fetchImpl, marineUrl(cands, range));
    list = Array.isArray(json) ? json : [json];
  } catch {
    // If the many-point request is refused, at least try the spot itself.
    cands = [cands[0]];
    list = [await getJson<MarineResponse>(fetchImpl, marineUrl(cands, range))];
  }
  let best: { lat: number; lon: number; distanceKm: number; marine: MarineResponse } | null = null;
  list.forEach((m, i) => {
    const valid = m?.hourly?.sea_level_height_msl?.filter(v => v !== null).length ?? 0;
    if (valid < (range ? 2 : 24) || !cands[i]) return;
    const d = distanceKm(lat, lon, cands[i][0], cands[i][1]);
    if (!best || d < best.distanceKm) best = { lat: cands[i][0], lon: cands[i][1], distanceKm: Math.round(d * 10) / 10, marine: m };
  });
  return best as { lat: number; lon: number; distanceKm: number; marine: MarineResponse } | null;
}

export async function fetchConditions(lat: number, lon: number, fetchImpl: typeof fetch = fetch, now: Date = new Date()): Promise<Conditions> {
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
    + '&hourly=temperature_2m,apparent_temperature,precipitation,pressure_msl,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m,wind_direction_10m'
    + '&wind_speed_unit=kmh&past_days=3&forecast_days=7&timezone=auto&timeformat=unixtime';
  const [weatherRes, seaRes] = await Promise.allSettled([
    getJson<WeatherResponse>(fetchImpl, weatherUrl),
    findSeaPoint(lat, lon, fetchImpl),
  ]);
  if (weatherRes.status === 'rejected') throw new ConditionsError('Could not load conditions');
  const w = weatherRes.value;
  const sea = seaRes.status === 'fulfilled' ? seaRes.value : null;
  const nowS = Math.floor(now.getTime() / 1000);

  const marineAt = new Map<number, number>();
  sea?.marine.hourly.time.forEach((t, i) => marineAt.set(t, i));
  const mh = sea?.marine.hourly;
  const pick = (arr: (number | null)[] | undefined, i: number | undefined) => (arr && i !== undefined ? arr[i] ?? null : null);

  const offset = w.utc_offset_seconds;
  const correction = tideCorrection(lat, lon);
  const shift = (correction?.offsetMin ?? 0) * 60;
  /** Sea level at any time, by straight-line interpolation of the hourly model; null outside the data. */
  const seaLevelAt = (t: number): number | null => {
    if (!mh) return null;
    const t0 = Math.floor(t / 3600) * 3600, i0 = marineAt.get(t0);
    const a = pick(mh.sea_level_height_msl, i0);
    if (t === t0) return a;
    const b = pick(mh.sea_level_height_msl, marineAt.get(t0 + 3600));
    if (a === null || b === null) return null;
    return a + (b - a) * ((t - t0) / 3600);
  };
  const num = (arr: number[] | undefined, i: number, fallback = 0) => arr?.[i] ?? fallback;

  const hourStart = Math.floor(nowS / 3600) * 3600;
  const hours: HourRow[] = [];
  let rain = 0;
  w.hourly.time.forEach((t, i) => {
    if (t < hourStart) {
      if (t >= hourStart - 72 * 3600) rain += w.hourly.precipitation[i] ?? 0;
      return;
    }
    if (t >= hourStart + 48 * 3600) return;
    const mi = marineAt.get(t);
    const tide = seaLevelAt(t - shift);
    hours.push({
      time: t, windKmh: Math.round(w.hourly.wind_speed_10m[i]), gustKmh: Math.round(w.hourly.wind_gusts_10m[i]),
      windDirDeg: w.hourly.wind_direction_10m[i],
      waveM: pick(mh?.wave_height, mi), swellM: pick(mh?.swell_wave_height, mi), swellPeriodS: pick(mh?.swell_wave_period, mi),
      swellDirDeg: pick(mh?.swell_wave_direction, mi), seaTempC: pick(mh?.sea_surface_temperature, mi),
      rainMm: w.hourly.precipitation[i] ?? 0,
      tempC: num(w.hourly.temperature_2m, i), feelsC: num(w.hourly.apparent_temperature, i),
      pressureHpa: num(w.hourly.pressure_msl, i), weatherCode: num(w.hourly.weather_code, i),
      cloudPct: num(w.hourly.cloud_cover, i),
      tideM: tide === null ? null : Math.round(tide * 100) / 100,
    });
  });

  const end = hourStart + 48 * 3600;
  const localMidnight = Math.floor((nowS + offset) / 86_400) * 86_400 - offset;
  // Three local days cover any 48-hour window; keep the periods that touch it.
  const days = [0, 1, 2].map(d => solunarPeriods(new Date((localMidnight + d * 86_400) * 1000), lat, lon));
  const inWindow = (p: { start: number; end: number }) => p.end > hourStart && p.start < end;
  const uniq = (list: { start: number; end: number }[]) =>
    list.filter((p, i) => !list.slice(0, i).some(q => Math.abs(q.start - p.start) < 3600));
  const solunar = {
    majors: uniq(days.flatMap(d => d.majors).filter(inWindow)),
    minors: uniq(days.flatMap(d => d.minors).filter(inWindow)),
  };
  return {
    fetchedAt: nowS,
    utcOffsetSec: offset,
    seaPoint: sea ? { lat: sea.lat, lon: sea.lon, distanceKm: sea.distanceKm } : null,
    tideCorrection: correction,
    tides: sea
      ? findTideExtremes(sea.marine.hourly.time, sea.marine.hourly.sea_level_height_msl)
          .map(t => ({ ...t, time: t.time + shift }))
          .filter(t => t.time >= nowS - 3600)
      : [],
    hours,
    sky: skyEvents(hourStart, end, lat, lon),
    rainLast72hMm: Math.round(rain * 10) / 10,
    moon: moonInfo(now),
    solunar,
  };
}
