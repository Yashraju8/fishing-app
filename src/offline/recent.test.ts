import { cond, spot } from '../spot/testing';
import { findSaved, loadRecent, placeKey, saveRecent } from './recent';

const COND = cond();
const spotPlace = (id: string) => spot({ id });

beforeEach(() => localStorage.clear());

it('keeps the newest 10 and de-duplicates by spot id', () => {
  for (let i = 0; i < 12; i++) saveRecent(spotPlace(`n${i % 11}`), COND, 1000 + i);
  const r = loadRecent();
  expect(r).toHaveLength(10);
  expect(r[0].savedAt).toBe(1011);
  expect(new Set(r.map(e => (e.place as any).spot.id)).size).toBe(10);
});
it('survives corrupt storage', () => {
  localStorage.setItem('fishing.recent.v2', '{bad');
  expect(loadRecent()).toEqual([]);
});
it('keys checked points by coordinates to 4 decimals', () => {
  expect(placeKey({ kind: 'point', lat: -34.071234, lon: 151.153456, zone: null })).toBe('-34.0712,151.1535');
  expect(placeKey(spotPlace('w42'))).toBe('w42');
});
it('finds the saved entry for a place', () => {
  saveRecent(spotPlace('n7'), COND, 5000);
  expect(findSaved(spotPlace('n7'))?.savedAt).toBe(5000);
  expect(findSaved(spotPlace('n8'))).toBeUndefined();
});

it('old saved forecasts are ignored', () => {
  localStorage.setItem('fishing.recent.v1', JSON.stringify([{ place: spotPlace('n1'), conditions: {}, savedAt: 1 }]));
  expect(loadRecent()).toEqual([]);
  saveRecent(spotPlace('n2'), COND, 2);
  expect(JSON.parse(localStorage.getItem('fishing.recent.v2')!)).toHaveLength(1);
});
