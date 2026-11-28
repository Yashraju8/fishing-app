import * as SunCalc from 'suncalc';
import type { Period, SkyEvent } from './types';

const STEP_S = 300;
const DAY_S = 86_400;

/**
 * Solunar bite times for the 24 hours from `day`: majors are 2 h centred on the moon overhead and
 * underfoot (highest and lowest altitude), minors 1 h centred on moonrise and moonset. Worked out from
 * 5-minute samples so it doesn't depend on the phone's time zone.
 */
export function solunarPeriods(day: Date, lat: number, lon: number): { majors: Period[]; minors: Period[] } {
  const start = Math.floor(day.getTime() / 1000);
  const samples: { t: number; alt: number }[] = [];
  for (let t = start; t <= start + DAY_S; t += STEP_S) {
    samples.push({ t, alt: SunCalc.getMoonPosition(new Date(t * 1000), lat, lon).altitude });
  }
  let hi = samples[0], lo = samples[0];
  for (const s of samples) {
    if (s.alt > hi.alt) hi = s;
    if (s.alt < lo.alt) lo = s;
  }
  const minors: Period[] = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    if ((a.alt < 0) !== (b.alt < 0)) {
      const t = Math.round(a.t + ((0 - a.alt) / (b.alt - a.alt)) * (b.t - a.t));
      minors.push({ start: t - 1800, end: t + 1800 });
    }
  }
  const majors = [hi, lo].map(s => ({ start: s.t - 3600, end: s.t + 3600 })).sort((x, y) => x.start - y.start);
  return { majors, minors };
}

const LABELS = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];

export function phaseLabel(phase: number): string {
  return LABELS[Math.round(phase * 8) % 8];
}

export function moonInfo(at: Date): { phase: string; illuminationPct: number } {
  const m = SunCalc.getMoonIllumination(at);
  return { phase: phaseLabel(m.phase), illuminationPct: Math.round(m.fraction * 100) };
}

/** Sunrise, sunset, moonrise and moonset between two times, in time order. Independent of the phone's time zone. */
export function skyEvents(fromUnix: number, toUnix: number, lat: number, lon: number): SkyEvent[] {
  const found: SkyEvent[] = [];
  const add = (d: Date | null | undefined, kind: SkyEvent['kind']) => {
    if (!d || isNaN(d.getTime())) return;
    const time = Math.round(d.getTime() / 1000);
    if (time < fromUnix || time > toUnix) return;
    if (found.some(e => e.kind === kind && Math.abs(e.time - time) < 3600)) return;
    found.push({ time, kind });
  };
  for (let t = fromUnix - DAY_S; t <= toUnix + DAY_S; t += DAY_S / 2) {
    const at = new Date(t * 1000);
    const sun = SunCalc.getTimes(at, lat, lon);
    add(sun.sunrise, 'sunrise');
    add(sun.sunset, 'sunset');
    const moon = SunCalc.getMoonTimes(at, lat, lon) // the solar day around `at`, independent of the phone's time zone;
    add(moon.rise, 'moonrise');
    add(moon.set, 'moonset');
  }
  return found.sort((a, b) => a.time - b.time);
}
