import { fetchMeta, readCachedMeta } from './meta';

beforeEach(() => localStorage.clear());

it('caches meta.json so the zone date is there offline', async () => {
  const ok = vi.fn(async () => new Response(JSON.stringify({ builtAt: '2026-11-28T07:23:00Z' })));
  expect(await fetchMeta(ok as any)).toEqual({ builtAt: '2026-11-28T07:23:00Z' });
  expect(readCachedMeta()).toEqual({ builtAt: '2026-11-28T07:23:00Z' });
  const down = vi.fn(async () => { throw new TypeError('offline'); });
  expect(await fetchMeta(down as any)).toEqual({ builtAt: '2026-11-28T07:23:00Z' });
});

it('ignores junk in storage', () => {
  localStorage.setItem('fishing.meta.v1', '{not json');
  expect(readCachedMeta()).toBeNull();
});
