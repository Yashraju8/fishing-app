import { isNight } from '../charts/timeline';
import type { Conditions } from '../conditions/types';

export const TIDE_PREFS = ['moving', 'rising', 'falling', 'runout-end', 'change', 'high'] as const;
export const TIME_PREFS = ['dawn-dusk', 'night'] as const;
export type TidePref = (typeof TIDE_PREFS)[number];
export type TimePref = (typeof TIME_PREFS)[number];
/** What a fish's card says it likes, as structured values. Empty lists mean "any". */
export interface BitePrefs { tide: TidePref[]; time: TimePref[] }

const H = 3600;
/** 1 within ±full of `centre`, falling in a straight line to 0 at ±zero (seconds). */
const bump = (t: number, centre: number, full: number, zero: number) => {
  const d = Math.abs(t - centre);
  return d <= full ? 1 : Math.max(0, 1 - (d - full) / (zero - full));
};
const best = (xs: number[]) => (xs.length ? Math.max(...xs) : 0);

interface Parts { dawnDusk: number; dawn: boolean; night: boolean; moon: 0 | 9 | 18; tideFrac: number | null; rising: boolean | null; change: number; runoutEnd: number; nearHigh: number }

function partsAt(c: Conditions, t: number): Parts {
  const sun = c.sky.filter(e => e.kind === 'sunrise' || e.kind === 'sunset');
  const dd = sun.map(e => ({ v: bump(t, e.time, 0.75 * H, 2 * H), dawn: e.kind === 'sunrise' }));
  const top = dd.reduce((a, b) => (b.v > a.v ? b : a), { v: 0, dawn: false });
  const inP = (ps: { start: number; end: number }[]) => ps.some(p => t >= p.start && t <= p.end);
  const moon = inP(c.solunar.majors) ? 18 : inP(c.solunar.minors) ? 9 : 0;
  const tides = [...c.tides].sort((a, b) => a.time - b.time);
  const prev = tides.filter(x => x.time <= t).pop(), next = tides.find(x => x.time > t);
  return {
    dawnDusk: top.v, dawn: top.dawn, night: isNight(t, c.sky), moon,
    tideFrac: prev && next ? (t - prev.time) / (next.time - prev.time) : null,
    rising: prev ? prev.kind === 'low' : next ? next.kind === 'high' : null,
    change: best(tides.map(x => bump(t, x.time, 0.5 * H, 1.5 * H))),
    runoutEnd: best(tides.filter(x => x.kind === 'low').map(x => bump(t, x.time - 0.6 * H, 0.9 * H, 2.2 * H))),
    nearHigh: best(tides.filter(x => x.kind === 'high').map(x => bump(t, x.time, H, 2.5 * H))),
  };
}

function score(p: Parts, prefs: BitePrefs | null): number {
  let s = 10 + p.moon;
  if (!prefs) return Math.round(Math.min(100, s + 30 * p.dawnDusk + 15 * p.change));
  s += (prefs.time.includes('dawn-dusk') ? 40 : 30) * p.dawnDusk;
  if (prefs.time.includes('night') && p.night) s += 15;
  for (const t of prefs.tide) {
    if (t === 'moving' && p.tideFrac !== null) s += 25 * Math.sin(Math.PI * p.tideFrac);
    if (t === 'rising' && p.rising === true) s += 25;
    if (t === 'falling' && p.rising === false) s += 25;
    if (t === 'runout-end') s += 40 * p.runoutEnd;
    if (t === 'change') s += 30 * p.change;
    if (t === 'high') s += 30 * p.nearHigh;
  }
  return Math.round(Math.min(100, Math.max(0, s)));
}

/** One 0–100 score per hour row, taken at the middle of the hour. Null prefs = any fish. */
export function goodTimes(c: Conditions, prefs: BitePrefs | null): number[] {
  return c.hours.map(h => score(partsAt(c, h.time + 1800), prefs));
}

export type Band = 'good' | 'ok' | 'quiet';
export const band = (s: number): Band => (s >= 65 ? 'good' : s >= 40 ? 'ok' : 'quiet');

function why(c: Conditions, t: number): string {
  const p = partsAt(c, t);
  const out: string[] = [];
  if (p.dawnDusk > 0) out.push(p.dawn ? 'Dawn' : 'Dusk');
  if (p.change > 0.5) out.push('tide turning');
  else if (p.rising !== null) out.push(p.rising ? 'tide rising' : 'tide falling');
  if (p.moon === 18) out.push('moon feeding time');
  else if (p.moon === 9) out.push('short moon feeding time');
  if (p.night && p.dawnDusk === 0) out.push('after dark');
  const s = out.slice(0, 3).join(' · ');
  return s ? s[0].toUpperCase() + s.slice(1) : 'Steady conditions';
}

export interface Window { start: number; end: number; why: string }

/** Runs of Good hours (or, when there are none, the best 3 OK hours), up to 3, in time order. */
export function bestWindows(c: Conditions, scores: number[]): Window[] {
  const runs: { from: number; to: number; peak: number }[] = [];
  scores.forEach((s, i) => {
    if (band(s) !== 'good') return;
    const last = runs[runs.length - 1];
    if (last && last.to === i - 1) { last.to = i; if (s > scores[last.peak]) last.peak = i; }
    else runs.push({ from: i, to: i, peak: i });
  });
  let picked = runs;
  if (!picked.length) {
    picked = scores.map((s, i) => ({ from: i, to: i, peak: i }))
      .filter(r => band(scores[r.peak]) === 'ok')
      .sort((a, b) => scores[b.peak] - scores[a.peak]).slice(0, 3);
  } else if (picked.length > 3) {
    picked = [...picked].sort((a, b) => scores[b.peak] - scores[a.peak]).slice(0, 3);
  }
  // Hours picked next to each other read as one window.
  const merged = picked.sort((a, b) => a.from - b.from).reduce<typeof picked>((out, r) => {
    const last = out[out.length - 1];
    if (last && r.from <= last.to + 1) { last.to = Math.max(last.to, r.to); if (scores[r.peak] > scores[last.peak]) last.peak = r.peak; }
    else out.push({ ...r });
    return out;
  }, []);
  return merged.map(r => ({
    start: c.hours[r.from].time, end: c.hours[r.to].time + H, why: why(c, c.hours[r.peak].time + 1800),
  }));
}

const TIDE_WORDS: Record<TidePref, string> = {
  moving: 'Moving tide', rising: 'Rising tide', falling: 'Falling tide', 'runout-end': 'End of the run-out tide',
  change: 'Around the tide change', high: 'Around high tide',
};

/** "Moving tide · dawn, dusk, after dark" — the reason line under each fish's chart. */
export function prefsText(p: BitePrefs): string {
  const tide = p.tide.map(t => TIDE_WORDS[t]).join(', ');
  const time = [p.time.includes('dawn-dusk') ? 'dawn, dusk' : '', p.time.includes('night') ? 'after dark' : ''].filter(Boolean).join(', ');
  if (!tide && !time) return 'Any tide, any time';
  if (!tide) return time[0].toUpperCase() + time.slice(1);
  return time ? `${tide} · ${time}` : tide;
}
