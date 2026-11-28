import { DATA_URL } from '../config';

export interface Meta { builtAt?: string }
const KEY = 'fishing.meta.v1';

export function readCachedMeta(): Meta | null {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return m && typeof m === 'object' ? m : null;
  } catch {
    return null;
  }
}

/** Fetch meta.json and keep the last good copy, so the zone-map date still shows offline. */
export async function fetchMeta(fetchImpl: typeof fetch = fetch): Promise<Meta | null> {
  try {
    const r = await fetchImpl(`${DATA_URL}meta.json`);
    if (!r.ok) return readCachedMeta();
    const m = (await r.json()) as Meta;
    try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* storage full or blocked */ }
    return m;
  } catch {
    return readCachedMeta();
  }
}
