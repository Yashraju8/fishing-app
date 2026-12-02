import { SPECIES } from './catalogue';
import { checkedFor, FRESH_LIMITS_CHECKED, LIMITS_CHECKED, limitFor, limitsStale, limitsUrl, limitText, NSW_LIMITS, NSW_LIMITS_URL, seasonNow } from './limits';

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

// Phase 5 (copied from the NSW freshwater and saltwater pages, 2 Dec 2026).
const at = (iso: string) => Date.parse(`${iso}T12:00:00+10:00`) / 1000;
it('the new fish match the design rules table', () => {
  expect(limitFor('bass')).toMatchObject({ legalLengthCm: null, dailyBag: 2, sharedGroup: 'bass-perch', possession: 4, fresh: true, oneOver: { cm: 35, where: 'in rivers' } });
  expect(limitFor('cod')).toMatchObject({ legalLengthCm: 55, maxLengthCm: 75, dailyBag: 2, possession: 4, fresh: true });
  expect(limitFor('gperch')).toMatchObject({ legalLengthCm: 30, dailyBag: 5, possession: 10, fresh: true });
  for (const k of ['rtrout', 'btrout']) expect(limitFor(k), k).toMatchObject({ legalLengthCm: 25, dailyBag: 5, sharedGroup: 'trout', possession: 10, fresh: true });
  for (const k of ['carp', 'redfin']) expect(limitFor(k), k).toMatchObject({ legalLengthCm: null, dailyBag: null, fresh: true });
  expect(limitFor('tflat')).toMatchObject({ legalLengthCm: 33, dailyBag: 10, sharedGroup: 'flathead', possession: 20 });
  expect(limitFor('mahi')).toMatchObject({ legalLengthCm: 60, dailyBag: 10, oneOver: { cm: 110 } });
  expect(limitFor('bonito')).toMatchObject({ legalLengthCm: null, dailyBag: 10 });
  expect(limitFor('morwong')).toMatchObject({ legalLengthCm: 30, dailyBag: 10 });
  for (const k of ['tflat', 'mahi', 'bonito', 'morwong']) expect(limitFor(k)?.fresh, k).toBeUndefined();
});
it('pest fish carry NSW advice, and only they do', () => {
  expect(limitFor('carp')?.pest?.guide).toMatch(/killed humanely/);
  expect(limitFor('redfin')?.pest?.released).toMatch(/illegal/);
  expect(NSW_LIMITS.filter(l => l.pest).map(l => l.key).sort()).toEqual(['carp', 'redfin']);
});
it('freshwater fish link to the freshwater page and its own check date', () => {
  expect(limitsUrl(limitFor('cod')!)).toBe('https://www.dpi.nsw.gov.au/fishing/recreational/fishing-rules-and-regs/freshwater-bag-and-size-limits');
  expect(limitsUrl(limitFor('tflat')!)).toBe(NSW_LIMITS_URL);
  expect(checkedFor(limitFor('cod')!)).toBe(FRESH_LIMITS_CHECKED);
  expect(FRESH_LIMITS_CHECKED).toBe('2026-12-02');
  expect(checkedFor(limitFor('dflat')!)).toBe(LIMITS_CHECKED);
});
it('limitText adds "only 1 over"', () => {
  expect(limitText(limitFor('bass')!)).toBe('No legal length · Bag 2 (shared, in total) · 4 in possession · Only 1 over 35 cm in rivers');
  expect(limitText(limitFor('mahi')!)).toBe('Legal length 60 cm · Bag 10 · Only 1 over 110 cm');
  expect(limitText(limitFor('carp')!)).toBe('No legal length · No bag limit');
});
it('seasonNow reports a season in force, else null', () => {
  expect(seasonNow('cod', at('2027-10-01'))).toMatchObject({ inForce: true, end: '2027-11-30' });
  expect(seasonNow('cod', at('2026-12-02'))).toBeNull();
  expect(seasonNow('bass', at('2027-06-20'))).toMatchObject({ end: '2027-08-31' });
  expect(seasonNow('rtrout', at('2027-07-01'))).toMatchObject({ end: '2027-10-01' });
  expect(seasonNow('dflat', at('2027-07-01'))).toBeNull();
  expect(seasonNow('other', at('2027-07-01'))).toBeNull();
});
