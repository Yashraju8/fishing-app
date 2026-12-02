import { fish, snap, T, trip } from './testing';
import { bagToday, lengths, personalBests, saveMessages, speciesId, speciesName, spotHistory, whatsWorking } from './records';
import type { Catch, LogData } from './types';

const H = 3600;
const log = (catches: Catch[], trips = [trip()]): LogData => ({ trips, catches });

it('PB is the longest measured fish, kept or released', () => {
  const d = log([fish({ id: 'a', lengthCm: 41 }), fish({ id: 'b', lengthCm: 52, kept: false }), fish({ id: 'c', lengthCm: null })]);
  expect(personalBests(d).get('dflat')?.id).toBe('b');
});
it('the earlier fish keeps the PB on a tie', () => {
  const d = log([fish({ id: 'late', at: T + 2 * H, lengthCm: 50 }), fish({ id: 'early', at: T + H, lengthCm: 50 })]);
  expect(personalBests(d).get('dflat')?.id).toBe('early');
});
it('deleting the PB fish hands PB to the next longest', () => {
  const d = log([fish({ id: 'a', lengthCm: 41 }), fish({ id: 'b', lengthCm: 52, deleted: true })]);
  expect(personalBests(d).get('dflat')?.lengthCm).toBe(41);
});
it('typed species group by name, any capitals', () => {
  const d = log([
    fish({ id: 'a', species: 'other', otherName: 'Old wife', lengthCm: 30, at: T + H }),
    fish({ id: 'b', species: 'other', otherName: ' old wife', lengthCm: 34, at: T + 2 * H }),
  ]);
  expect(speciesId(d.catches[0])).toBe(speciesId(d.catches[1]));
  expect(personalBests(d).get(speciesId(d.catches[0]))?.lengthCm).toBe(34);
  expect(speciesName(speciesId(d.catches[0]), d)).toBe('Old wife');
  expect(speciesName('dflat', d)).toBe('Dusky flathead');
});
it('lengths lists every catch of a species newest first', () => {
  const d = log([fish({ id: 'a', at: T + H }), fish({ id: 'b', at: T + 3 * H }), fish({ id: 'x', species: 'ybream' })]);
  expect(lengths(d, 'dflat').map(c => c.id)).toEqual(['b', 'a']);
});
it('only kept fish today count towards the bag, shared limits together', () => {
  const kept = [1, 2, 3].map(i => fish({ id: `b${i}`, species: 'bsflat' }));
  const d = log([
    ...kept, fish({ id: 'b4', species: 'bsflat', kept: false }), fish({ id: 'old', species: 'bsflat', at: T - 24 * H }),
    fish({ id: 'tw', species: 'twhiting', kept: false }),
  ]);
  expect(bagToday(d, T + 2 * H)).toEqual([{ label: 'flathead (not dusky)', kept: 3, bag: 10 }]);
});
it('undersize kept fish must go back; released say nothing', () => {
  const d = log([fish({ id: 'pb', lengthCm: 41, kept: false, at: T - 24 * 3600 })]); // a longer fish already, so no PB line
  expect(saveMessages(d, fish({ lengthCm: 30 }))).toEqual(['Under the 36 cm legal length. It must go back.']);
  expect(saveMessages(d, fish({ lengthCm: 30, kept: false }))).toEqual([]);
});
it('over the dusky flathead maximum', () => {
  expect(saveMessages(log([]), fish({ lengthCm: 72 }))).toEqual(['Over the 70 cm maximum. It must go back.', 'First PB: 72 cm']);
});
it('the 5th kept kingfish reaches the bag; the 6th is over', () => {
  const four = [1, 2, 3, 4].map(i => fish({ id: `k${i}`, species: 'king', lengthCm: null }));
  const fifth = fish({ id: 'k5', species: 'king', lengthCm: null });
  expect(saveMessages(log(four), fifth)).toEqual(['That’s today’s bag limit: 5 yellowtail kingfish. Any more must go back.']);
  expect(saveMessages(log([...four, fifth]), fish({ id: 'k6', species: 'king', lengthCm: null })))
    .toEqual(['Over today’s bag limit of 5 yellowtail kingfish. This one must go back.']);
});
it('new PB and first PB messages', () => {
  expect(saveMessages(log([]), fish({ lengthCm: 41, kept: false }))).toEqual(['First PB: 41 cm']);
  expect(saveMessages(log([fish({ id: 'a', lengthCm: 41 })]), fish({ id: 'b', lengthCm: 52, kept: false }))).toEqual(['New PB: 52 cm, beats 41 cm']);
  expect(saveMessages(log([fish({ id: 'a', lengthCm: 41 })]), fish({ id: 'b', lengthCm: 38, kept: false }))).toEqual([]);
});
it('what’s working needs 3 catches, then counts tides, times, baits and spots', () => {
  const w = (tide: 'rising' | 'falling') => ({ tide, tideM: 1, windKmh: 10, windDirDeg: 0, seaTempC: 20, weatherCode: 0 });
  const c = [
    fish({ id: 'a', conditions: snap(T, { weather: w('rising') }) }),
    fish({ id: 'b', bait: 'lure', conditions: snap(T, { weather: w('rising'), timeOfDay: 'dusk' }) }),
  ];
  expect(whatsWorking(log(c), 'dflat')).toBeNull();
  const r = whatsWorking(log([...c, fish({ id: 'c', conditions: snap(T, { weather: w('falling') }) })]), 'dflat')!;
  expect(r.total).toBe(3);
  expect(r.tide).toEqual([{ label: 'rising', n: 2 }, { label: 'falling', n: 1 }]);
  expect(r.timeOfDay).toEqual([{ label: 'dawn', n: 2 }, { label: 'dusk', n: 1 }]);
  expect(r.bait).toEqual([{ label: 'Peeled prawn', n: 2 }, { label: 'Lure', n: 1 }]);
  expect(r.place).toEqual([{ label: 'Wallys Wharf', n: 3 }]);
});
it('spot history counts blank trips', () => {
  const trips = [trip(), trip({ id: 't2', start: T + 24 * H }), trip({ id: 't3', start: T + 48 * H })];
  expect(spotHistory(log([fish()], trips))).toEqual([{ place: 'Wallys Wharf', trips: 3, withFish: 1 }]);
});
