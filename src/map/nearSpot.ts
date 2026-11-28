import { distanceKm } from '../conditions/openMeteo';
import type { SpotProps } from '../shared/types';

export interface SpotCandidate { lon: number; lat: number; props: SpotProps }

/** The closest spot within maxKm of (lon, lat), or null. */
export function nearestSpot(candidates: SpotCandidate[], lon: number, lat: number, maxKm = 1): SpotProps | null {
  let best: SpotProps | null = null;
  let bestKm = maxKm;
  for (const c of candidates) {
    const d = distanceKm(lat, lon, c.lat, c.lon);
    if (d <= bestKm) { best = c.props; bestKm = d; }
  }
  return best;
}

/** Screen pixels covering `km` at this latitude and MapLibre zoom (512 px world tiles). */
export function pxForKm(km: number, lat: number, zoom: number): number {
  const metresPerPx = (40_075_016.686 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** zoom);
  return (km * 1000) / metresPerPx;
}
