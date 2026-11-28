// The Getting started kit: about $200 of gear that every card's bait rig uses.
// Prices are typical Sydney tackle-shop ranges (checked 28 Nov 2026, BCF and
// similar). The card rigs in src/species/cards.ts rely on these exact items.

export interface KitItem { item: string; askFor: string; why: string; priceAud: [number, number] }

export const KIT: KitItem[] = [
  {
    item: 'Rod and reel',
    askFor: 'A 2–4 kg spin combo: a 7 ft (2.1 m) rod with a 2500-size reel, already spooled with line.',
    why: 'Light enough for bream and whiting, strong enough for flathead. A combo is cheaper than buying them apart.',
    priceAud: [75, 100],
  },
  {
    item: 'Main line',
    askFor: '3–4 kg (6–8 lb) monofilament. Usually it comes on the combo reel already.',
    why: 'Mono is forgiving and easy to tie. If your combo comes with braid instead, that works too.',
    priceAud: [0, 10],
  },
  {
    item: 'Leader',
    askFor: 'A 50 m spool of 5 kg (10 lb) fluorocarbon leader.',
    why: 'Fish see it less, and it resists rubbing on rocks, oysters and flathead teeth.',
    priceAud: [15, 21],
  },
  {
    item: 'Circle hooks',
    askFor: 'A small pack of size 1/0 non-offset circle hooks.',
    why: 'For bream, flathead, trevally, snapper and tailor. They hook the lip and set themselves.',
    priceAud: [6, 9],
  },
  {
    item: 'Long-shank hooks',
    askFor: 'A small pack of size 8 long-shank hooks.',
    why: 'For whiting, leatherjackets, luderick, garfish, mullet and tarwhine, which have small mouths.',
    priceAud: [5, 7],
  },
  {
    item: 'Sinkers',
    askFor: 'Ball sinkers in sizes #00 and #2, plus a pack of split shot.',
    why: '#00 for little current, #2 for more. Split shot stands a float up.',
    priceAud: [8, 12],
  },
  {
    item: 'Swivels',
    askFor: 'A small pack of size 10 barrel swivels.',
    why: 'They join the main line to the leader and stop the sinker sliding onto the hook.',
    priceAud: [4, 7],
  },
  {
    item: 'Floats',
    askFor: 'A few small pencil floats with rubber rings.',
    why: 'For luderick, garfish, mullet and squid, which feed off the bottom.',
    priceAud: [5, 9],
  },
  {
    item: 'Tackle box',
    askFor: 'A small clear tackle box with dividers.',
    why: 'Keeps hooks, sinkers and swivels sorted and dry.',
    priceAud: [8, 12],
  },
  {
    item: 'Pliers',
    askFor: 'Long-nose fishing pliers with a line cutter.',
    why: 'For removing hooks and cutting line, away from teeth and spines.',
    priceAud: [10, 15],
  },
  {
    item: 'Fish ruler',
    askFor: 'A fish measuring ruler or measure sticker, at least 70 cm long.',
    why: 'Every fish you keep must be at least the legal length. Measure before you decide.',
    priceAud: [5, 10],
  },
  {
    item: 'Esky or bait bucket',
    askFor: 'A small esky or bait bucket with a lid.',
    why: 'Keeps bait fresh and the fish you keep cold.',
    priceAud: [10, 18],
  },
];

export const kitTotal = (): [number, number] =>
  KIT.reduce<[number, number]>(([lo, hi], k) => [lo + k.priceAud[0], hi + k.priceAud[1]], [0, 0]);
