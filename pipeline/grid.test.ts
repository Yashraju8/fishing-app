import { sourceOf } from './grid';

const guide = { ybream: { credit: 'Mark McGrouther', licence: 'CC BY 4.0', sourceUrl: 'https://commons.wikimedia.org/wiki/File:x.jpg' } };
const cands = { strev: [{ n: 3, credit: 'Jo Bloggs', licence: 'CC BY 4.0', sourceUrl: 'https://www.inaturalist.org/photos/1' }] };

it('a guide pick cuts the guide photo and keeps its credit', () => {
  expect(sourceOf('ybream', 'guide', 'c', guide, cands)).toEqual({ input: 'public/photos/ybream.webp', args: [], credit: guide.ybream });
});
it('a candidate pick cuts that candidate, with its turn and method', () => {
  const s = sourceOf('strev', { n: 3, turn: 8, white: true }, 'cands', guide, cands);
  expect(s.input).toBe('cands/strev-3.jpg');
  expect(s.args).toEqual(['--turn', '8', '--white']);
  expect(s.credit).toEqual({ credit: 'Jo Bloggs', licence: 'CC BY 4.0', sourceUrl: 'https://www.inaturalist.org/photos/1' });
});
it('a pick can override the credit line', () => {
  expect(sourceOf('strev', { n: 3, credit: 'Jo Bloggs (turned)' }, 'c', guide, cands).credit.credit).toBe('Jo Bloggs (turned)');
});
it('throws on a missing candidate or guide credit', () => {
  expect(() => sourceOf('strev', { n: 9 }, 'c', guide, cands)).toThrow('No candidate strev-9');
  expect(() => sourceOf('carp', 'guide', 'c', guide, cands)).toThrow('carp: no guide photo credit');
});
it('a pick can crop the source first (to leave out a hand or pliers)', () => {
  const s = sourceOf('ybream', { guide: true, crop: [282, 0, 640, 480] }, 'c', guide, cands);
  expect(s.input).toBe('public/photos/ybream.webp');
  expect(s.args).toEqual(['--crop', '282,0,640,480']);
  expect(s.credit).toEqual(guide.ybream);
});
