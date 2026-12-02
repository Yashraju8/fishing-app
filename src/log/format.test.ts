import { lengthRow, pbLine } from './format';
import { fish } from './testing';

// A number and its unit (and the warning words around them) must not wrap onto separate lines.
const nb = (s: string) => s.replace(/ /g, ' ');

it('a fish over the maximum is flagged, like an undersize one', () => {
  expect(lengthRow(fish({ lengthCm: 100 }), 'Wallys Wharf')).toBe(`${nb('100 cm')} · Wallys Wharf · 6 Dec · kept · ${nb('over 70 cm')}`);
  expect(lengthRow(fish({ lengthCm: 30 }), 'Wallys Wharf')).toBe(`${nb('30 cm')} · Wallys Wharf · 6 Dec · kept · ${nb('under 36 cm')}`);
  expect(lengthRow(fish({ lengthCm: 50 }), 'Wallys Wharf')).toBe(`${nb('50 cm')} · Wallys Wharf · 6 Dec · kept`);
});
it('the PB line keeps each number with its unit', () => {
  expect(pbLine(fish({ lengthCm: 100 }), 'Wallys Wharf')).toBe(`${nb('PB 100 cm')} · Wallys Wharf · 6 Dec · kept · ${nb('≈ 6.9 kg')}`);
});
