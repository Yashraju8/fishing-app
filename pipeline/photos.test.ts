import { allowedLicence, creditOf, inatCredit, inatLarge, inatLicence, inatLicenceOk } from './photos';

it.each([
  ['CC BY-SA 4.0', true], ['CC BY 2.0', true], ['CC BY-SA 2.5 au', true], ['CC0', true], ['Public domain', true], ['PD-US', true],
  ['CC BY-NC 4.0', false], ['CC BY-NC-SA 3.0', false], ['CC BY-ND 4.0', false], ['GFDL', false], ['', false],
])('licence %s allowed: %s', (l, ok) => expect(allowedLicence(l)).toBe(ok));

it('credit strips HTML from the artist', () => {
  expect(creditOf({ Artist: { value: '<a href="x">Jane  Doe</a>' }, LicenseShortName: { value: 'CC BY 4.0' } }))
    .toEqual({ credit: 'Jane Doe', licence: 'CC BY 4.0' });
});
it('credit falls back to the credit line, then to unknown', () => {
  expect(creditOf({ Credit: { value: '<span>Own work</span>' }, LicenseShortName: { value: 'CC0' } }).credit).toBe('Own work');
  expect(creditOf({ LicenseShortName: { value: 'CC0' } }).credit).toBe('Unknown author');
});
it('credit drops a wiki "User:" prefix', () => {
  expect(creditOf({ Artist: { value: '<a href="//commons.wikimedia.org/wiki/User:Famartin">User:Famartin</a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' } }).credit).toBe('Famartin');
});

// Phase 3.1: iNaturalist.
it.each([
  ['cc0', true], ['cc-by', true], ['cc-by-sa', true], ['CC-BY', true],
  ['cc-by-nc', false], ['cc-by-nd', false], ['cc-by-nc-sa', false], [null, false], ['', false],
])('iNaturalist licence %s allowed: %s', (code, ok) => expect(inatLicenceOk(code)).toBe(ok));
it('iNaturalist licence code becomes readable text', () => {
  expect(inatLicence('cc0')).toBe('CC0');
  expect(inatLicence('cc-by')).toBe('CC BY');
  expect(inatLicence('cc-by-sa')).toBe('CC BY-SA');
});
it.each([
  ['(c) Jane Citizen, some rights reserved (CC BY)', 'Jane Citizen'],
  ['Sam Lee, no rights reserved (CC0)', 'Sam Lee'],
  ['no rights reserved, uploaded by Sam', 'Sam'],
  ['(c) Kim', 'Kim'],
])('iNaturalist credit from %s', (attribution, credit) => expect(inatCredit(attribution)).toBe(credit));
it('iNaturalist photo URL switches to the large size', () => {
  expect(inatLarge('https://inaturalist-open-data.s3.amazonaws.com/photos/1/square.jpg')).toBe('https://inaturalist-open-data.s3.amazonaws.com/photos/1/large.jpg');
  expect(inatLarge('https://static.inaturalist.org/photos/9/square.jpeg?1590')).toBe('https://static.inaturalist.org/photos/9/large.jpeg?1590');
});
