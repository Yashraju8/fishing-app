import { cond } from '../spot/testing';
import { hourLabel, isNight, makeTimeline, midnights, nightBands, niceTicks, xOf } from './timeline';

const T0 = 1_795_726_800; // 27 Nov 2026 08:00 Sydney

it('timeline starts at the first row and places hours in columns', () => {
  const tl = makeTimeline(cond(), 42, T0 + 1800);
  expect(tl.start).toBe(T0);
  expect(tl.hours).toHaveLength(8);
  expect(xOf(tl, tl.hours[3] + 1800)).toBe(3.5 * 42);
  expect(xOf(tl, tl.now)).toBe(21);
});
it('midnights fall on local midnight', () => {
  const from7pm = T0 + 11 * 3600; // 7 pm
  const c = cond({ hours: cond().hours.map((h, i) => ({ ...h, time: from7pm + i * 3600 })) });
  expect(midnights(makeTimeline(c, 42, from7pm))).toEqual([5 * 42]);
});
it('night bands run from sunset to sunrise, clipped to the chart', () => {
  const c = cond({ hours: Array.from({ length: 30 }, (_, i) => ({ ...cond().hours[0], time: T0 + i * 3600 })) });
  const tl = makeTimeline(c, 42, T0);
  const [sunset, sunrise] = c.sky.map(e => e.time);
  expect(nightBands(tl, c.sky)).toEqual([[xOf(tl, sunset), xOf(tl, sunrise)]]);
  const before = cond({ sky: [{ time: T0 - 3600, kind: 'sunrise' }, { time: T0 + 3600, kind: 'sunset' }] });
  expect(nightBands(makeTimeline(before, 42, T0), before.sky)).toEqual([[42, 8 * 42]]);
  const startsAtNight = cond({ sky: [{ time: T0 + 2 * 3600, kind: 'sunrise' }] });
  expect(nightBands(makeTimeline(startsAtNight, 42, T0), startsAtNight.sky)).toEqual([[0, 84]]);
});
it('isNight follows the sun events', () => {
  const c = cond();
  const [sunset, sunrise] = c.sky.map(e => e.time);
  expect(isNight(sunset - 60, c.sky)).toBe(false);
  expect(isNight(sunset + 60, c.sky)).toBe(true);
  expect(isNight(sunrise + 60, c.sky)).toBe(false);
});
it('niceTicks picks round values inside the range', () => {
  expect(niceTicks(1006.4, 1011.8, 3)).toEqual([1007, 1009, 1011]);
  expect(niceTicks(-0.7, 0.8, 3)).toEqual([-0.5, 0, 0.5]);
  expect(niceTicks(0, 35, 3)).toEqual([10, 20, 30]);
  expect(niceTicks(5, 5, 3).every(Number.isFinite)).toBe(true);
});
it('hour labels use the spot clock', () => {
  expect(hourLabel(T0, 39600)).toBe('8 am');
  expect(hourLabel(T0 + 4 * 3600, 39600)).toBe('12 pm');
  expect(hourLabel(T0 + 16 * 3600, 39600)).toBe('12 am');
});
it('niceTicks prefers whole steps when they fit', () => {
  expect(niceTicks(0, 34, 3)).toEqual([10, 20, 30]);
  expect(niceTicks(12, 26, 3)).toEqual([15, 20, 25]);
});
