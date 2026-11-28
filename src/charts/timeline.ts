import type { Conditions, SkyEvent } from '../conditions/types';

/** One shared hour axis for every chart: column i is the hour starting at hours[i]. */
export interface Timeline { start: number; hours: number[]; colW: number; offset: number; now: number }

export const COL_W = 42;

export function makeTimeline(c: Conditions, colW = COL_W, now = Math.floor(Date.now() / 1000)): Timeline {
  const hours = c.hours.map(h => h.time);
  return { start: hours[0] ?? c.fetchedAt, hours, colW, offset: c.utcOffsetSec, now };
}

export const widthOf = (tl: Timeline) => tl.hours.length * tl.colW;

/** px from the left edge of the chart. */
export const xOf = (tl: Timeline, unix: number) => ((unix - tl.start) / 3600) * tl.colW;

/** Centre of column i. */
export const colX = (tl: Timeline, i: number) => i * tl.colW + tl.colW / 2;

/** The column holding `unix`, or -1 when it's outside the chart. */
export function colOf(tl: Timeline, unix: number): number {
  const i = Math.floor((unix - tl.start) / 3600);
  return i >= 0 && i < tl.hours.length ? i : -1;
}

const localHour = (unix: number, offset: number) => new Date((unix + offset) * 1000).getUTCHours();

/** "8 pm" at the spot. */
export function hourLabel(unix: number, offset: number): string {
  const h = localHour(unix, offset);
  return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'am' : 'pm'}`;
}

/** px of each local midnight inside the chart (not the left edge). */
export function midnights(tl: Timeline): number[] {
  return tl.hours.flatMap((t, i) => (i > 0 && localHour(t, tl.offset) === 0 ? [i * tl.colW] : []));
}

/** True when the sun is down at `unix`, judged from the nearest sunrise and sunset. */
export function isNight(unix: number, sky: SkyEvent[]): boolean {
  const sun = sky.filter(e => e.kind === 'sunrise' || e.kind === 'sunset');
  const before = sun.filter(e => e.time <= unix).pop();
  if (before) return before.kind === 'sunset';
  const after = sun.find(e => e.time > unix);
  return after?.kind === 'sunrise';
}

/** Night as px ranges [from, to], clipped to the chart. */
export function nightBands(tl: Timeline, sky: SkyEvent[]): [number, number][] {
  const w = widthOf(tl);
  const sun = sky.filter(e => e.kind === 'sunrise' || e.kind === 'sunset').sort((a, b) => a.time - b.time);
  const bands: [number, number][] = [];
  let from: number | null = isNight(tl.start, sky) ? 0 : null;
  for (const e of sun) {
    const x = xOf(tl, e.time);
    if (e.kind === 'sunset' && from === null) from = x;
    if (e.kind === 'sunrise' && from !== null) { bands.push([from, x]); from = null; }
  }
  if (from !== null) bands.push([from, w]);
  return bands
    .map(([a, b]) => [Math.max(0, a), Math.min(w, b)] as [number, number])
    .filter(([a, b]) => b > a);
}

/** About `count` round tick values inside [lo, hi], centred on the range. */
export function niceTicks(lo: number, hi: number, count: number): number[] {
  if (!(hi > lo)) return [Math.round(lo * 100) / 100];
  const raw = (hi - lo) / (count + 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw)!;
  const mid = (lo + hi) / 2;
  const build = (centre: number) => Array.from({ length: count }, (_, j) => {
    const v = Math.round((centre + (j - (count - 1) / 2) * step) * 1e6) / 1e6;
    return v === 0 ? 0 : v;
  });
  // Whole multiples of the step when they fit; otherwise half-step offsets (e.g. 1007, 1009, 1011).
  const whole = build(Math.round(mid / step) * step);
  const ticks = whole.every(v => v >= lo && v <= hi) ? whole : build(Math.round(mid / (step / 2)) * (step / 2)).filter(v => v >= lo && v <= hi);
  return ticks;
}
