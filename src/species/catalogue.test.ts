import { CARDS } from './cards';
import { SPECIES, speciesByKey } from './catalogue';

it('has 32 species, each with a guide, and unique keys', () => {
  expect(SPECIES).toHaveLength(32);
  expect(CARDS.map(c => c.key)).toEqual(SPECIES.map(s => s.key));
  expect(new Set(SPECIES.map(s => s.key)).size).toBe(SPECIES.length);
});
it('keys are short and safe to encode', () => expect(SPECIES.every(s => /^[a-z]{2,10}$/.test(s.key))).toBe(true));
it('looks up by key', () => expect(speciesByKey.ybream.name).toBe('Yellowfin bream'));
it('every species has an ALA filter query', () => expect(SPECIES.every(s => /^(taxon_name|family|genus):".+"$/.test(s.alaQuery))).toBe(true));
it('adds the offshore fish, then the freshwater fish, after rock blackfish', () => {
  expect(SPECIES.slice(20).map(s => s.key)).toEqual(['drummer', 'tflat', 'mahi', 'bonito', 'morwong', 'bass', 'cod', 'gperch', 'rtrout', 'btrout', 'carp', 'redfin']);
  expect(speciesByKey.cod.alaQuery).toBe('taxon_name:"Maccullochella peelii"');
  expect(speciesByKey.morwong.name).toBe('Grey morwong');
});
