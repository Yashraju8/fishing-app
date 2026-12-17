import { lengthWarning, NICKNAMES, searchFish } from './fishSearch';
import { SPECIES } from '../species/catalogue';

it('nicknames find the fish', () => {
  expect(searchFish('flatty')).toEqual(expect.arrayContaining(['dflat', 'bsflat', 'tflat']));
  expect(searchFish('Flatties')).toEqual(expect.arrayContaining(['dflat', 'bsflat', 'tflat']));
  expect(searchFish('kingie')[0]).toBe('king');
  expect(searchFish('blackfish')).toEqual(expect.arrayContaining(['luderick', 'drummer']));
  expect(searchFish('jewie')[0]).toBe('mulloway');
  expect(searchFish('yakka')[0]).toBe('yscad');
  expect(searchFish('yellowbelly')[0]).toBe('gperch');
});
it('names and word starts find the fish', () => {
  expect(searchFish('dusky')[0]).toBe('dflat');
  expect(searchFish('bre')).toContain('ybream');
  expect(searchFish('whit')).toEqual(expect.arrayContaining(['swhiting', 'twhiting']));
});
it('a one-letter slip in a longer word still finds it', () => {
  expect(searchFish('braem')).toContain('ybream');
  expect(searchFish('snaper')[0]).toBe('snapper');
});
it('nothing for nonsense or an empty box', () => {
  expect(searchFish('zzz')).toEqual([]);
  expect(searchFish('')).toEqual([]);
  expect(searchFish('   ')).toEqual([]);
});
it('every nickname points at real fish', () => {
  const keys = new Set(SPECIES.map(s => s.key));
  for (const [nick, list] of Object.entries(NICKNAMES)) for (const k of list) expect(keys.has(k), `${nick} → ${k}`).toBe(true);
});
it('lengthWarning flags 0 and anything over 250 cm', () => {
  expect(lengthWarning('')).toBeNull();
  expect(lengthWarning('30')).toBeNull();
  expect(lengthWarning('0')).toBe('Check the length: 0 cm.');
  expect(lengthWarning('251')).toBe('Check the length: over 250 cm is longer than any fish here.');
  expect(lengthWarning('250')).toBeNull();
});
