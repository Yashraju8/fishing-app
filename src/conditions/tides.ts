import type { TideExtreme } from './types';

/**
 * High and low tides from an hourly sea-level series. A turning point is a sample (or a run of equal
 * samples, since the model rounds to the centimetre) with both neighbours lower (high) or both higher
 * (low). A single-sample turn is refined with a parabola through its three points; a flat run is
 * centred on the run.
 */
export function findTideExtremes(times: number[], heights: (number | null)[]): TideExtreme[] {
  const out: TideExtreme[] = [];
  for (let i = 1; i < heights.length - 1; i++) {
    const a = heights[i - 1], b = heights[i];
    if (a === null || b === null) continue;
    let j = i + 1; // first index after the run of values equal to b
    while (j < heights.length && heights[j] === b) j++;
    if (j >= heights.length) break;
    const c = heights[j];
    if (c === null) { i = j; continue; }
    const isHigh = b > a && b > c;
    const isLow = b < a && b < c;
    if (isHigh || isLow) {
      const kind = isHigh ? 'high' : 'low';
      if (j === i + 1) {
        const denom = a - 2 * b + c;
        const offset = denom === 0 ? 0 : (0.5 * (a - c)) / denom;
        out.push({
          time: Math.round(times[i] + (times[i + 1] - times[i]) * offset),
          heightM: Math.round((b - 0.25 * (a - c) * offset) * 100) / 100,
          kind,
        });
      } else {
        out.push({ time: Math.round((times[i] + times[j - 1]) / 2), heightM: Math.round(b * 100) / 100, kind });
      }
    }
    i = j - 1;
  }
  return out;
}
