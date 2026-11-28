import { decodeFish, encodeFish, monthsOf } from './fish';

it('round-trips fish records', () => {
  const list = [{ key: 'ybream', months: 4095, count: 37 }, { key: 'dflat', months: 0b111000000111, count: 12 }];
  expect(decodeFish(encodeFish(list))).toEqual(list);
  expect(encodeFish(list)).toBe('ybream.4095.37|dflat.3591.12');
});
it('decodes empty or missing to []', () => { expect(decodeFish(undefined)).toEqual([]); expect(decodeFish('')).toEqual([]); });
it('drops malformed entries', () => expect(decodeFish('ybream.4095.37|bad|x.y.z')).toEqual([{ key: 'ybream', months: 4095, count: 37 }]));
it('monthsOf lists set months', () => expect(monthsOf(0b100000000011)).toEqual([1, 2, 12]));
