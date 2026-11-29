import { SPECIES } from './catalogue';
import { LIMITS_CHECKED, limitFor, limitsStale, limitText, NSW_LIMITS, NSW_LIMITS_URL } from './limits';

it('every species has a limit entry', () => {
  for (const s of SPECIES) expect(NSW_LIMITS.find(l => l.key === s.key), s.key).toBeDefined();
});
it('new limits match the official page', () => {
  expect(limitFor('king')).toMatchObject({ legalLengthCm: 65, dailyBag: 5 });
  expect(limitFor('salmon')).toMatchObject({ legalLengthCm: null, dailyBag: 5 });
  expect(limitFor('twhiting')).toMatchObject({ legalLengthCm: null, dailyBag: 20, sharedGroup: 'whiting' });
  expect(limitFor('bsflat')).toMatchObject({ legalLengthCm: 33, dailyBag: 10, sharedGroup: 'flathead', possession: 20 });
  expect(limitFor('flounder')).toMatchObject({ legalLengthCm: 25, dailyBag: 20, sharedGroup: 'flounder-sole' });
  expect(limitFor('drummer')).toMatchObject({ legalLengthCm: 30, dailyBag: 10 });
});
it('checked date is a real ISO date', () => expect(LIMITS_CHECKED).toMatch(/^2026-\d{2}-\d{2}$/));
it('links to the official page', () => expect(NSW_LIMITS_URL).toBe('https://www.dpi.nsw.gov.au/fishing/recreational/fishing-rules-and-regs/saltwater-bag-and-size-limits'));
it('limitText shows length, bag and shared group', () => {
  expect(limitText({ key: 'x', legalLengthCm: 27, dailyBag: 20, sharedGroup: 'whiting' })).toBe('Legal length 27 cm · Bag 20 (shared, in total)');
  expect(limitText({ key: 'x', legalLengthCm: null, dailyBag: 20 })).toBe('No legal length · Bag 20');
});
it('limitText shows a slot limit and possession limit', () => {
  expect(limitText({ key: 'x', legalLengthCm: 36, maxLengthCm: 70, dailyBag: 5, possession: 10 })).toBe('Legal length 36–70 cm · Bag 5 · 10 in possession');
});

it('limits go stale 6 months after the check date', () => {
  expect(limitsStale(new Date('2027-05-01'), '2026-11-28')).toBe(false);
  expect(limitsStale(new Date('2027-06-01'), '2026-11-28')).toBe(true);
});
it('bream and tarwhine share one bag', () => {
  const b = NSW_LIMITS.find(l => l.key === 'ybream')!, t = NSW_LIMITS.find(l => l.key === 'tarwhine')!;
  expect(b.sharedGroup).toBe(t.sharedGroup);
  expect(b).toMatchObject({ legalLengthCm: 25, dailyBag: 10, possession: 20 });
  expect(t).toMatchObject({ legalLengthCm: 20, dailyBag: 10, possession: 20 });
});
it('dusky flathead has a 36–70 cm slot', () => {
  expect(NSW_LIMITS.find(l => l.key === 'dflat')).toMatchObject({ legalLengthCm: 36, maxLengthCm: 70, dailyBag: 5, possession: 10 });
});
