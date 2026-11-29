import { CARDS, cardByKey } from './cards';
import { SPECIES } from './catalogue';

it('one card per species', () => {
  expect(CARDS.map(c => c.key)).toEqual(SPECIES.map(s => s.key));
});
it('kingfish needs extra gear', () => expect(cardByKey.king.outfit).toMatch(/\$100–240/));
it('rock blackfish carries the rock fishing caution', () => expect(cardByKey.drummer.caution).toMatch(/lifejacket/));

it('every card is complete', () => {
  for (const c of CARDS) {
    expect(c.bait.rigSteps.length, c.key).toBeGreaterThanOrEqual(3);
    expect(c.sources.length, c.key).toBeGreaterThanOrEqual(2);
    expect(c.sources.some(s => s.url.includes('dpi.nsw.gov.au')), c.key).toBe(true);
    expect(c.bestMonths.every(m => m >= 1 && m <= 12), c.key).toBe(true);
    expect(c.lure.lure && c.lure.how, c.key).toBeTruthy();
  }
});

it('no card says safe or guaranteed', () => {
  expect(JSON.stringify(CARDS)).not.toMatch(/\bsafe\b|guarantee/i);
});

it('sentences stay under 25 words', () => {
  const texts = (c: (typeof CARDS)[number]) => [
    c.looksLike, c.lookalikes, c.bestTides, c.whereItHolds, c.outfit ?? '', c.caution ?? '',
    c.bait.bait, c.bait.hook, c.bait.sinker, c.bait.leader, ...c.bait.rigSteps,
    c.lure.lure, c.lure.how,
  ];
  for (const c of CARDS) for (const t of texts(c)) {
    for (const sentence of t.split(/(?<=[.!?])\s+/)) {
      expect(sentence.split(/\s+/).length, `${c.key}: ${sentence}`).toBeLessThan(25);
    }
  }
});
