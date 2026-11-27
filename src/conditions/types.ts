export interface TideExtreme { time: number; heightM: number; kind: 'high' | 'low' }
export interface Period { start: number; end: number }
export interface HourRow {
  time: number; windKmh: number; gustKmh: number; windDirDeg: number;
  waveM: number | null; swellM: number | null; swellPeriodS: number | null; swellDirDeg: number | null;
  seaTempC: number | null; rainMm: number;
}
export interface Conditions {
  fetchedAt: number;
  utcOffsetSec: number;
  seaPoint: { lat: number; lon: number; distanceKm: number } | null;
  tideCorrection?: { name: string; offsetMin: number } | null;
  tides: TideExtreme[];
  hours: HourRow[];
  rainLast72hMm: number;
  moon: { phase: string; illuminationPct: number };
  solunar: { majors: Period[]; minors: Period[] };
}
