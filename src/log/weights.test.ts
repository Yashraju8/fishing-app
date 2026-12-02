import { SPECIES } from '../species/catalogue';
import { LENGTH_WEIGHT, weightFrom, weightText } from './weights';

it('every figure has a source and sane values', () => {
  for (const [key, f] of Object.entries(LENGTH_WEIGHT)) {
    expect(SPECIES.some(s => s.key === key), key).toBe(true);
    expect(f.a > 0 && f.a < 1, key).toBe(true);
    expect(f.b > 2.5 && f.b < 3.5, key).toBe(true);
    expect(f.source, key).toMatch(/^https:\/\/www\.fishbase\.se\//);
  }
});
it('every fish has a figure; squid and crab don’t', () => {
  expect(Object.keys(LENGTH_WEIGHT).sort()).toEqual(SPECIES.map(s => s.key).filter(k => k !== 'squid' && k !== 'bscrab').sort());
});
it('weight text rounds by size', () => {
  const fig = { a: 0.01, b: 3, source: 'x' };
  expect(weightFrom(fig, 40)).toBe('≈\u00a0640\u00a0g');
  expect(weightFrom(fig, 60)).toBe('≈\u00a02.2\u00a0kg');
});
it('no figure or no length gives nothing', () => {
  expect(weightText('squid', 20)).toBeNull();
  expect(weightText('dflat', null)).toBeNull();
  expect(weightText('other', 30)).toBeNull();
});
it('a 40 cm snapper is about 1.3 kg', () => expect(weightText('snapper', 40)).toBe('≈\u00a01.3\u00a0kg'));
