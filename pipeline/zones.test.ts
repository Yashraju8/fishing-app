import { toZoneProps, worstZone, zoneStatus } from './zones';

it('NSW sanctuary zone is no-take', () => expect(zoneStatus('Sanctuary Zone (IUCN II)', 'II')).toBe('no-take'));
it('NSW aquatic reserve sanctuary is no-take', () =>
  expect(zoneStatus('Aquatic Reserve (Sanctuary) (IUCN II)', 'II')).toBe('no-take'));
it('plain aquatic reserve is restricted', () => expect(zoneStatus('Aquatic Reserve (IUCN IV)', 'IV')).toBe('restricted'));
it('HPZ with restrictions is restricted', () =>
  expect(zoneStatus('Habitat Protection Zone (Restrictions Apply) (IUCN IV)', 'IV')).toBe('restricted'));
it('habitat protection zone allows fishing with rules', () =>
  expect(zoneStatus('Habitat Protection Zone (IUCN IV)', 'IV')).toBe('allowed-with-rules'));
it('general use zone allows fishing with rules', () =>
  expect(zoneStatus('General Use Zone (IUCN VI)', 'VI')).toBe('allowed-with-rules'));
it('special purpose zone is restricted', () => expect(zoneStatus('Special Purpose Zone (IUCN VI)', 'VI')).toBe('restricted'));
it('Commonwealth national park zone is no-take', () =>
  expect(zoneStatus('National Park Zone (IUCN II)', 'II')).toBe('no-take'));
it('IUCN II with no zone type is no-take', () => expect(zoneStatus(undefined, 'II')).toBe('no-take'));
it('unknown zone type is restricted', () => expect(zoneStatus('Zone X (IUCN V)', 'V')).toBe('restricted'));
it('nothing at all is restricted', () => expect(zoneStatus(undefined, undefined)).toBe('restricted'));
it('worstZone prefers no-take', () => expect(worstZone('allowed-with-rules', 'no-take')).toBe('no-take'));
it('worstZone prefers restricted over allowed and none', () => {
  expect(worstZone('none', 'restricted')).toBe('restricted');
  expect(worstZone('allowed-with-rules', 'none')).toBe('allowed-with-rules');
});
it('toZoneProps reads CAPAD-style fields', () => {
  const f = { type: 'Feature' as const, geometry: null, properties: { NAME: 'Shiprock', ZONE_TYPE: 'Aquatic Reserve (Sanctuary) (IUCN II)', IUCN: 'II' } };
  expect(toZoneProps(f, 'nsw-dpi')).toEqual({
    name: 'Shiprock', status: 'no-take', zoneType: 'Aquatic Reserve (Sanctuary) (IUCN II)', source: 'nsw-dpi',
  });
});
it('toZoneProps names an unnamed area', () => {
  const f = { type: 'Feature' as const, geometry: null, properties: { IUCN: 'VI' } };
  expect(toZoneProps(f, 'capad').name).toBe('Unnamed protected area');
});
