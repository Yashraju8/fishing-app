import type { BaitKey } from '../photos/baits';

// Catch log records. Times (start, end, at) are unix seconds; updatedAt is milliseconds.
// Deleted records stay as tombstones (deleted: true) so a restore never brings them back.

export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

/** Sea and weather for one hour, from Open-Meteo. */
export interface SeaWeather {
  tide: 'rising' | 'falling' | null;
  tideM: number | null;
  windKmh: number;
  windDirDeg: number;
  seaTempC: number | null;
  weatherCode: number;
}

/** Conditions at one moment. Time of day and moon are worked out on the phone; weather is null until fetched. */
export interface Snapshot { at: number; timeOfDay: TimeOfDay; moon: string; weather: SeaWeather | null }

export interface Place { name: string; spotId?: string; lat: number; lon: number }

export interface Trip {
  id: string;
  place: Place;
  start: number;
  end: number | null;
  startConditions: Snapshot;
  updatedAt: number;
  deleted?: true;
}

export type CatchBait = BaitKey | 'lure';

export interface Catch {
  id: string;
  tripId: string;
  at: number;
  /** A catalogue key, or 'other' with otherName set. */
  species: string;
  otherName?: string;
  lengthCm: number | null;
  kept: boolean;
  bait: CatchBait;
  note?: string;
  conditions: Snapshot;
  updatedAt: number;
  deleted?: true;
}

export interface LogData { trips: Trip[]; catches: Catch[] }
