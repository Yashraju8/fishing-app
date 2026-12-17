import { CARDS } from './cards';
import { TACKLE, TACKLE_CHECKED, bcfSearchUrl, type Tackle } from './tackle';

const texts = (t: Tackle) => [
  ...t.baits.flatMap(b => [b.name, b.where, b.how]),
  ...t.rigs.flatMap(r => [r.name, r.when, r.line, r.leader, r.hook, r.sinker, r.buy?.name ?? '']),
  ...t.lures.flatMap(l => [l.name, l.type, l.size ?? '', l.colour ?? '', l.how]),
  t.lureNote ?? '',
];

it('builds a BCF search link with the words encoded', () => {
  expect(bcfSearchUrl('Bassman spinner bait 3/8oz')).toBe('https://www.bcf.com.au/search?q=Bassman%20spinner%20bait%203%2F8oz');
});

it('has tackle for every fish, and no more', () => {
  expect(Object.keys(TACKLE).sort()).toEqual(CARDS.map(c => c.key).sort());
});

it('every fish has 2–4 baits, a rig, and lures or a note saying why not', () => {
  for (const c of CARDS) {
    const t = TACKLE[c.key];
    expect(t.baits.length, c.key).toBeGreaterThanOrEqual(2);
    expect(t.baits.length, c.key).toBeLessThanOrEqual(4);
    expect(t.rigs.length, c.key).toBeGreaterThanOrEqual(1);
    expect(t.lures.length, c.key).toBeLessThanOrEqual(3);
    expect(t.lures.length > 0 || !!t.lureNote, c.key).toBe(true);
    for (const l of t.lures) expect(l.bcf.trim(), `${c.key}: ${l.name}`).not.toBe('');
    for (const r of t.rigs) if (r.buy) expect(r.buy.bcf.trim(), `${c.key}: ${r.name}`).not.toBe('');
  }
});

it('every bait photo on a card has a bait tip', () => {
  for (const c of CARDS) {
    const keys = TACKLE[c.key].baits.map(b => b.bait);
    for (const b of c.baits) expect(keys, `${c.key}: ${b}`).toContain(b);
  }
});

it('shows no prices, and never says safe or guaranteed', () => {
  const all = JSON.stringify(TACKLE);
  expect(all).not.toMatch(/\$/);
  expect(all).not.toMatch(/\bsafe\b|guarantee/i);
});

it('sentences stay under 25 words', () => {
  for (const c of CARDS) for (const t of texts(TACKLE[c.key])) {
    for (const sentence of t.split(/(?<=[.!?])\s+/)) {
      expect(sentence.split(/\s+/).length, `${c.key}: ${sentence}`).toBeLessThan(25);
    }
  }
});

it('freshwater fish use freshwater baits only, never live fish', () => {
  const fresh = ['earthworm', 'fwshrimp', 'fwyabby', 'grub', 'mudeye', 'corn', 'bread', null];
  for (const k of ['bass', 'cod', 'gperch', 'rtrout', 'btrout', 'carp', 'redfin']) {
    for (const b of TACKLE[k].baits) {
      expect(fresh, `${k}: ${b.name}`).toContain(b.bait);
      expect(`${b.name} ${b.where} ${b.how}`, k).not.toMatch(/live (fish|yakka|poddy|mullet|baitfish|minnow|galaxias)/i);
    }
  }
  for (const k of ['rtrout', 'btrout']) expect(JSON.stringify(TACKLE[k].baits), k).toMatch(/roe is banned/);
});

it('gear that is not a lure gets its own title', () => {
  expect(TACKLE.squid.lureTitle).toBe('Squid jigs');
  expect(TACKLE.bscrab.lureTitle).toBe('Crab gear');
  expect(TACKLE.yscad.lureTitle).toBe('Bait jigs');
  expect(TACKLE.luderick.lureTitle).toBe('Floats');
  expect(TACKLE.bscrab.lureNote).toMatch(/4 hoop/);
  expect(TACKLE.ybream.lureTitle).toBeUndefined();
});

it('records the day the lures were checked', () => {
  expect(TACKLE_CHECKED).toBe('2026-12-17');
});
