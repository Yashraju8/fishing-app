import { loadNear, nearbyCounts, type NearFile } from './nearby';

// Cell -682,3022 is centred on -34.075, 151.125; one cell north is ~5.6 km away, three cells north ~16.7 km.
const file: NearFile = {
  v: 1, step: 0.05, species: ['ybream', 'dflat'],
  cells: { '-682,3022': [0, 4, 1, 2], '-681,3022': [0, 3], '-679,3022': [1, 50] },
};

describe('nearbyCounts', () => {
  it('counts cells within 10 km, not beyond', () => {
    const counts = nearbyCounts(file, -34.075, 151.125);
    expect(counts.get('dflat')).toBe(2);
    expect(nearbyCounts(file, -33.925, 151.125, 2).get('dflat')).toBe(50);
  });
  it('adds the same fish across cells', () => {
    expect(nearbyCounts(file, -34.075, 151.125).get('ybream')).toBe(7);
  });
  it('is empty far from any records', () => {
    expect(nearbyCounts(file, -12.4, 130.8).size).toBe(0);
  });
});

describe('loadNear', () => {
  it('null when the file is missing', async () => {
    expect(await loadNear(async () => new Response('nope', { status: 404 }))).toBeNull();
  });
  it('null on bad JSON', async () => {
    expect(await loadNear(async () => new Response('{oops', { status: 200 }))).toBeNull();
  });
  it('null when the network fails', async () => {
    expect(await loadNear(async () => { throw new TypeError('offline'); })).toBeNull();
  });
  it('reads a good file', async () => {
    const got = await loadNear(async () => new Response(JSON.stringify(file), { status: 200 }));
    expect(got?.species).toEqual(['ybream', 'dflat']);
  });
});
