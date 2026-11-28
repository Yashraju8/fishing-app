import { SPECIES, speciesByKey } from './catalogue';

it('has 15 card species and unique keys', () => {
  expect(SPECIES.filter(s => s.hasCard)).toHaveLength(15);
  expect(new Set(SPECIES.map(s => s.key)).size).toBe(SPECIES.length);
});
it('keys are short and safe to encode', () => expect(SPECIES.every(s => /^[a-z]{2,10}$/.test(s.key))).toBe(true));
it('looks up by key', () => expect(speciesByKey.ybream.name).toBe('Yellowfin bream'));
it('every species has an ALA filter query', () => expect(SPECIES.every(s => /^(taxon_name|family|genus):".+"$/.test(s.alaQuery))).toBe(true));
