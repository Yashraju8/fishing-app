import { phaseLabel, solunarPeriods } from './solunar';

it('solunar gives two majors on a normal day in Sydney', () => {
  const s = solunarPeriods(new Date('2026-11-27T00:00:00+11:00'), -34.07, 151.15);
  expect(s.majors).toHaveLength(2);
  expect(s.majors.every(p => p.end - p.start === 7200)).toBe(true);
});
it('solunar minors are one hour around moonrise and moonset', () => {
  const s = solunarPeriods(new Date('2026-11-27T00:00:00+11:00'), -34.07, 151.15);
  expect(s.minors.length).toBeGreaterThanOrEqual(1);
  expect(s.minors.length).toBeLessThanOrEqual(2);
  expect(s.minors.every(p => p.end - p.start === 3600)).toBe(true);
});
it('phaseLabel buckets', () => {
  expect(phaseLabel(0)).toBe('New moon');
  expect(phaseLabel(0.98)).toBe('New moon');
  expect(phaseLabel(0.25)).toBe('First quarter');
  expect(phaseLabel(0.5)).toBe('Full moon');
  expect(phaseLabel(0.62)).toBe('Waning gibbous');
});
