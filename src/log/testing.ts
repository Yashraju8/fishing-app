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
