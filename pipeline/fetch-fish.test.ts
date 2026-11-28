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
