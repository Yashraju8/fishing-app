import { phaseLabel, skyEvents, solunarPeriods } from './solunar';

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

it('sky events cover both days in order', () => {
  const from = Date.parse('2026-11-27T00:00:00+11:00') / 1000;
  const ev = skyEvents(from, from + 48 * 3600, -33.87, 151.21);
  const local = (t: number) => { const d = new Date((t + 39600) * 1000); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const rises = ev.filter(e => e.kind === 'sunrise'), sets = ev.filter(e => e.kind === 'sunset');
  expect(rises).toHaveLength(2);
  expect(sets).toHaveLength(2);
  // Sydney almanac, 27 Nov: sunrise about 5:39 am, sunset about 7:52 pm.
  expect(Math.abs(local(rises[0].time) - (5 * 60 + 39))).toBeLessThanOrEqual(5);
  expect(Math.abs(local(sets[0].time) - (19 * 60 + 52))).toBeLessThanOrEqual(5);
  expect(ev.filter(e => e.kind === 'moonrise').length).toBeGreaterThanOrEqual(1);
  expect(ev.map(e => e.time)).toEqual([...ev.map(e => e.time)].sort((a, b) => a - b));
  expect(ev.every(e => e.time >= from && e.time <= from + 48 * 3600)).toBe(true);
});
