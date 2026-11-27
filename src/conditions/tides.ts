import type { TideExtreme } from './types';

/**
 * High and low tides from an hourly sea-level series. Each strict local max/min of three samples is
 * refined with a parabola through those three points, which recovers the turning time between hours.
 */
export function findTideExtremes(times: number[], heights: (number | null)[]): TideExtreme[] {
  const out: TideExtreme[] = [];
  for (let i = 1; i < heights.length - 1; i++) {
    const a = heights[i - 1], b = heights[i], c = heights[i + 1];
    if (a === null || b === null || c === null) continue;
    const isHigh = b > a && b > c;
    const isLow = b < a && b < c;
    if (!isHigh && !isLow) continue;
    const denom = a - 2 * b + c;
    const offset = denom === 0 ? 0 : (0.5 * (a - c)) / denom;
    const step = times[i + 1] - times[i];
    out.push({
      time: Math.round(times[i] + step * offset),
      heightM: Math.round((b - 0.25 * (a - c) * offset) * 100) / 100,
      kind: isHigh ? 'high' : 'low',
    });
  }
  return out;
}
