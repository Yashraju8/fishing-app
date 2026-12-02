import { readFileSync } from 'node:fs';
import { SPECIES } from '../src/species/catalogue';
import { fetchSpeciesGrid } from './fetch-fish';

const facet = () => JSON.parse(readFileSync('pipeline/fixtures/ala-point-facet.json', 'utf8'));

it('fetchSpeciesGrid makes 12 month queries and merges cells', async () => {
  const f = vi.fn(async (_url: string) => ({ ok: true, status: 200, json: async () => facet() }));
  const g = await fetchSpeciesGrid(SPECIES[0], f as any);
  expect(f).toHaveBeenCalledTimes(12);
  expect(decodeURIComponent(f.mock.calls[0][0])).toContain('month:1');
  expect(decodeURIComponent(f.mock.calls[11][0])).toContain('month:12');
  expect(decodeURIComponent(f.mock.calls[0][0])).toContain('year:[2000 TO *]');
  expect(g.get('-34.07,151.13')).toEqual(Array(12).fill(2));
  expect(g.has('Not supplied')).toBe(false);
});
it('retries a failed request', async () => {
  let n = 0;
  const f = vi.fn(async (_url: string) => (++n === 1 ? { ok: false, status: 503, json: async () => ({}) } : { ok: true, status: 200, json: async () => facet() }));
  await fetchSpeciesGrid(SPECIES[0], f as any, 0);
  expect(f).toHaveBeenCalledTimes(13);
});
it('fails when a species has no records anywhere', async () => {
  const f = vi.fn(async (_url: string) => ({ ok: true, status: 200, json: async () => ({ facetResults: [] }) }));
  await expect(fetchSpeciesGrid(SPECIES[0], f as any, 0)).rejects.toThrow('no records');
});
it('retries after a network error, not just a bad status', async () => {
  let n = 0;
  const f = vi.fn(async (_url: string) => {
    if (++n === 1) throw new TypeError('fetch failed');
    return { ok: true, status: 200, json: async () => facet() };
  });
  await fetchSpeciesGrid(SPECIES[0], f as any, 0);
  expect(f).toHaveBeenCalledTimes(13);
});
it('gives up after 4 network errors in a row', async () => {
  const f = vi.fn(async (_url: string) => { throw new TypeError('fetch failed'); });
  await expect(fetchSpeciesGrid(SPECIES[0], f as any, 0)).rejects.toThrow(/after 4 tries/);
  expect(f).toHaveBeenCalledTimes(4);
});
// Phase 5: 32 fish is enough requests for ALA to rate-limit (HTTP 429) near the end of the run.
it('waits out a rate limit (429) and keeps trying past the usual 4 tries', async () => {
  let n = 0;
  const f = vi.fn(async (_url: string) => (++n <= 5
    ? { ok: false, status: 429, headers: new Headers(), json: async () => ({}) }
    : { ok: true, status: 200, json: async () => facet() }));
  await fetchSpeciesGrid(SPECIES[0], f as any, 0, 0);
  expect(f).toHaveBeenCalledTimes(17);
});
it('gives up after 8 rate limits in a row', async () => {
  const f = vi.fn(async (_url: string) => ({ ok: false, status: 429, headers: new Headers(), json: async () => ({}) }));
  await expect(fetchSpeciesGrid(SPECIES[0], f as any, 0, 0)).rejects.toThrow(/after 8 tries: HTTP 429/);
  expect(f).toHaveBeenCalledTimes(8);
});
