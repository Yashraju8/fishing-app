import { compass, formatTime } from './format';

it('formatTime uses the spot offset', () => {
  expect(formatTime(Date.UTC(2026, 10, 27, 19, 42) / 1000, 39600)).toBe('6:42 am');
});
it('formatTime handles noon and midnight', () => {
  expect(formatTime(Date.UTC(2026, 10, 27, 1, 5) / 1000, 39600)).toBe('12:05 pm');
  expect(formatTime(Date.UTC(2026, 10, 27, 13, 0) / 1000, 39600)).toBe('12:00 am');
});
it('compass names SSE', () => expect(compass(157)).toBe('SSE'));
it('compass wraps north', () => { expect(compass(355)).toBe('N'); expect(compass(-10)).toBe('N'); });
