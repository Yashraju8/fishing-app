/**
 * Fixed time shifts for areas where the free tide model has been checked against published tide
 * times. The model runs ~30 min early in Port Hacking (checked 27–28 Nov 2026 against
 * tide-forecast.com's Port Hacking station); Botany Bay and the Georges River share that sea.
 */
export interface TideCorrection { name: string; offsetMin: number }

interface Area extends TideCorrection { minLat: number; maxLat: number; minLon: number; maxLon: number }

const AREAS: Area[] = [
  { name: 'Sydney estuaries', offsetMin: 30, minLat: -34.11, maxLat: -34.04, minLon: 151.03, maxLon: 151.17 }, // Port Hacking
  { name: 'Sydney estuaries', offsetMin: 30, minLat: -34.04, maxLat: -33.90, minLon: 150.90, maxLon: 151.24 }, // Botany Bay + Georges River
];

export function tideCorrection(lat: number, lon: number): TideCorrection | null {
  const a = AREAS.find(x => lat >= x.minLat && lat <= x.maxLat && lon >= x.minLon && lon <= x.maxLon);
  return a ? { name: a.name, offsetMin: a.offsetMin } : null;
}
