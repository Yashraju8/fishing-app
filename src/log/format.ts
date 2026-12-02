import { compass, dayDate, formatTime } from '../conditions/format';
import { limitFor } from '../species/limits';
import { sydneyOffset } from './trips';
import type { Catch, Snapshot, Trip } from './types';
import { weightText } from './weights';

const time = (t: number) => formatTime(t, sydneyOffset(t));
/** "Sun 6 Dec" in Sydney time. */
export const day = (t: number) => dayDate(t, sydneyOffset(t));
/** "6 Dec" in Sydney time. */
export const shortDate = (t: number) => day(t).replace(/^\w+ /, '');

/** "6:00–8:30 am", or "11:30 am–1:15 pm" when it crosses noon. */
export function timeRange(a: number, b: number): string {
  const fa = time(a), fb = time(b);
  return fa.slice(-2) === fb.slice(-2) ? `${fa.slice(0, -3)}–${fb}` : `${fa}–${fb}`;
}

/** "Wallys Wharf · Sun 6 Dec · 6:00–8:30 am", or "… · since 6:00 am" while open. */
export const tripTitle = (t: Trip) =>
  `${t.place.name} · ${day(t.start)} · ${t.end === null ? `since ${time(t.start)}` : timeRange(t.start, t.end)}`;

/** "Rising tide · 12 km/h NE · Full moon"; parts with no data are left out. */
export function conditionsLine(s: Snapshot): string {
  const w = s.weather;
  return [
    w?.tide && `${w.tide[0].toUpperCase()}${w.tide.slice(1)} tide`,
    w && `${w.windKmh} km/h ${compass(w.windDirDeg)}`,
    s.moon,
  ].filter(Boolean).join(' · ');
}

const keptWord = (c: Catch) => (c.kept ? 'kept' : 'released');

/** "Dusky flathead 41 cm (≈ 440 g) kept"; no weight when there's no length or no published figure. */
export function catchLine(c: Catch, name: string): string {
  const w = weightText(c.species, c.lengthCm);
  return `${name}${c.lengthCm != null ? ` ${together(`${c.lengthCm} cm`)}` : ''}${w ? ` (${w})` : ''} ${keptWord(c)}`;
}
/** The fish's name and length, for button labels: "Dusky flathead 41 cm" */
export const catchLabel = (c: Catch, name: string) => `${name}${c.lengthCm != null ? ` ${c.lengthCm} cm` : ''}`;

/** Keeps a number with its unit and the words around it on one line: "under 36 cm". */
const together = (s: string) => s.replace(/ /g, '\u00a0');
/** " · " that wraps after the dot, so a wrapped line never starts with one. */
const SEP = '\u00a0· ';

/** "30 cm · Wallys Wharf · 6 Dec · kept · ≈ 170 g · under 36 cm", or "… · over 70 cm" past a maximum. */
export function lengthRow(c: Catch, place: string): string {
  const lim = limitFor(c.species);
  const len = c.lengthCm;
  const flag = len == null || !lim ? null
    : lim.legalLengthCm != null && len < lim.legalLengthCm ? `under ${lim.legalLengthCm} cm`
    : lim.maxLengthCm != null && len > lim.maxLengthCm ? `over ${lim.maxLengthCm} cm`
    : null;
  return [len != null ? together(`${len} cm`) : 'not measured', place, shortDate(c.at), keptWord(c), weightText(c.species, len), flag && together(flag)]
    .filter(Boolean).join(SEP);
}

/** "PB 52 cm · Lilli Pilli · 14 Dec · released · ≈ 920 g" */
export const pbLine = (c: Catch, place: string) =>
  [together(`PB ${c.lengthCm} cm`), place, shortDate(c.at), keptWord(c), weightText(c.species, c.lengthCm)].filter(Boolean).join(SEP);
