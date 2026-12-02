import { catchLine, lengthRow, pbLine } from './format';
import { fish } from './testing';

// A number and its unit (and the warning words around them) must not wrap onto separate lines,
// and a wrapped line never starts with the "·" separator.
const nb = (s: string) => s.replace(/ /g, ' ');
const row = (...parts: string[]) => parts.join(' · ');

it('every length shows its estimated weight, and a fish outside the limits is flagged', () => {
  expect(lengthRow(fish({ lengthCm: 100 }), 'Wallys Wharf')).toBe(row(nb('100 cm'), 'Wallys Wharf', '6 Dec', 'kept', nb('≈ 6.9 kg'), nb('over 70 cm')));
  expect(lengthRow(fish({ lengthCm: 30 }), 'Wallys Wharf')).toBe(row(nb('30 cm'), 'Wallys Wharf', '6 Dec', 'kept', nb('≈ 170 g'), nb('under 36 cm')));
  expect(lengthRow(fish({ lengthCm: 50 }), 'Wallys Wharf')).toBe(row(nb('50 cm'), 'Wallys Wharf', '6 Dec', 'kept', nb('≈ 810 g')));
});
it('a fish with no length, or no published figure, has no weight', () => {
  expect(lengthRow(fish({ lengthCm: null }), 'Wallys Wharf')).toBe(row('not measured', 'Wallys Wharf', '6 Dec', 'kept'));
  expect(lengthRow(fish({ species: 'squid', lengthCm: 20 }), 'Wallys Wharf')).toBe(row(nb('20 cm'), 'Wallys Wharf', '6 Dec', 'kept'));
});
it('a trip’s fish shows its estimated weight', () => {
  expect(catchLine(fish({ lengthCm: 41 }), 'Dusky flathead')).toBe(`Dusky flathead ${nb('41 cm')} (${nb('≈ 440 g')}) kept`);
  expect(catchLine(fish({ species: 'squid', lengthCm: 20, kept: false }), 'Squid')).toBe(`Squid ${nb('20 cm')} released`);
  expect(catchLine(fish({ lengthCm: null }), 'Dusky flathead')).toBe('Dusky flathead kept');
});
it('the PB line keeps each number with its unit', () => {
  expect(pbLine(fish({ lengthCm: 100 }), 'Wallys Wharf')).toBe(row(nb('PB 100 cm'), 'Wallys Wharf', '6 Dec', 'kept', nb('≈ 6.9 kg')));
});
