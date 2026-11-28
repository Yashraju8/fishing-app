import { SPECIES } from './catalogue';
import { LIMITS_CHECKED, limitText, NSW_LIMITS, NSW_LIMITS_URL } from './limits';

it('every card species has a limit entry', () => {
  for (const s of SPECIES.filter(s => s.hasCard)) expect(NSW_LIMITS.find(l => l.key === s.key), s.key).toBeDefined();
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
