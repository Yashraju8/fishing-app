// NSW fishing seasons that recur each year: fixed dates (bass, Murray cod), or dates tied to the June and
// October long weekends (trout streams). All dates are Sydney calendar dates, inclusive.
import { sydneyDay } from '../log/trips';
import { MONTH_NAMES } from './MonthStrip';

/** A fixed day, or: the Tuesday after the June long weekend / the Friday before the October long weekend. */
export type DayRule = { m: number; d: number } | 'june-lw-tue' | 'oct-lw-fri';

/** Texts may hold {dates} ("15 Jun to 1 Oct 2027") and {end} ("1 Oct"). */
export interface Season { from: DayRule; to: DayRule; guide: string; warning: string; now: string }

export interface SeasonWindow { start: string; end: string }
export interface SeasonStatus extends SeasonWindow { inForce: boolean }

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const DAY_MS = 86_400_000;

/** The nth Monday (1-based) of a month, as a UTC midnight timestamp. */
function nthMonday(year: number, month: number, n: number): number {
  const first = Date.UTC(year, month - 1, 1);
  const toMonday = (8 - new Date(first).getUTCDay()) % 7; // Sunday 0 → 1, Monday 1 → 0
  return first + (toMonday + (n - 1) * 7) * DAY_MS;
}

function dayOf(rule: DayRule, year: number): string {
  if (rule === 'june-lw-tue') return iso(nthMonday(year, 6, 2) + DAY_MS); // King's Birthday is the 2nd Monday of June
  if (rule === 'oct-lw-fri') return iso(nthMonday(year, 10, 1) - 3 * DAY_MS); // Labour Day is the 1st Monday of October
  return iso(Date.UTC(year, rule.m - 1, rule.d));
}

export function seasonDates(s: Season, year: number): SeasonWindow {
  return { start: dayOf(s.from, year), end: dayOf(s.to, year) };
}

/** The window in force at `unix` (Sydney date), or else the next one to come. */
export function seasonStatus(s: Season, unix: number): SeasonStatus {
  const today = sydneyDay(unix);
  const year = Number(today.slice(0, 4));
  for (const y of [year - 1, year, year + 1]) {
    const w = seasonDates(s, y);
    if (today >= w.start && today <= w.end) return { inForce: true, ...w };
    if (today < w.start) return { inForce: false, ...w };
  }
  return { inForce: false, ...seasonDates(s, year + 1) };
}

const dayMonth = (isoDate: string) => {
  const [, m, d] = isoDate.split('-').map(Number);
  return `${d} ${MONTH_NAMES[m - 1]}`;
};

export function fillSeason(text: string, w: SeasonWindow): string {
  return text
    .replaceAll('{dates}', `${dayMonth(w.start)} to ${dayMonth(w.end)} ${w.end.slice(0, 4)}`)
    .replaceAll('{end}', dayMonth(w.end));
}
