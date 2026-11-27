import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import type { FeatureCollection } from 'geojson';

const PAGE = 1000;
const NSW = 'https://spatial.industry.nsw.gov.au/arcgis/rest/services/PUBLIC/Marine_Protected_Areas/MapServer/0/query';
const CAPAD = 'https://gis.environment.gov.au/gispubmap/rest/services/ogc_services/CAPAD/FeatureServer/1/query';
const common = (offset: number) => `&outSR=4326&f=geojson&resultOffset=${offset}&resultRecordCount=${PAGE}`;

export const NSW_ZONES_URL = (offset: number) => `${NSW}?where=1%3D1&outFields=NAME,TYPE_ABBR,ZONE_TYPE,IUCN,STATE${common(offset)}`;
/** CAPAD 2024 Marine for every state except NSW (NSW comes from NSW DPI's own zone layer). */
export const CAPAD_URL = (offset: number) => `${CAPAD}?where=STATE%3C%3E%27NSW%27&outFields=NAME,TYPE_ABBR,ZONE_TYPE,IUCN,STATE${common(offset)}`;

type Page = FeatureCollection & { exceededTransferLimit?: boolean; properties?: { exceededTransferLimit?: boolean } };

/** Pages an ArcGIS query until the server returns a short page and says nothing was cut off. */
export async function fetchPaged(url: (offset: number) => string, fetchImpl: typeof fetch = fetch): Promise<FeatureCollection> {
  const features: FeatureCollection['features'] = [];
  for (let offset = 0; ; ) {
    const res = await fetchImpl(url(offset));
    if (!res.ok) throw new Error(`Zones request failed: HTTP ${res.status}`);
    const page = (await res.json()) as Page;
    features.push(...page.features);
    offset += page.features.length;
    const cut = page.exceededTransferLimit || page.properties?.exceededTransferLimit;
    if (page.features.length === 0 || (!cut && page.features.length < PAGE)) break;
  }
  return { type: 'FeatureCollection', features };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [which, out] = process.argv.slice(2);
  const fc = await fetchPaged(which === 'capad' ? CAPAD_URL : NSW_ZONES_URL);
  writeFileSync(out, JSON.stringify(fc));
  console.log(`${which} zones: ${fc.features.length} → ${out}`);
}
