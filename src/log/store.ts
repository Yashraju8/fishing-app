import { openDB, type DBSchema } from 'idb';
import type { Catch, LogData, Trip } from './types';

/** Where the catch log is kept. Records are written whole; deletion is a tombstone write. */
export interface LogStore {
  load(): Promise<LogData>;
  putTrip(t: Trip): Promise<void>;
  putCatch(c: Catch): Promise<void>;
}

interface LogDb extends DBSchema {
  trips: { key: string; value: Trip };
  catches: { key: string; value: Catch };
}

/** The log in the phone's IndexedDB. */
export function idbStore(name = 'fishing-log'): LogStore {
  const db = openDB<LogDb>(name, 1, {
    upgrade(d) {
      d.createObjectStore('trips', { keyPath: 'id' });
      d.createObjectStore('catches', { keyPath: 'id' });
    },
  });
  return {
    async load() {
      const d = await db;
      const [trips, catches] = await Promise.all([d.getAll('trips'), d.getAll('catches')]);
      return { trips, catches };
    },
    async putTrip(t) { await (await db).put('trips', t); },
    async putCatch(c) { await (await db).put('catches', c); },
  };
}

/** The same thing in memory, for tests. */
export function memoryStore(initial: LogData = { trips: [], catches: [] }): LogStore {
  const trips = new Map(initial.trips.map(t => [t.id, t]));
  const catches = new Map(initial.catches.map(c => [c.id, c]));
  return {
    async load() { return { trips: [...trips.values()], catches: [...catches.values()] }; },
    async putTrip(t) { trips.set(t.id, t); },
    async putCatch(c) { catches.set(c.id, c); },
  };
}

/** Everything except tombstones. */
export const visible = (d: LogData): LogData => ({ trips: d.trips.filter(t => !t.deleted), catches: d.catches.filter(c => !c.deleted) });

/** The incoming records to write: new ids, or a newer updatedAt than ours. Tombstones take part like any record. */
export function mergeLog(current: LogData, incoming: LogData): LogData {
  const newer = <T extends { id: string; updatedAt: number }>(mine: T[], theirs: T[]) => {
    const at = new Map(mine.map(r => [r.id, r.updatedAt]));
    return theirs.filter(r => !at.has(r.id) || r.updatedAt > at.get(r.id)!);
  };
  return { trips: newer(current.trips, incoming.trips), catches: newer(current.catches, incoming.catches) };
}
