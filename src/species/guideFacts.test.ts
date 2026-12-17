import { CARDS } from './cards';
import { scientificName } from './catalogue';
import { bestTimeWord, guideStatus, limitTiles } from './guideFacts';
import { limitFor } from './limits';

const card = (key: string) => CARDS.find(c => c.key === key)!;
const at = (iso: string) => new Date(`${iso}T12:00:00+10:00`);

it('scientificName reads the quoted name from the ALA query', () => {
  expect(scientificName('cod')).toBe('Maccullochella peelii');
  expect(scientificName('ljacket')).toBe('Monacanthidae');
  expect(scientificName('flounder')).toBe('Pseudorhombus');
  expect(scientificName('nope')).toBeUndefined();
});

it('bestTimeWord sums up the bite times', () => {
  const t = (time: ('dawn-dusk' | 'night')[]) => bestTimeWord({ ...card('ybream'), bite: { tide: [], time } });
  expect(t([])).toBe('Any time');
  expect(t(['dawn-dusk'])).toBe('Dawn, dusk');
  expect(t(['night'])).toBe('Night');
  expect(t(['dawn-dusk', 'night'])).toBe('Low light');
  expect(bestTimeWord(card('cod'))).toBe('Low light');
});

it('limitTiles: a slot length and a possession limit', () => {
  expect(limitTiles(limitFor('cod')!)).toEqual({ length: '55–75', lengthUnit: ' cm', bag: '2', bagNote: ' · 4 held' });
});
it('limitTiles: no length and no bag', () => {
  expect(limitTiles(limitFor('carp')!)).toEqual({ length: 'None', lengthUnit: '', bag: 'No limit', bagNote: '' });
});
it('limitTiles: a shared bag says in total', () => {
  expect(limitTiles(limitFor('ybream')!).bagNote).toContain('in total');
  expect(limitTiles(limitFor('tailor')!)).toEqual({ length: '30', lengthUnit: ' cm', bag: '10', bagNote: ' · 20 held' });
});

it('guideStatus: a season fish is open or under season rules', () => {
  expect(guideStatus('cod', at('2026-12-17'))).toEqual({ text: 'Open now', tone: 'good' });
  expect(guideStatus('cod', at('2026-10-01'))).toEqual({ text: 'SEASON RULES', tone: 'warn' });
});
it('guideStatus: other fish are in season in their best months, else nothing', () => {
  expect(guideStatus('snapper', at('2026-12-17'))).toEqual({ text: 'IN SEASON', tone: 'good' }); // all year
  const tailorMonths = card('tailor').bestMonths;
  const off = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find(m => !tailorMonths.includes(m));
  if (off) expect(guideStatus('tailor', at(`2026-${String(off).padStart(2, '0')}-15`))).toBeNull();
});
