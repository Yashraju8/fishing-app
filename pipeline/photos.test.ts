import { allowedLicence, creditOf, inatCredit, inatLarge, inatLicence, inatLicenceOk, inatPhotoCandidate, inatTaxonFor, landscape, parseArgs, searchTerms } from './photos';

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
it('arguments pick subjects and an optional worldwide iNaturalist search', () => {
  expect(parseArgs(['snapper', '--anywhere', 'frames'])).toEqual({ subjects: ['snapper', 'frames'], anywhere: true, anyShape: false, grid: false });
  expect(parseArgs([])).toEqual({ subjects: [], anywhere: false, anyShape: false, grid: false });
});
it('only landscape photos fit the guide hero', () => {
  expect(landscape(1024, 768)).toBe(true);
  expect(landscape(768, 1024)).toBe(false);
  expect(landscape(0, 0)).toBe(true); // size unknown: let the eye check decide
});
it('an iNaturalist species photo becomes a candidate with its own page', () => {
  const photo = { id: 42, license_code: 'cc-by', attribution: '(c) Ann Lee, some rights reserved (CC BY)', url: 'https://inaturalist-open-data.s3.amazonaws.com/photos/42/square.jpg', original_dimensions: { width: 2048, height: 1365 } };
  expect(inatPhotoCandidate(photo)).toEqual({ id: 42, url: 'https://inaturalist-open-data.s3.amazonaws.com/photos/42/large.jpg', credit: 'Ann Lee', licence: 'CC BY', sourceUrl: 'https://www.inaturalist.org/photos/42', width: 2048, height: 1365 });
  expect(inatPhotoCandidate({ ...photo, license_code: 'cc-by-nc' })).toBeNull();
});

// Phase 5: iNaturalist names that differ from the catalogue, and baits worth a sightings search.
it('iNaturalist taxon: the catalogue name unless iNaturalist files the subject under another', () => {
  expect(inatTaxonFor('ybream')).toBe('Acanthopagrus australis');
  expect(inatTaxonFor('tflat')).toBe('Platycephalus richardsoni'); // iNaturalist's accepted name, as in the catalogue
  expect(inatTaxonFor('fwshrimp')).toBe('Paratya australiensis');
  expect(inatTaxonFor('bread')).toBeUndefined();
});
it('--any-shape keeps tall photos (to be turned when picked)', () => {
  expect(parseArgs(['tflat', '--any-shape'])).toEqual({ subjects: ['tflat'], anywhere: false, anyShape: true, grid: false });
  expect(parseArgs(['tflat'])).toEqual({ subjects: ['tflat'], anywhere: false, anyShape: false, grid: false });
});

// Phase 6: grid picture candidates, only for fish whose guide photo won't cut out cleanly.
it('--grid asks for grid candidates', () => {
  expect(parseArgs(['strev', '--grid']).grid).toBe(true);
  expect(parseArgs(['strev']).grid).toBe(false);
});
it('grid searches try specimen and plate terms before the guide terms', () => {
  const t = searchTerms('strev', true);
  expect(t[0]).toMatch(/Pseudocaranx/);
  expect(t.indexOf('Pseudocaranx georgianus')).toBeGreaterThan(0);
  expect(searchTerms('strev', false)[0]).toBe('Pseudocaranx georgianus');
  expect(searchTerms('bass', true)).toEqual(searchTerms('bass', false));
});
