import { cond48, T0 } from '../forecast/testing';
import { CARDS, cardByKey } from './cards';
import { band, bestWindows, goodTimes, prefsText, TIDE_PREFS, TIME_PREFS } from './goodTimes';

const H = 3600;
const c = cond48();
const at = (key: string, hoursFromT0: number) => goodTimes(c, cardByKey[key].bite)[Math.floor(hoursFromT0)];

it('scores are 0–100, one per hour row', () => {
  for (const card of CARDS) {
    const s = goodTimes(c, card.bite);
    expect(s).toHaveLength(48);
    expect(s.every(v => Number.isInteger(v) && v >= 0 && v <= 100)).toBe(true);
  }
});
it('dawn scores higher than mid-morning for bream', () => {
  expect(at('ybream', 21)).toBeGreaterThan(at('ybream', 26) + 15); // 5–6 am vs 10–11 am
});
it('flathead peaks before low tide, not at high tide', () => {
  const low = c.tides.find(t => t.kind === 'low' && t.time > T0)!;   // 6:31 pm
  const high = c.tides.find(t => t.kind === 'high' && t.time > T0)!; // 12:18 pm
  const beforeLow = Math.floor((low.time - 0.6 * H - T0) / H);
  expect(at('dflat', beforeLow)).toBeGreaterThan(at('dflat', Math.floor((high.time - T0) / H)) + 20);
});
it('whiting scores the rising tide above the falling tide', () => {
  expect(at('swhiting', 14)).toBeGreaterThan(at('swhiting', 7)); // 10 pm rising vs 3 pm falling
});
it('squid scores night above midday', () => {
  expect(at('squid', 16)).toBeGreaterThan(at('squid', 4)); // 12:30 am vs 12:30 pm, both near a high
});
it('no prefs still rewards dawn, dusk and tide changes', () => {
  const s = goodTimes(c, null);
  expect(s[11]).toBeGreaterThan(s[2]); // dusk
  expect(s[4]).toBeGreaterThan(s[2]);  // high tide at 12:18 pm
});
it('no sea data drops the tide parts, not the scores', () => {
  const s = goodTimes({ ...c, tides: [] }, cardByKey.dflat.bite);
  expect(s).toHaveLength(48);
  expect(Math.max(...s)).toBeLessThan(65);
});
it('best windows merge consecutive good hours and say why', () => {
  const s = goodTimes(c, cardByKey.ybream.bite);
  const w = bestWindows(c, s);
  expect(w.length).toBeGreaterThanOrEqual(1);
  expect(w.length).toBeLessThanOrEqual(3);
  for (let i = 1; i < w.length; i++) expect(w[i].start).toBeGreaterThan(w[i - 1].end);
  const sunrise = c.sky.find(e => e.kind === 'sunrise')!.time;
  const dawn = w.find(x => x.start <= sunrise && x.end >= sunrise)!;
  expect(dawn.why).toMatch(/^Dawn/);
  expect(dawn.end - dawn.start).toBeGreaterThanOrEqual(2 * H);
});
it('best windows fall back to the best OK hours when nothing is good', () => {
  const s = Array.from({ length: 48 }, (_, i) => (i === 5 ? 50 : i === 30 ? 45 : 20));
  const w = bestWindows(c, s);
  expect(w.map(x => (x.start - T0) / H)).toEqual([5, 30]);
});
it('bands', () => {
  expect([band(65), band(64), band(40), band(39)]).toEqual(['good', 'ok', 'ok', 'quiet']);
});
it('every card has bite prefs using known values', () => {
  for (const card of CARDS) {
    expect(card.bite, card.key).toBeDefined();
    for (const t of card.bite.tide) expect(TIDE_PREFS).toContain(t);
    for (const t of card.bite.time) expect(TIME_PREFS).toContain(t);
  }
});
it('prefs read as a short line', () => {
  expect(prefsText(cardByKey.ybream.bite)).toBe('Moving tide · dawn, dusk, after dark');
  expect(prefsText(cardByKey.dflat.bite)).toBe('End of the run-out tide');
  expect(prefsText(cardByKey.squid.bite)).toBe('Around high tide · dawn, dusk, after dark');
  expect(prefsText(cardByKey.ljacket.bite)).toBe('Any tide, any time');
});
it('neighbouring OK hours make one window', () => {
  const s = Array.from({ length: 48 }, (_, i) => (i === 34 ? 50 : i === 35 ? 58 : 20));
  const w = bestWindows(c, s);
  expect(w.map(x => [(x.start - T0) / H, (x.end - T0) / H])).toEqual([[34, 36]]);
});
