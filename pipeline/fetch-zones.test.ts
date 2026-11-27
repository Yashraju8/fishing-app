import { CAPAD_URL, fetchPaged, NSW_ZONES_URL } from './fetch-zones';

const F = { type: 'Feature', geometry: null, properties: {} };
const page = (n: number, exceeded = false) => ({ ok: true, status: 200, json: async () => ({ type: 'FeatureCollection', features: Array(n).fill(F), properties: { exceededTransferLimit: exceeded } }) });

it('pages until a short page', async () => {
  const pages = [1000, 1000, 37];
  const fetchMock = vi.fn(async (_url: string) => page(pages.shift()!));
  const fc = await fetchPaged(NSW_ZONES_URL, fetchMock as any);
  expect(fc.features).toHaveLength(2037);
  expect(fetchMock.mock.calls[2][0]).toContain('resultOffset=2000');
});
it('keeps paging while the server says it cut the page short', async () => {
  const pages: [number, boolean][] = [[500, true], [500, true], [20, false]];
  const fetchMock = vi.fn(async (_url: string) => page(...pages.shift()!));
  const fc = await fetchPaged(CAPAD_URL, fetchMock as any);
  expect(fc.features).toHaveLength(1020);
  expect(fetchMock.mock.calls[1][0]).toContain('resultOffset=500');
});
it('asks NSW and CAPAD for the right fields in WGS84 GeoJSON', () => {
  expect(NSW_ZONES_URL(0)).toContain('outFields=NAME,TYPE_ABBR,ZONE_TYPE,IUCN,STATE');
  expect(CAPAD_URL(0)).toContain('gis.environment.gov.au/gispubmap/rest/services/ogc_services/CAPAD/FeatureServer/1/query');
  expect(CAPAD_URL(0)).toContain("where=STATE%3C%3E'NSW'".replace("'", '%27').replace("'", '%27'));
  for (const u of [NSW_ZONES_URL(0), CAPAD_URL(0)]) { expect(u).toContain('outSR=4326'); expect(u).toContain('f=geojson'); }
});
it('throws on an HTTP error', async () => {
  await expect(fetchPaged(NSW_ZONES_URL, vi.fn(async () => ({ ok: false, status: 503 })) as any)).rejects.toThrow('503');
});
