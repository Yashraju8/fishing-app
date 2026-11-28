import { fishForSpot, parseCell, type Grid } from './fish-index';

const grids: Record<string, Grid> = {
  ybream: new Map([['-34.07,151.13', [2,0,0,0,0,0,0,0,0,0,0,3]], ['-34.3,151.13', [9,9,9,9,9,9,9,9,9,9,9,9]]]),
  dflat: new Map([['-34.08,151.14', [0,1,0,0,0,0,0,0,0,0,0,0]]]),
};

it('parses ALA grid labels, including short ones', () => {
  expect(parseCell('-34.07,151.13')).toEqual([-34.07, 151.13]);
  expect(parseCell('-34,151.1')).toEqual([-34, 151.1]);
  expect(parseCell('Not supplied')).toBeNull();
});
it('sums cells within the radius and sets month bits', () => {
  expect(fishForSpot(grids, -34.0735, 151.153, 3)).toEqual([
    { key: 'ybream', months: 0b100000000001, count: 5 },
    { key: 'dflat', months: 0b000000000010, count: 1 },
  ]);
});
it('ignores cells outside the radius', () => {
  const out = fishForSpot(grids, -34.3, 151.13, 3);
  expect(out[0]).toEqual({ key: 'ybream', months: 4095, count: 108 });
  expect(out.find(f => f.key === 'dflat')).toBeUndefined();
});
it('keeps the top 10 only', () => {
  const many: Record<string, Grid> = Object.fromEntries(Array.from({ length: 12 }, (_, i) =>
    [`k${String.fromCharCode(97 + i)}`, new Map([['-34.07,151.13', [i + 1, 0,0,0,0,0,0,0,0,0,0,0]]])]));
  const out = fishForSpot(many, -34.07, 151.13, 3);
  expect(out).toHaveLength(10);
  expect(out[0].key).toBe('kl');
});
it('returns [] far from any record', () => expect(fishForSpot(grids, -20, 140, 3)).toEqual([]));
