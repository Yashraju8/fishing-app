import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import type { FeatureCollection } from 'geojson';

const PAGE = 1000;
const LAYER = 'https://spatial.industry.nsw.gov.au/arcgis/rest/services/PUBLIC/Marine_Protected_Areas/MapServer/0/query';

export const NSW_ZONES_URL = (offset: number) =>
  `${LAYER}?where=1%3D1&outFields=NAME,TYPE_ABBR,ZONE_TYPE,IUCN,STATE&outSR=4326&f=geojson&resultOffset=${offset}&resultRecordCount=${PAGE}`;

/** All NSW marine park zones and aquatic reserves, paged 1000 at a time until a short page. */
export async function fetchNswZones(fetchImpl: typeof fetch = fetch): Promise<FeatureCollection> {
  const features: FeatureCollection['features'] = [];
  for (let offset = 0; ; offset += PAGE) {
    const res = await fetchImpl(NSW_ZONES_URL(offset));
    if (!res.ok) throw new Error(`NSW zones request failed: HTTP ${res.status}`);
    const page = (await res.json()) as FeatureCollection;
    features.push(...page.features);
    if (page.features.length < PAGE) break;
  }
  return { type: 'FeatureCollection', features };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const out = process.argv[2] ?? 'nsw.geojson';
  const fc = await fetchNswZones();
  writeFileSync(out, JSON.stringify(fc));
  console.log(`NSW zones: ${fc.features.length} → ${out}`);
}
