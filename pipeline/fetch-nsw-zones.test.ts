import { fetchNswZones, NSW_ZONES_URL } from './fetch-nsw-zones';

const F = { type: 'Feature', geometry: null, properties: {} };

it('pages until a short page', async () => {
  const pages = [1000, 1000, 37];
  const fetchMock = vi.fn(async (_url: string) => ({
    ok: true, status: 200,
    json: async () => ({ type: 'FeatureCollection', features: Array(pages.shift()).fill(F) }),
  }));
  const fc = await fetchNswZones(fetchMock as any);
  expect(fc.features).toHaveLength(2037);
  expect(fetchMock).toHaveBeenCalledTimes(3);
  expect(fetchMock.mock.calls[2][0]).toContain('resultOffset=2000');
});
it('asks for the fields and WGS84 GeoJSON', async () => {
  expect(NSW_ZONES_URL(0)).toContain('outFields=NAME,TYPE_ABBR,ZONE_TYPE,IUCN,STATE');
  expect(NSW_ZONES_URL(0)).toContain('outSR=4326');
  expect(NSW_ZONES_URL(0)).toContain('f=geojson');
});
it('throws on an HTTP error', async () => {
  await expect(fetchNswZones(vi.fn(async () => ({ ok: false, status: 503 })) as any)).rejects.toThrow('503');
});
