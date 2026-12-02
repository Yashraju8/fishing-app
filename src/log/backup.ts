import { sydneyDay } from './trips';
import type { LogData } from './types';

export const BACKUP_KIND = 'fishing-app-catch-log';
export const BACKUP_VERSION = 1;
const KEY = 'fishing.log.backup.v1';
const DAY = 86_400;

/** The whole log, tombstones included, as one JSON file named for the Sydney day. */
export function backupFile(d: LogData, now: number): File {
  const body = { kind: BACKUP_KIND, version: BACKUP_VERSION, exportedAt: now, trips: d.trips, catches: d.catches };
  return new File([JSON.stringify(body)], `fishing-log-${sydneyDay(now)}.json`, { type: 'application/json' });
}

export function parseBackup(text: string): LogData {
  let j: { kind?: string; version?: number; trips?: unknown; catches?: unknown };
  try { j = JSON.parse(text); } catch { throw new Error('This isn’t a catch log backup.'); }
  if (!j || j.kind !== BACKUP_KIND || !Array.isArray(j.trips) || !Array.isArray(j.catches)) throw new Error('This isn’t a catch log backup.');
  if ((j.version ?? 0) > BACKUP_VERSION) throw new Error('This backup is from a newer version of the app.');
  return { trips: j.trips as LogData['trips'], catches: j.catches as LogData['catches'] };
}

/** Share sheet (Save to Files) where the phone supports sharing files, otherwise a download. */
export async function saveBackup(file: File): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
      throw e;
    }
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return 'downloaded';
}

/**
 * Never backed up: due once there's something logged and it's 14 days since the first entry, or 10 fish.
 * Backed up: due at 10 fish caught since, or 14 days since with anything new.
 */
export function backupDue(d: LogData, last: { at: number } | null, now: number): boolean {
  const times = [...d.trips.map(t => t.start), ...d.catches.map(c => c.at)];
  if (!times.length) return false;
  if (!last) return d.catches.length >= 10 || now - Math.min(...times) >= 14 * DAY;
  const newFish = d.catches.filter(c => c.at > last.at).length;
  const anythingNew = [...d.trips, ...d.catches].some(r => r.updatedAt / 1000 > last.at);
  return newFish >= 10 || (anythingNew && now - last.at >= 14 * DAY);
}

export function readLastBackup(): { at: number } | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return typeof v?.at === 'number' ? { at: v.at } : null;
  } catch { return null; }
}
export function writeLastBackup(v: { at: number }): void {
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage blocked */ }
}
