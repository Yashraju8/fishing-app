export interface TideExtreme { time: number; heightM: number; kind: 'high' | 'low' }
export interface Period { start: number; end: number }
export interface HourRow {
  time: number; windKmh: number; gustKmh: number; windDirDeg: number;
  waveM: number | null; swellM: number | null; swellPeriodS: number | null; swellDirDeg: number | null;
  seaTempC: number | null; rainMm: number;
  tempC: number; feelsC: number; pressureHpa: number; weatherCode: number; cloudPct: number;
  /** Modelled sea level (m above average), shifted by the tide correction; null without sea data. */
  tideM: number | null;
}
export interface SkyEvent { time: number; kind: 'sunrise' | 'sunset' | 'moonrise' | 'moonset' }
export interface Conditions {
  fetchedAt: number;
  utcOffsetSec: number;
  seaPoint: { lat: number; lon: number; distanceKm: number } | null;
  tideCorrection?: { name: string; offsetMin: number } | null;
  tides: TideExtreme[];
  /** 48 rows from the start of the current hour. */
  hours: HourRow[];
  sky: SkyEvent[];
  rainLast72hMm: number;
  moon: { phase: string; illuminationPct: number };
  solunar: { majors: Period[]; minors: Period[] };
}
