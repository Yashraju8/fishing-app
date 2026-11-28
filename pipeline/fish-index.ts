import type { FishRecord } from '../src/shared/fish';
import { RADIUS_KM } from './ala';

/** One species' records: ALA grid-cell label ("-34.07,151.13") → 12 monthly counts. */
export type Grid = Map<string, number[]>;

export function parseCell(label: string): [number, number] | null {
  const m = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(label);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

interface Cell { lat: number; lon: number; bySpecies: Map<string, number[]> }
type CellIndex = Map<string, Cell>;
const keyOf = (ilat: number, ilon: number) => `${ilat},${ilon}`;
const cache = new WeakMap<object, CellIndex>();

function indexFor(grids: Record<string, Grid>): CellIndex {
  const hit = cache.get(grids);
  if (hit) return hit;
  const index: CellIndex = new Map();
  for (const [species, grid] of Object.entries(grids)) {
    for (const [label, counts] of grid) {
      const p = parseCell(label);
      if (!p) continue;
      const k = keyOf(Math.round(p[0] * 100), Math.round(p[1] * 100));
      let cell = index.get(k);
      if (!cell) index.set(k, (cell = { lat: p[0], lon: p[1], bySpecies: new Map() }));
      const prev = cell.bySpecies.get(species);
      cell.bySpecies.set(species, prev ? prev.map((v, i) => v + counts[i]) : [...counts]);
    }
  }
  cache.set(grids, index);
  return index;
}

const rad = (d: number) => (d * Math.PI) / 180;
function km(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

/** Fish recorded in grid cells within radiusKm of a point: months with any record, total records, top 10. */
export function fishForSpot(grids: Record<string, Grid>, lat: number, lon: number, radiusKm = RADIUS_KM): FishRecord[] {
  const index = indexFor(grids);
  const dLat = Math.ceil(radiusKm / 1.11) + 1;
  const dLon = Math.ceil(radiusKm / (1.11 * Math.max(Math.cos(rad(lat)), 0.1))) + 1;
  const ilat = Math.round(lat * 100), ilon = Math.round(lon * 100);
  const totals = new Map<string, number[]>();
  for (let a = ilat - dLat; a <= ilat + dLat; a++) {
    for (let b = ilon - dLon; b <= ilon + dLon; b++) {
      const cell = index.get(keyOf(a, b));
      if (!cell || km(lat, lon, cell.lat, cell.lon) > radiusKm) continue;
      for (const [species, counts] of cell.bySpecies) {
        const t = totals.get(species);
        totals.set(species, t ? t.map((v, i) => v + counts[i]) : [...counts]);
      }
    }
  }
  const out: FishRecord[] = [];
  for (const [key, counts] of totals) {
    const count = counts.reduce((s, v) => s + v, 0);
    if (count === 0) continue;
    const months = counts.reduce((mask, v, i) => (v > 0 ? mask | (1 << i) : mask), 0);
    out.push({ key, months, count });
  }
  return out.sort((x, y) => y.count - x.count || x.key.localeCompare(y.key)).slice(0, 10);
}
