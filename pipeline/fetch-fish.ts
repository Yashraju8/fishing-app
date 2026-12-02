import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { SPECIES, type SpeciesDef } from '../src/species/catalogue';
import { ALA_BASE, alaSearchUrl, parseFacet, SINCE_YEAR } from './ala';
import type { Grid } from './fish-index';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Up to 4 tries; a rate limit (HTTP 429) gets up to 8, waiting as ALA asks (Retry-After) or longer each time. */
async function getJson(url: string, fetchImpl: typeof fetch, retryDelayMs: number, rateLimitDelayMs: number): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    let why: string;
    let wait = retryDelayMs * attempt, tries = 4;
    try {
      const res = await fetchImpl(url);
      if (res.ok) return await res.json();
      why = `HTTP ${res.status}`;
      if (res.status === 429) {
        const after = Number(res.headers?.get('retry-after'));
        wait = after > 0 ? after * 1000 : rateLimitDelayMs * attempt;
        tries = 8;
      }
    } catch (e) {
      why = e instanceof Error ? e.message : String(e); // network error or a body that isn't JSON
    }
    if (attempt >= tries) throw new Error(`ALA request failed after ${attempt} tries: ${why} ${url}`);
    await sleep(wait);
  }
}

/** Records per 0.01° grid cell for each month (12 nationwide queries), since SINCE_YEAR. */
export async function fetchSpeciesGrid(s: SpeciesDef, fetchImpl: typeof fetch = fetch, retryDelayMs = 2000, rateLimitDelayMs = 30_000): Promise<Grid> {
  const grid: Grid = new Map();
  let total = 0;
  for (let m = 1; m <= 12; m++) {
    const url = alaSearchUrl(ALA_BASE, { fq: [s.alaQuery, `year:[${SINCE_YEAR} TO *]`, `month:${m}`], facets: 'point-0.01', flimit: -1 });
    for (const { label, count } of parseFacet(await getJson(url, fetchImpl, retryDelayMs, rateLimitDelayMs), 'point-0.01')) {
      if (label === 'Not supplied') continue;
      const counts = grid.get(label) ?? Array(12).fill(0);
      counts[m - 1] += count;
      grid.set(label, counts);
      total += count;
    }
  }
  if (total === 0) throw new Error(`${s.key}: no records anywhere — the ALA query may be broken (${s.alaQuery})`);
  return grid;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const out = process.argv[2] ?? 'fish.json';
  const result: Record<string, [string, number[]][]> = {};
  const queue = [...SPECIES];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      const grid = await fetchSpeciesGrid(s);
      result[s.key] = [...grid];
      console.log(`${s.key}: ${grid.size} cells`);
    }
  }));
  writeFileSync(out, JSON.stringify(result));
}
