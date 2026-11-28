import { eatingAdvice, EATING_AREAS } from './eatingAdvice';

it.each([
  ['Parramatta River at Rydalmere', -33.815, 151.03, 'west'],
  ['Lane Cove River', -33.83, 151.16, 'west'],
  ['Balmain', -33.855, 151.18, 'west'],
  ['Parramatta Ferry Wharf', -33.8139, 151.0105, 'west'],
  ['Circular Quay', -33.859, 151.212, 'east'],
  ['Rose Bay', -33.868, 151.265, 'east'],
  ['Middle Harbour, Spit Bridge', -33.803, 151.245, 'east'],
  ['Bantry Bay jetty', -33.7778, 151.2322, 'east'],
  ['East Manly Cove beach', -33.8015, 151.2863, 'east'],
  ['Watsons Bay wharf', -33.8434, 151.2813, 'east'],
  ['Manly ocean beach', -33.797, 151.288, null],
  ['Manly Beach (OSM point)', -33.7995, 151.2909, null],
  ['Shelly Beach, Manly', -33.8009, 151.2981, null],
  ['Manly Dam', -33.7764, 151.2485, null],
  ['Lake Parramatta', -33.7889, 151.0094, null],
  ['Bondi', -33.891, 151.277, null],
  ['Lilli Pilli', -34.0735, 151.153, null],
  ['Bundeena wharf', -34.0827, 151.1508, null],
  ['Cronulla Beach', -34.0551, 151.1551, null],
  ['Chipping Norton (above Rabaul Rd ramp)', -33.9077, 150.9668, null],
  ['Woronora River', -34.0125, 151.05, null],
  ['Georges River at Picnic Point', -33.975, 150.995, 'georges'],
  ['Oatley', -33.988, 151.062, 'georges'],
  ['Tom Ugly’s Bridge Marina (west of the bridge)', -34.00503, 151.11117, 'georges'],
  ['Kogarah Bay', -33.99, 151.122, 'botany'],
  ['Captain Cook Bridge', -34.0079, 151.1276, 'botany'],
  ['Botany Bay', -33.98, 151.19, 'botany'],
  ['Kurnell wharf', -34.0031, 151.2172, 'botany'],
  ['La Perouse wharf', -33.9874, 151.2298, 'botany'],
  ['Little Bay (ocean)', -33.9795, 151.2515, null],
  ['Bate Bay beach (ocean)', -34.038, 151.20, null],
])('%s → %s', (_n, lat, lon, want) => expect(eatingAdvice(lat, lon)).toBe(want));

it('polygons use 15–30 vertices each', () => {
  for (const a of EATING_AREAS) {
    expect(a.ring.length, a.area).toBeGreaterThanOrEqual(15);
    expect(a.ring.length, a.area).toBeLessThanOrEqual(30);
  }
});
