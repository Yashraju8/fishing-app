import { baitByKey } from '../photos/baits';
import { speciesByKey } from '../species/catalogue';
import { limitFor } from '../species/limits';
import { fillSeason, seasonStatus } from '../species/seasons';
import { visible } from './store';
import { sydneyDay } from './trips';
import type { Catch, LogData, Place } from './types';

export interface Count { label: string; n: number }

/** One id per species: the catalogue key, or "other:" plus the typed name in lower case. */
export const speciesId = (c: Catch): string =>
  c.species === 'other' ? `other:${(c.otherName ?? '').trim().toLowerCase()}` : c.species;

/** The catalogue name, or the first spelling Yash typed. */
export function speciesName(id: string, d: LogData): string {
  if (!id.startsWith('other:')) return speciesByKey[id]?.name ?? id;
  const first = [...d.catches].sort((a, b) => a.at - b.at).find(c => speciesId(c) === id);
  return first?.otherName?.trim() || id.slice(6);
}

/** Longest measured fish per species, kept or released; the earlier fish keeps it on a tie. */
export function personalBests(d: LogData): Map<string, Catch> {
  const best = new Map<string, Catch>();
  for (const c of [...visible(d).catches].sort((a, b) => a.at - b.at)) {
    if (c.lengthCm == null) continue;
    const id = speciesId(c), cur = best.get(id);
    if (!cur || c.lengthCm > cur.lengthCm!) best.set(id, c);
  }
  return best;
}

/** Every catch of a species, newest first. */
export const lengths = (d: LogData, id: string): Catch[] =>
  visible(d).catches.filter(c => speciesId(c) === id).sort((a, b) => b.at - a.at);

/** How shared bag limits read in a sentence. Unshared limits use the species name in lower case. */
export const GROUP_LABELS: Record<string, string> = {
  'bream-tarwhine': 'bream and tarwhine', whiting: 'whiting', trevallies: 'trevallies', leatherjackets: 'leatherjackets',
  mullet: 'mullet', squid: 'squid', flathead: 'flathead (not dusky)', 'flounder-sole': 'flounder',
  'bass-perch': 'bass and estuary perch', trout: 'trout and salmon',
};

function bagGroup(species: string): { key: string; label: string; bag: number } | null {
  const l = limitFor(species);
  if (!l || l.dailyBag == null) return null;
  const key = l.sharedGroup ?? species;
  return { key, label: (l.sharedGroup && GROUP_LABELS[l.sharedGroup]) || speciesByKey[species].name.toLowerCase(), bag: l.dailyBag };
}

const keptToday = (d: LogData, day: string, key: string, except?: string) =>
  visible(d).catches.filter(c => c.kept && c.id !== except && sydneyDay(c.at) === day && bagGroup(c.species)?.key === key).length;

export interface BagRow { label: string; kept: number; bag: number; fresh?: true }

/** Today's kept fish against each bag limit, for the groups with kept fish today. Freshwater groups say so. */
export function bagToday(d: LogData, now: number): BagRow[] {
  const day = sydneyDay(now);
  const groups = new Map<string, BagRow>();
  for (const c of visible(d).catches) {
    const g = c.kept && sydneyDay(c.at) === day ? bagGroup(c.species) : null;
    if (!g) continue;
    const row = groups.get(g.key) ?? { label: g.label, kept: 0, bag: g.bag, ...(limitFor(c.species)?.fresh ? { fresh: true as const } : {}) };
    row.kept++;
    groups.set(g.key, row);
  }
  return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
}

/** What to tell Yash when he saves `c` (not yet in `d`, or an edit of a record in it). */
export function saveMessages(d: LogData, c: Catch): string[] {
  const out: string[] = [];
  const limit = limitFor(c.species);
  if (c.kept && limit && c.lengthCm != null) {
    if (limit.legalLengthCm != null && c.lengthCm < limit.legalLengthCm) out.push(`Under the ${limit.legalLengthCm} cm legal length. It must go back.`);
    if (limit.maxLengthCm != null && c.lengthCm > limit.maxLengthCm) out.push(`Over the ${limit.maxLengthCm} cm maximum. It must go back.`);
  }
  if (c.kept && limit?.season) {
    const st = seasonStatus(limit.season, c.at);
    if (st.inForce) out.push(fillSeason(limit.season.warning, st));
  }
  const over = limit?.oneOver;
  if (c.kept && over && c.lengthCm != null && c.lengthCm > over.cm) {
    const day = sydneyDay(c.at);
    const another = visible(d).catches.some(x => x.id !== c.id && x.kept && x.species === c.species && sydneyDay(x.at) === day && x.lengthCm != null && x.lengthCm > over.cm);
    if (another) out.push(over.warning);
  }
  const g = c.kept ? bagGroup(c.species) : null;
  if (g) {
    const n = keptToday(d, sydneyDay(c.at), g.key, c.id) + 1;
    if (n === g.bag) out.push(`That’s today’s bag limit: ${g.bag} ${g.label}. Any more must go back.`);
    if (n > g.bag) out.push(`Over today’s bag limit of ${g.bag} ${g.label}. This one must go back.`);
  }
  if (!c.kept && limit?.pest) out.push(limit.pest.released);
  if (c.lengthCm != null) {
    const others = { trips: d.trips, catches: d.catches.filter(x => x.id !== c.id) };
    const prev = personalBests(others).get(speciesId(c));
    if (!prev) out.push(`First PB: ${c.lengthCm} cm`);
    else if (c.lengthCm > prev.lengthCm!) out.push(`New PB: ${c.lengthCm} cm, beats ${prev.lengthCm} cm`);
  }
  return out;
}

function counts(labels: string[]): Count[] {
  const m = new Map<string, number>();
  for (const l of labels) m.set(l, (m.get(l) ?? 0) + 1);
  return [...m].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n);
}

const baitLabel = (b: Catch['bait']) => (b === 'lure' ? 'Lure' : baitByKey[b]?.name ?? b);

/** What a species' catches came on. Null until it has 3 catches. */
export function whatsWorking(d: LogData, id: string) {
  const v = visible(d);
  const list = v.catches.filter(c => speciesId(c) === id);
  if (list.length < 3) return null;
  const tripById = new Map(v.trips.map(t => [t.id, t]));
  return {
    total: list.length,
    tide: counts(list.flatMap(c => (c.conditions.weather?.tide ? [c.conditions.weather.tide] : []))),
    timeOfDay: counts(list.map(c => c.conditions.timeOfDay)),
    bait: counts(list.map(c => baitLabel(c.bait))),
    place: counts(list.flatMap(c => { const t = tripById.get(c.tripId); return t ? [t.place.name] : []; })),
  };
}

const placeKey = (p: Place) => p.spotId ?? `${p.lat.toFixed(3)},${p.lon.toFixed(3)}`;

/** Trips per place, with how many caught fish. Most trips first. */
export function spotHistory(d: LogData): { place: string; trips: number; withFish: number }[] {
  const v = visible(d);
  const withFish = new Set(v.catches.map(c => c.tripId));
  const m = new Map<string, { place: string; trips: number; withFish: number; latest: number }>();
  for (const t of v.trips) {
    const k = placeKey(t.place);
    const row = m.get(k) ?? { place: t.place.name, trips: 0, withFish: 0, latest: 0 };
    row.trips++;
    if (withFish.has(t.id)) row.withFish++;
    if (t.start >= row.latest) { row.latest = t.start; row.place = t.place.name; }
    m.set(k, row);
  }
  return [...m.values()].sort((a, b) => b.trips - a.trips).map(({ place, trips, withFish }) => ({ place, trips, withFish }));
}
