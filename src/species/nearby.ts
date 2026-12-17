import { useEffect, useState } from 'react';
import { DATA_URL } from '../config';
import type { NearFile } from './nearCells';

export { nearbyCounts, type NearFile } from './nearCells';

function isNearFile(x: unknown): x is NearFile {
  const f = x as NearFile;
  return !!f && f.v === 1 && typeof f.step === 'number' && Array.isArray(f.species) && !!f.cells && typeof f.cells === 'object';
}

/** near.json from the data release; null when it's missing, broken or the phone is offline with nothing cached. */
export async function loadNear(fetchImpl: typeof fetch = fetch): Promise<NearFile | null> {
  try {
    const res = await fetchImpl(`${DATA_URL}near.json`);
    if (!res.ok) return null;
    const json: unknown = await res.json();
    return isNearFile(json) ? json : null;
  } catch {
    return null;
  }
}

let shared: Promise<NearFile | null> | null = null;

/** Loads near.json once per app session and shares it. */
export function useNear(): { file: NearFile | null; status: 'loading' | 'ready' | 'missing' } {
  const [state, setState] = useState<{ file: NearFile | null; status: 'loading' | 'ready' | 'missing' }>({ file: null, status: 'loading' });
  useEffect(() => {
    let live = true;
    shared ??= loadNear();
    shared.then(file => { if (live) setState(file ? { file, status: 'ready' } : { file: null, status: 'missing' }); });
    return () => { live = false; };
  }, []);
  return state;
}

/** Test hook: forget the shared load. */
export function resetNear(): void { shared = null; }
