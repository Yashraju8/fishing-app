import { classifyOsm, isAmenity } from './classify';
import { SPOT_LABEL } from '../src/shared/labels';

it('maps a pier to jetty', () => expect(classifyOsm({ man_made: 'pier' })).toBe('jetty'));
it('maps groyne to breakwall', () => expect(classifyOsm({ man_made: 'groyne' })).toBe('breakwall'));
it('maps breakwater to breakwall', () => expect(classifyOsm({ man_made: 'breakwater' })).toBe('breakwall'));
it('maps beach, slipway and fishing', () => {
  expect(classifyOsm({ natural: 'beach' })).toBe('beach');
  expect(classifyOsm({ leisure: 'slipway' })).toBe('boat_ramp');
  expect(classifyOsm({ leisure: 'fishing' })).toBe('fishing_spot');
});
it('keeps a named reservoir of 6 ha', () =>
  expect(classifyOsm({ natural: 'water', water: 'reservoir', name: 'Lake Parramatta' }, 60000)).toBe('lake'));
it('drops an unnamed pond', () => expect(classifyOsm({ natural: 'water', water: 'pond' }, 90000)).toBeNull());
it('drops a small named lake', () =>
  expect(classifyOsm({ natural: 'water', water: 'lake', name: 'Duck Pond' }, 4000)).toBeNull());
it('drops a named lake with no area', () =>
  expect(classifyOsm({ natural: 'water', water: 'lake', name: 'Somewhere' })).toBeNull());
it('ignores unrelated tags', () => expect(classifyOsm({ highway: 'residential' })).toBeNull());
it('finds amenities', () => {
  expect(isAmenity({ amenity: 'parking' })).toBe('parking');
  expect(isAmenity({ amenity: 'toilets' })).toBe('toilets');
  expect(isAmenity({ amenity: 'bench' })).toBeNull();
});
it('labels every spot type', () => {
  expect(SPOT_LABEL).toEqual({
    jetty: 'Jetty / pier', breakwall: 'Breakwall / groyne', beach: 'Beach',
    boat_ramp: 'Boat ramp', lake: 'Lake / dam', fishing_spot: 'Fishing spot',
  });
});
