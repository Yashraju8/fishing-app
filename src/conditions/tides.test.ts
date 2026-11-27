import { findTideExtremes } from './tides';

it('findTideExtremes finds a high and a low on a sine tide', () => {
  const t = Array.from({ length: 26 }, (_, i) => 1_700_000_000 + i * 3600);
  const h = t.map(x => Math.sin(((x - t[0]) / 3600) * (2 * Math.PI / 12.42)));
  const ex = findTideExtremes(t, h);
  expect(ex[0]).toMatchObject({ kind: 'high' });
  expect(ex[0].heightM).toBeCloseTo(1, 1);
  expect(Math.abs(ex[0].time - (t[0] + 3.105 * 3600))).toBeLessThan(600);
  expect(ex[1]).toMatchObject({ kind: 'low' });
  expect(ex[1].heightM).toBeCloseTo(-1, 1);
});
it('findTideExtremes skips gaps', () => {
  expect(findTideExtremes([0, 3600, 7200], [0.1, null, 0.2])).toEqual([]);
});
it('findTideExtremes rounds heights to centimetres', () => {
  const ex = findTideExtremes([0, 3600, 7200], [0.5, 1.23456, 0.5]);
  expect(ex).toEqual([{ time: 3600, heightM: 1.23, kind: 'high' }]);
});

it('finds a turning point that sits flat for two readings', () => {
  const t = [0, 3600, 7200, 10800];
  expect(findTideExtremes(t, [0.5, -0.42, -0.42, 0.5])).toEqual([{ time: 5400, heightM: -0.42, kind: 'low' }]);
});
it('does not count a flat stretch on a rising tide', () => {
  expect(findTideExtremes([0, 3600, 7200, 10800], [0.1, 0.3, 0.3, 0.5])).toEqual([]);
});
