// 48-hour test conditions for the Forecast sheet: 27 Nov 2026 from 8 am, Sydney time.
import type { Conditions, HourRow, TideExtreme } from '../conditions/types';
import { cond } from '../spot/testing';

export const T0 = 1_795_726_800; // 8 am
const H = 3600;
const HIGH = T0 + 16 * H + 44 * 60; // 12:44 am
const HALF = 6.21 * H;
export const tideAt = (t: number) => 0.65 * Math.cos((2 * Math.PI * (t - HIGH)) / (2 * HALF));

export function row(time: number, over: Partial<HourRow> = {}): HourRow {
  return {
    time, windKmh: 12, gustKmh: 20, windDirDeg: 45, waveM: 1.2, swellM: 1.3, swellPeriodS: 11, swellDirDeg: 135,
    seaTempC: 21.4, rainMm: 0, tempC: 22, feelsC: 21, pressureHpa: 1010, weatherCode: 1, cloudPct: 20,
    tideM: Math.round(tideAt(time) * 100) / 100, ...over,
  };
}

export function cond48(over: Partial<Conditions> = {}): Conditions {
  const hours = Array.from({ length: 48 }, (_, i) => {
    const t = T0 + i * H;
    return row(t, {
      tempC: Math.round((19 + 4 * Math.sin((2 * Math.PI * (i - 2)) / 24)) * 10) / 10,
      feelsC: Math.round((18 + 4 * Math.sin((2 * Math.PI * (i - 2)) / 24)) * 10) / 10,
      windKmh: Math.round(12 + 6 * Math.sin(i / 4)),
      gustKmh: Math.round((12 + 6 * Math.sin(i / 4)) * 1.6),
      windDirDeg: (20 + i * 7) % 360,
      rainMm: [0, 1.1, 2.8, 0.4][i - 11] ?? 0,
      weatherCode: i >= 12 && i <= 14 ? 63 : i >= 9 && i <= 11 ? 3 : 1,
      pressureHpa: Math.round((i < 12 ? 1011 - i * 0.3 : 1007.4 + (i - 12) * 0.1) * 10) / 10,
      swellM: Math.round((1.4 - i * 0.01) * 100) / 100,
      swellPeriodS: 10 + Math.floor(i / 12),
    });
  });
  const tides: TideExtreme[] = [];
  for (let k = -2; k <= 6; k++) {
    const t = HIGH + k * HALF;
    if (t >= T0 - H && t <= T0 + 48 * H) tides.push({ time: Math.round(t), heightM: k % 2 === 0 ? 0.65 : -0.65, kind: k % 2 === 0 ? 'high' : 'low' });
  }
  return cond({
    fetchedAt: T0,
    hours,
    tides,
    sky: [
      { time: T0 + 11 * H + 56 * 60, kind: 'sunset' },
      { time: T0 + 15 * H + 36 * 60, kind: 'moonrise' },
      { time: T0 + 21 * H + 42 * 60, kind: 'sunrise' },
      { time: T0 + 28 * H + 10 * 60, kind: 'moonset' },
      { time: T0 + 35 * H + 57 * 60, kind: 'sunset' },
      { time: T0 + 45 * H + 41 * 60, kind: 'sunrise' },
    ],
    solunar: {
      majors: [{ start: T0 + 22 * H, end: T0 + 24 * H }, { start: T0 + 34 * H, end: T0 + 36 * H }],
      minors: [{ start: T0 + 15 * H, end: T0 + 16 * H }, { start: T0 + 27.7 * H, end: T0 + 28.7 * H }],
    },
    moon: { phase: 'Waning gibbous', illuminationPct: 82 },
    ...over,
  });
}
