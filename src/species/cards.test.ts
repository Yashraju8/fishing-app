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

// Phase 5
it('offshore guides warn about going out in a boat; bonito also about the rocks', () => {
  for (const k of ['tflat', 'mahi', 'bonito', 'morwong']) expect(cardByKey[k].caution, k).toMatch(/seaworthy boat/);
  expect(cardByKey.bonito.caution).toMatch(/lifejacket/);
  expect(cardByKey.tflat.caution).toMatch(/venomous/);
});
it('freshwater guides only use freshwater baits, and never live fish', () => {
  const fresh = ['earthworm', 'fwshrimp', 'fwyabby', 'grub', 'mudeye', 'corn', 'bread'];
  for (const k of ['bass', 'cod', 'gperch', 'rtrout', 'btrout', 'carp', 'redfin']) {
    for (const b of cardByKey[k].baits) expect(fresh, `${k}: ${b}`).toContain(b);
    expect(cardByKey[k].bait.bait, k).not.toMatch(/live (yakka|poddy|mullet|baitfish|minnow)/i);
  }
});
it('the trout guides mention the roe ban; cod and golden perch need the stronger outfit only for cod', () => {
  for (const k of ['rtrout', 'btrout']) expect(cardByKey[k].bait.bait, k).toMatch(/roe is banned/);
  expect(cardByKey.cod.outfit).toMatch(/6–8 kg/);
  expect(cardByKey.gperch.outfit).toBeUndefined();
});
