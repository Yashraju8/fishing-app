import type { Conditions } from '../conditions/types';
import type { SelectedPlace } from '../shared/types';

export interface RecentEntry { place: SelectedPlace; conditions: Conditions; savedAt: number }

// v2: Phase 3 conditions (48 hours, sky events). v1 entries lack fields the charts need, so they are ignored.
const KEY = 'fishing.recent.v2';
const MAX = 10;

export function placeKey(place: SelectedPlace): string {
  return place.kind === 'spot' ? place.spot.id : `${place.lat.toFixed(4)},${place.lon.toFixed(4)}`;
}

export function loadRecent(): RecentEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** Newest first, one entry per place, at most 10. Storage errors (private mode, full) are ignored. */
export function saveRecent(place: SelectedPlace, conditions: Conditions, now = Date.now()): void {
  const key = placeKey(place);
  const list = [{ place, conditions, savedAt: now }, ...loadRecent().filter(e => placeKey(e.place) !== key)].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable: offline copy just isn't kept */
  }
}

export function findSaved(place: SelectedPlace): RecentEntry | undefined {
  const key = placeKey(place);
  return loadRecent().find(e => placeKey(e.place) === key);
}
