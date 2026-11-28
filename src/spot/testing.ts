// Test helpers for the spot sheet.
import type { Conditions } from '../conditions/types';
import type { SelectedPlace, SpotProps } from '../shared/types';

export function spot(over: Partial<SpotProps>, lat = -34.0735, lon = 151.153): SelectedPlace {
  return { kind: 'spot', lat, lon, spot: { id: 'n1', type: 'jetty', name: 'Lilli Pilli wharf', zone: 'none', ...over } };
}

export function cond(over: Partial<Conditions> = {}): Conditions {
  const t0 = 1_795_726_800; // 27 Nov 2026 08:00 Sydney (26 Nov 21:00 UTC)
  return {
    fetchedAt: t0,
    utcOffsetSec: 39600,
    seaPoint: { lat: -34.07, lon: 151.15, distanceKm: 0 },
    tides: [
      { time: t0 + 3600, heightM: 1.62, kind: 'high' },
      { time: t0 + 7 * 3600, heightM: 0.31, kind: 'low' },
      { time: t0 + 13 * 3600, heightM: 1.55, kind: 'high' },
      { time: t0 + 19 * 3600, heightM: 0.4, kind: 'low' },
      { time: t0 + 25 * 3600, heightM: 1.6, kind: 'high' },
    ],
    hours: Array.from({ length: 8 }, (_, i) => ({
      time: t0 + i * 3600, windKmh: 18, gustKmh: 27, windDirDeg: 157,
      waveM: 1.2, swellM: 1.4, swellPeriodS: 11, swellDirDeg: 135, seaTempC: 21.4, rainMm: 0,
      tempC: 22, feelsC: 21, pressureHpa: 1009, weatherCode: 3, cloudPct: 60,
      tideM: Math.round((0.965 + 0.655 * Math.cos((2 * Math.PI * (i - 1)) / 12)) * 100) / 100,
    })),
    sky: [
      { time: t0 + 11 * 3600 + 56 * 60, kind: 'sunset' },   // 7:56 pm
      { time: t0 + 21 * 3600 + 42 * 60, kind: 'sunrise' },  // 5:42 am
    ],
    rainLast72hMm: 5,
    moon: { phase: 'Waxing gibbous', illuminationPct: 78 },
    solunar: { majors: [{ start: t0 - 10_000, end: t0 - 2800 }], minors: [{ start: t0 + 10_000, end: t0 + 13_600 }] },
    ...over,
  };
}

export const okConditions = async () => cond();
