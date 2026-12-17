import { buildNear } from './build-near';
import type { Grid } from './fish-index';

const m = (first: number, last = 0) => [first, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, last];

describe('buildNear', () => {
  it('sums months into 0.05° cells', () => {
    const grids: Record<string, Grid> = { ybream: new Map([['-34.07,151.13', m(1, 2)], ['-34.06,151.14', m(3)]]) };
    expect(buildNear(grids)).toEqual({ v: 1, step: 0.05, species: ['ybream'], cells: { '-682,3022': [0, 6] } });
  });
  it('leaves out species with no records in a cell', () => {
    const grids: Record<string, Grid> = {
      ybream: new Map([['-34.07,151.13', m(1)]]),
      dflat: new Map([['-34.07,151.13', m(0)], ['-33.8,151.29', m(2)]]),
    };
    const near = buildNear(grids);
    expect(near.species).toEqual(['ybream', 'dflat']);
    expect(near.cells['-682,3022']).toEqual([0, 1]);
    expect(near.cells['-676,3025']).toEqual([1, 2]);
  });
  it('skips labels it cannot read', () => {
    expect(buildNear({ ybream: new Map([['Not supplied', m(5)]]) }).cells).toEqual({});
  });
});
