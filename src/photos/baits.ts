export type BaitKey =
  | 'prawn' | 'nipper' | 'worm' | 'pilchard' | 'whitebait' | 'squidstrip'
  | 'fishstrip' | 'bread' | 'weed' | 'livebait' | 'frames';

export interface Bait { key: BaitKey; name: string }

export const BAITS: Bait[] = [
  { key: 'prawn', name: 'Peeled prawn' },
  { key: 'nipper', name: 'Nippers (yabbies)' },
  { key: 'worm', name: 'Worms' },
  { key: 'pilchard', name: 'Pilchard' },
  { key: 'whitebait', name: 'Whitebait' },
  { key: 'squidstrip', name: 'Squid strips' },
  { key: 'fishstrip', name: 'Fish strips' },
  { key: 'bread', name: 'Bread' },
  { key: 'weed', name: 'Green weed' },
  { key: 'livebait', name: 'Live poddy mullet' },
  { key: 'frames', name: 'Fish frames' },
];

export const baitByKey: Record<BaitKey, Bait> = Object.fromEntries(BAITS.map(b => [b.key, b])) as Record<BaitKey, Bait>;
