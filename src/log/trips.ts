import { distanceKm } from '../conditions/openMeteo';
import { nearestSpot, type SpotCandidate } from '../map/nearSpot';
import { SPOT_LABEL } from '../shared/labels';
import type { SelectedPlace, SpotProps } from '../shared/types';
import type { Catch, LogData, Place, Trip } from './types';

/** A trip closes itself this long after its last activity (its start or its last fish). */
export const TRIP_IDLE_S = 3 * 3600;
/** "near X" only within this distance of a spot. */
const NEAR_KM = 2;

export const spotTitle = (s: SpotProps): string => s.name || (SPOT_LABEL[s.type] ?? 'Fishing spot');

export function lastActivity(trip: Trip, catches: Catch[]): number {
  return catches.reduce((t, c) => (c.tripId === trip.id && !c.deleted && c.at > t ? c.at : t), trip.start);
}

/** When the trip ended: its own end, or its last activity once it has been idle for 3 hours. Null while still open. */
export function staleEnd(trip: Trip, catches: Catch[], now: number): number | null {
  if (trip.end !== null) return trip.end;
  const last = lastActivity(trip, catches);
  return now - last > TRIP_IDLE_S ? last : null;
}

/** The one trip still open and active at `now`, if any (the latest start wins). */
export function openTrip(d: LogData, now: number): Trip | null {
  const open = d.trips.filter(t => !t.deleted && staleEnd(t, d.catches, now) === null);
  return open.sort((a, b) => b.start - a.start)[0] ?? null;
}

/** Same spot, or (without spots) within 100 m. */
export function samePlace(a: Place, b: Place): boolean {
  if (a.spotId || b.spotId) return a.spotId === b.spotId;
  return distanceKm(a.lat, a.lon, b.lat, b.lon) <= 0.1;
}

const near = (s: SpotProps | null | undefined) => (s ? `near ${spotTitle(s)}` : 'Unnamed place');

export function placeFromSelected(p: SelectedPlace): Place {
  if (p.kind === 'spot') return { name: spotTitle(p.spot), spotId: p.spot.id, lat: p.lat, lon: p.lon };
  return { name: near(p.nearSpot), lat: p.lat, lon: p.lon };
}

export function placeFromPosition(lat: number, lon: number, candidates: SpotCandidate[]): Place {
  return { name: near(nearestSpot(candidates, lon, lat, NEAR_KM)), lat, lon };
}

const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' });
/** The Sydney calendar day of a unix time, as YYYY-MM-DD. */
export const sydneyDay = (unix: number): string => DAY.format(new Date(unix * 1000));

const PARTS = new Intl.DateTimeFormat('en-US', { timeZone: 'Australia/Sydney', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
/** Sydney's UTC offset at a unix time, in seconds (39600 in summer, 36000 in winter). For formatTime and dayDate. */
export function sydneyOffset(unix: number): number {
  const p = Object.fromEntries(PARTS.formatToParts(new Date(unix * 1000)).map(x => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) / 1000 - Math.floor(unix);
}
