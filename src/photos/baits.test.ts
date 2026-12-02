import { BAITS, baitByKey } from './baits';

it('adds six freshwater baits', () => {
  expect(BAITS).toHaveLength(17);
  expect(['earthworm', 'fwshrimp', 'fwyabby', 'grub', 'mudeye', 'corn'].map(k => baitByKey[k as keyof typeof baitByKey]?.name))
    .toEqual(['Earthworms', 'Freshwater shrimp', 'Freshwater yabbies', 'Bardi grubs', 'Mudeyes', 'Sweet corn']);
});
