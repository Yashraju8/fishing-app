/** Records near you (Phase 6): Atlas of Living Australia records since 2000, summed into 0.05° cells. */
export interface NearFile { v: 1; step: 0.05; species: string[]; cells: Record<string, number[]> }

export const NEAR_STEP = 0.05;
// Grid labels are 0.01° steps, so work in millionths to keep -34.05 / 0.05 from landing a hair either side.
const cellIndex = (deg: number) => Math.floor(Math.round(deg * 1e6) / (NEAR_STEP * 1e6));
export const cellKey = (lat: number, lon: number) => `${cellIndex(lat)},${cellIndex(lon)}`;

const rad = (d: number) => (d * Math.PI) / 180;
function km(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

/** Records of each fish in every cell whose centre is within radiusKm of the point. */
export function nearbyCounts(file: NearFile, lat: number, lon: number, radiusKm = 10): Map<string, number> {
  const out = new Map<string, number>();
  const step = file.step;
  const dLat = Math.ceil(radiusKm / (111 * step)) + 1;
  const dLon = Math.ceil(radiusKm / (111 * step * Math.max(Math.cos(rad(lat)), 0.1))) + 1;
  const ilat = cellIndex(lat), ilon = cellIndex(lon);
  for (let a = ilat - dLat; a <= ilat + dLat; a++) {
    for (let b = ilon - dLon; b <= ilon + dLon; b++) {
      const flat = file.cells[`${a},${b}`];
      if (!flat || km(lat, lon, (a + 0.5) * step, (b + 0.5) * step) > radiusKm) continue;
      for (let i = 0; i + 1 < flat.length; i += 2) {
        const key = file.species[flat[i]];
        if (key) out.set(key, (out.get(key) ?? 0) + flat[i + 1]);
      }
    }
  }
  return out;
}
