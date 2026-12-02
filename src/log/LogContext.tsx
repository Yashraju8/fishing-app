import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { saveMessages } from './records';
import { backfill, fetchSeaWeather, localSnapshot } from './snapshot';
import { idbStore, visible, type LogStore } from './store';
import { openTrip as findOpenTrip, samePlace, staleEnd } from './trips';
import type { Catch, LogData, Place, Trip } from './types';

export type CatchInput = Pick<Catch, 'species' | 'otherName' | 'lengthCm' | 'kept' | 'bait' | 'note'>;

export interface LogApi {
  /** Visible records only (no tombstones). */
  data: LogData;
  ready: boolean;
  /** Everything, tombstones included (for backups). */
  allRecords(): LogData;
  /** The log's clock, unix seconds. */
  now(): number;
  openTrip(now?: number): Trip | null;
  startTrip(place: Place, now?: number): Promise<Trip>;
  endTrip(id: string, now?: number): Promise<void>;
  /** Saves a fish (starting a trip at `place` if none is open there) and returns what to tell Yash. */
  logCatch(input: CatchInput, place: Place, now?: number): Promise<string[]>;
  updateCatch(c: Catch): Promise<void>;
  deleteCatch(id: string): Promise<void>;
  renameTrip(id: string, name: string): Promise<void>;
  deleteTrip(id: string): Promise<void>;
  /** Writes merged records (from a restore), then reloads. */
  applyRecords(records: LogData): Promise<void>;
}

const EMPTY: LogData = { trips: [], catches: [] };
const nope = () => Promise.reject(new Error('The catch log isn’t available here.'));
const empty: LogApi = {
  data: EMPTY, ready: false, allRecords: () => EMPTY, now: () => Math.floor(Date.now() / 1000), openTrip: () => null,
  startTrip: nope, endTrip: nope, logCatch: nope, updateCatch: nope, deleteCatch: nope, renameTrip: nope, deleteTrip: nope, applyRecords: nope,
};
const LogCtx = createContext<LogApi>(empty);
export const useLog = () => useContext(LogCtx);

const realClock = () => Math.floor(Date.now() / 1000);
const newId = () => crypto.randomUUID();

export function LogProvider({ store: given, fetchImpl, clock = realClock, children }: {
  store?: LogStore; fetchImpl?: typeof fetch; clock?: () => number; children: ReactNode;
}) {
  const store = useMemo(() => given ?? idbStore(), [given]);
  const get = fetchImpl ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  const [all, setAll] = useState<LogData>(EMPTY);
  const [ready, setReady] = useState(false);
  const allRef = useRef(all);
  const commit = (next: LogData) => { allRef.current = next; setAll(next); };

  const putTrip = useCallback(async (t: Trip) => {
    await store.putTrip(t);
    const cur = allRef.current;
    commit({ ...cur, trips: [...cur.trips.filter(x => x.id !== t.id), t] });
  }, [store]);
  const putCatch = useCallback(async (c: Catch) => {
    await store.putCatch(c);
    const cur = allRef.current;
    commit({ ...cur, catches: [...cur.catches.filter(x => x.id !== c.id), c] });
  }, [store]);

  const fill = useCallback(() => backfill(allRef.current, { trip: putTrip, catch: putCatch }, clock(), get).catch(() => 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [putTrip, putCatch]);

  useEffect(() => {
    let live = true;
    (async () => {
      let loaded: LogData;
      try { loaded = await store.load(); } catch { return; } // storage blocked: the log stays unavailable
      const now = clock();
      for (const t of loaded.trips) {
        const end = t.end === null && !t.deleted ? staleEnd(t, loaded.catches, now) : null;
        if (end !== null) {
          const closed = { ...t, end, updatedAt: Date.now() };
          await store.putTrip(closed);
          loaded.trips = loaded.trips.map(x => (x.id === t.id ? closed : x));
        }
      }
      if (!live) return;
      commit(loaded);
      setReady(true);
      try { await navigator.storage?.persist?.(); } catch { /* not supported */ }
      fill();
    })();
    window.addEventListener('online', fill);
    return () => { live = false; window.removeEventListener('online', fill); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store]);

  /** Fetch sea and weather now; if it fails, backfill tries again later. */
  const fetchLater = (lat: number, lon: number, at: number, save: (w: NonNullable<Trip['startConditions']['weather']>) => Promise<void>) => {
    fetchSeaWeather(lat, lon, at, get).then(save).catch(() => { /* filled in later */ });
  };

  const data = useMemo(() => visible(all), [all]);
  const api: LogApi = {
    data,
    ready,
    allRecords: () => allRef.current,
    now: clock,
    openTrip: (now = clock()) => findOpenTrip(visible(allRef.current), now),
    async startTrip(place, now = clock()) {
      const open = findOpenTrip(visible(allRef.current), now);
      if (open && samePlace(open.place, place)) return open;
      if (open) await putTrip({ ...open, end: now, updatedAt: Date.now() });
      const t: Trip = { id: newId(), place, start: now, end: null, startConditions: localSnapshot(place.lat, place.lon, now), updatedAt: Date.now() };
      await putTrip(t);
      fetchLater(place.lat, place.lon, now, async weather => {
        const cur = allRef.current.trips.find(x => x.id === t.id);
        if (cur) await putTrip({ ...cur, startConditions: { ...cur.startConditions, weather }, updatedAt: Date.now() });
      });
      return t;
    },
    async endTrip(id, now = clock()) {
      const t = allRef.current.trips.find(x => x.id === id);
      if (t) await putTrip({ ...t, end: now, updatedAt: Date.now() });
    },
    async logCatch(input, place, now = clock()) {
      const trip = await api.startTrip(place, now);
      const c: Catch = { id: newId(), tripId: trip.id, at: now, ...input, conditions: localSnapshot(place.lat, place.lon, now), updatedAt: Date.now() };
      const messages = saveMessages(visible(allRef.current), c);
      await putCatch(c);
      fetchLater(place.lat, place.lon, now, async weather => {
        const cur = allRef.current.catches.find(x => x.id === c.id);
        if (cur) await putCatch({ ...cur, conditions: { ...cur.conditions, weather }, updatedAt: Date.now() });
      });
      return messages;
    },
    async updateCatch(c) { await putCatch({ ...c, updatedAt: Date.now() }); },
    async deleteCatch(id) {
      const c = allRef.current.catches.find(x => x.id === id);
      if (c) await putCatch({ ...c, deleted: true, updatedAt: Date.now() });
    },
    async renameTrip(id, name) {
      const t = allRef.current.trips.find(x => x.id === id);
      if (t && name.trim()) await putTrip({ ...t, place: { ...t.place, name: name.trim() }, updatedAt: Date.now() });
    },
    async deleteTrip(id) {
      const t = allRef.current.trips.find(x => x.id === id);
      if (!t) return;
      for (const c of allRef.current.catches.filter(x => x.tripId === id && !x.deleted)) await putCatch({ ...c, deleted: true, updatedAt: Date.now() });
      await putTrip({ ...t, deleted: true, updatedAt: Date.now() });
    },
    async applyRecords(records) {
      for (const t of records.trips) await store.putTrip(t);
      for (const c of records.catches) await store.putCatch(c);
      commit(await store.load());
      fill();
    },
  };
  return <LogCtx.Provider value={api}>{children}</LogCtx.Provider>;
}
