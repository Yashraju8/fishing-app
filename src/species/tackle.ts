// Phase 6.2: baits, rigs and lures for every fish guide.
// Lures and gear are real BCF products, checked on bcf.com.au on 17 Dec 2026
// (product pages are listed in docs/content/phase-6-2-lures.md).
// The buy button opens a BCF search, because product pages change by colour and stock.
// No product photos and no prices, by design.
import { baitByKey, type BaitKey } from '../photos/baits';

export interface BaitTip { bait: BaitKey | null; name: string; where: string; how: string }
export interface Buy { name: string; bcf: string }
export interface Rig { name: string; when: string; line: string; leader: string; hook: string; sinker: string; buy?: Buy }
export interface Lure { name: string; type: string; size?: string; colour?: string; how: string; bcf: string }
export type GearTitle = 'Lures' | 'Squid jigs' | 'Crab gear' | 'Bait jigs' | 'Floats';
export interface Tackle { baits: BaitTip[]; rigs: Rig[]; lures: Lure[]; lureTitle?: GearTitle; lureNote?: string }

export const TACKLE_CHECKED = '2026-12-17';

export const bcfSearchUrl = (words: string) => `https://www.bcf.com.au/search?q=${encodeURIComponent(words)}`;

const BAIT: Record<BaitKey, { where: string; how: string }> = {
  prawn: { where: 'Green (raw) prawns from a seafood shop, or frozen bait prawns from BCF.', how: 'Peel it and thread it up the hook so the point just pokes out.' },
  nipper: { where: 'Pump them from sand flats at low tide with a bait pump.', how: 'Hook it once through the tail end so it stays alive and kicks.' },
  worm: { where: 'Tackle shops sell live beach and tube worms. Frozen worms also work.', how: 'Thread a short piece up the hook and leave a little tail to wriggle.' },
  pilchard: { where: 'Frozen packs from BCF and most bait shops near the water.', how: 'Cut it in half and hook it twice through the firm back.' },
  whitebait: { where: 'Frozen packs from BCF and most bait shops.', how: 'Hook it once through both eyes, or once under the backbone.' },
  squidstrip: { where: 'Frozen squid from BCF, or fresh squid you catch yourself.', how: 'Cut a finger-length strip and hook it once through one end.' },
  fishstrip: { where: 'Cut it from fresh mullet or tailor. Frozen mullet fillets also work.', how: 'Cut a thin strip with the skin on and hook it once through the skin end.' },
  bread: { where: 'Plain white bread from home.', how: 'Take off the crust and squeeze a pinch into a firm ball around the hook.' },
  weed: { where: 'Green weed growing on rocks near where you fish. Don’t collect it inside an aquatic reserve.', how: 'Twist a small tuft around the hook until the point is covered.' },
  livebait: { where: 'Catch small mullet with a bait trap. NSW allows one bait trap per person.', how: 'Hook it lightly through both lips so it swims naturally.' },
  frames: { where: 'Fish frames from a fish shop or fish market.', how: 'Tie it firmly into the middle of the net with string or a cable tie.' },
  earthworm: { where: 'Dig them from a garden, or buy them at a bait shop.', how: 'Thread one on, or bunch two or three on the hook.' },
  fwshrimp: { where: 'Catch them along weedy edges with a small shrimp trap. Check the NSW inland trap rules first.', how: 'Hook it lightly through the tail so it stays alive.' },
  fwyabby: { where: 'Catch them with a hoop or lift net, up to 5 per person in inland waters.', how: 'Hook it once through the tail, from underneath.' },
  grub: { where: 'Some bait shops sell bardi grubs frozen.', how: 'Hook it through the tail end. The tough skin holds well.' },
  mudeye: { where: 'Bait shops near trout lakes sell live mudeyes.', how: 'Hook it lightly through the wing buds behind the head, under a float.' },
  corn: { where: 'Tinned sweet corn from the supermarket.', how: 'Thread two or three kernels onto the hook.' },
};

const tip = (bait: BaitKey, o: Partial<BaitTip> = {}): BaitTip => ({ bait, name: baitByKey[bait].name, ...BAIT[bait], ...o });

const KIT_LINE = '3–4 kg (kit).';
const KIT_LEADER = '1 m of 5 kg (kit).';
const BOAT_LINE = '30–50 lb braid on the boat outfit (extra gear).';
const STRONG_LINE = '15–30 lb braid on the stronger outfit (extra gear).';

const LIVE_YAKKA: BaitTip = { bait: null, name: 'Live yakka or slimy mackerel', where: 'Catch them on a sabiki bait jig around wharves at dawn.', how: 'Hook it once through the back near the dorsal fin, or through the nose.' };
const TROUT_DOUGH: BaitTip = { bait: null, name: 'Trout dough', where: 'Jars of trout bait dough from BCF. Trout or salmon roe is banned as bait in NSW.', how: 'Mould a pea-sized ball around a small hook. It floats just off the bottom.' };

const PATERNOSTER = (when: string, buy: Buy, line = BOAT_LINE): Rig => ({
  name: 'Ready-made paternoster', when, line, leader: 'Comes tied on the rig.',
  hook: 'Two hooks, tied on the rig.', sinker: 'A bomb sinker on the bottom loop, heavy enough to hold the bottom.', buy,
});

// Products, one entry each. Fish can override how to fish them.
const L = {
  gulpShrimp: { name: 'Berkley Gulp Shrimp 2in', type: 'Scented soft plastic prawn', size: '2 in (5 cm), on a 1/16–1/8 oz jighead', colour: 'Natural or Banana Prawn', how: 'Hop it slowly along the bottom near weed and oyster racks. Pause often.', bcf: 'Berkley Gulp Shrimp 2in' },
  zx40: { name: 'Ecogear ZX40 blade', type: 'Metal blade (vibe)', size: '40 mm', colour: 'Any natural colour', how: 'Let it sink to the bottom, lift the rod tip sharply, then let it fall again.', bcf: 'Ecogear ZX40' },
  crankaCrab: { name: 'Cranka Crab 50mm', type: 'Hard-body crab', size: '50 mm', colour: 'Brown', how: 'Cast near oyster racks and pylons. Let it sit, then give it small twitches.', bcf: 'Cranka Crab 50mm' },
  hardzCrank: { name: 'Atomic Hardz Crank Deep 38mm', type: 'Small diving hard body', size: '38 mm', colour: 'Any', how: 'Wind it slowly past pylons, moored boats and rock walls.', bcf: 'Atomic Hardz Crank 38mm' },
  jerkShad5: { name: 'Berkley Gulp Jerk Shad 5in', type: 'Jerk shad soft plastic', size: '5 in (13 cm), on a 1/4 oz jighead', colour: 'Pearl White', how: 'Work it down the edges of drop-offs with lifts and long pauses.', bcf: 'Berkley Gulp Jerk Shad 5in' },
  jerkShad7: { name: 'Berkley Gulp Jerk Shad 7in', type: 'Jerk shad soft plastic', size: '7 in (18 cm), on a 1/2 oz jighead', colour: 'Pearl White, or glow at night', how: 'Hop it slowly along the bottom. White or glow colours show best in low light.', bcf: 'Berkley Gulp Jerk Shad 7in' },
  sandworm: { name: 'Berkley Gulp Sandworm 2in', type: 'Scented soft worm', size: '2 in (5 cm), on a light jighead', colour: 'Natural', how: 'Drag it slowly along the sand with small hops.', bcf: 'Berkley Gulp Sandworm 2in' },
  sugapen: { name: 'Bassday Suga Pen 70mm', type: 'Surface stickbait', size: '70 mm', colour: 'Clear or bright', how: 'In summer, cast over shallow sand and wind fast so it skips. Whiting chase it.', bcf: 'Bassday Suga Pen 70mm' },
  slick65: { name: 'Squidgies Slick Rig 65mm', type: 'Soft plastic, sold rigged on a jighead', size: '65 mm', colour: 'Whitebait', how: 'Cast, let it reach the bottom, then hop it back slowly.', bcf: 'Squidgies Slick Rig 65mm' },
  slick80: { name: 'Squidgies Slick Rig 80mm', type: 'Soft plastic, sold rigged on a jighead', size: '80 mm', colour: 'Natural or bright', how: 'Cast, let it hit the bottom, then hop it back. Fish often hit as it sinks.', bcf: 'Squidgies Slick Rig 80mm' },
  slick100: { name: 'Squidgies Slick Rig 100mm', type: 'Soft plastic, sold rigged on a jighead', size: '100 mm', colour: 'Natural', how: 'Let it sink to the bottom, then lift and drop it slowly.', bcf: 'Squidgies Slick Rig 100mm' },
  slick130: { name: 'Squidgies Slick Rig 130mm', type: 'Soft plastic, sold rigged on a jighead', size: '130 mm', colour: 'Natural or white', how: 'Hop it slowly along the bottom in deep holes, especially at night.', bcf: 'Squidgies Slick Rig 130mm' },
  minnowz: { name: 'ZMan MinnowZ 3in', type: 'Tough paddle-tail soft plastic', size: '3 in (7.5 cm), on a 1/8–1/4 oz jighead', colour: 'Bad Shad or similar', how: 'Hop it along the bottom and let it rest between hops.', bcf: 'ZMan MinnowZ 3in' },
  vibe70: { name: 'Samaki Vibelicious 70mm', type: 'Soft vibe', size: '70 mm, 10 g', colour: 'Clear UV Mullet or natural', how: 'Hop it off the bottom with short lifts. It shakes as it rises.', bcf: 'Samaki Vibelicious 70mm' },
  vibe100: { name: 'Samaki Vibelicious 100mm', type: 'Soft vibe', size: '100 mm, 20 g', colour: 'Mullet or natural', how: 'Hop it off the bottom with short lifts. It shakes as it rises.', bcf: 'Samaki Vibelicious 100mm' },
  vibe125: { name: 'Samaki Vibelicious 125mm', type: 'Soft vibe', size: '125 mm, 30 g', colour: 'Slimy Mackerel or natural', how: 'Lift it off the bottom and let it flutter back down.', bcf: 'Samaki Vibelicious 125mm' },
  twisty20: { name: 'Halco Twisty 20g', type: 'Metal slug', size: '20 g', colour: 'Chrome', how: 'Cast far and wind fast near the surface.', bcf: 'Halco Twisty 20g' },
  twisty30: { name: 'Halco Twisty 30g', type: 'Metal slug', size: '30 g', colour: 'Chrome', how: 'Cast long and wind as fast as you can.', bcf: 'Halco Twisty 30g' },
  twisty40: { name: 'Halco Twisty 40g', type: 'Metal slug', size: '40 g', colour: 'Chrome', how: 'Cast past the school and wind fast.', bcf: 'Halco Twisty 40g' },
  roosta80: { name: 'Halco Roosta Popper 80mm', type: 'Surface popper', size: '80 mm', colour: 'Any', how: 'At dawn, cast out and pop it back with sharp rod twitches.', bcf: 'Halco Roosta Popper 80mm' },
  roosta105: { name: 'Halco Roosta Popper 105mm', type: 'Surface popper', size: '105 mm', colour: 'Pilchard or bright', how: 'Cast near fish feeding on top and pop it back fast.', bcf: 'Halco Roosta Popper 105mm' },
  roosta135: { name: 'Halco Roosta Popper 135mm', type: 'Surface popper', size: '135 mm', colour: 'White Red Head', how: 'Cast near structure and pop it hard and fast.', bcf: 'Halco Roosta Popper 135mm' },
  ribcage: { name: 'Samaki Ribcage Long Jig 120g', type: 'Metal jig', size: '120 g', colour: 'Any', how: 'From a boat over deep reef, drop it to the bottom, then wind up fast with short rod pumps.', bcf: 'Samaki Ribcage Long Jig 120g' },
  laserPro: { name: 'Halco Laser Pro 120mm', type: 'Diving hard body for trolling', size: '120 mm', colour: 'Pilchard', how: 'From a boat, troll it near feeding schools at a steady speed.', bcf: 'Halco Laser Pro 120mm' },
  dorado: { name: 'Williamson Dorado Catcher 6in', type: 'Skirted trolling lure', size: '6 in', colour: 'Any bright colour', how: 'Troll it behind the boat near FADs and floating weed.', bcf: 'Williamson Dorado Catcher' },
  egi25: { name: 'Yamashita Egi Oh F 2.5', type: 'Squid jig', size: 'Size 2.5', colour: 'Natural colours in clear water', how: 'Cast over weed, let it sink, then give two sharp lifts and let it fall again.', bcf: 'Yamashita EGI OH F Squid Jig 2.5' },
  egi30: { name: 'Yamashita Egi Oh F 3.0', type: 'Squid jig', size: 'Size 3.0', colour: 'Bright or red head in murky water', how: 'Use the bigger size in deeper water or wind. Fish it the same way.', bcf: 'Yamashita EGI OH F Squid Jig 3.0' },
  sabikiShimano: { name: 'Shimano Sabiki Baitrig', type: 'Sabiki bait jig', size: 'Size 8 or 10', colour: 'Any', how: 'Jig it slowly up and down under the wharf.', bcf: 'Shimano Sabiki Baitrig' },
  sabikiHayabusa: { name: 'Hayabusa Sabiki Rig', type: 'Sabiki bait jig', size: 'Size 8', colour: 'Any', how: 'Jig it slowly up and down. Add tiny bits of bait if they are shy.', bcf: 'Hayabusa Sabiki' },
  dropNet: { name: 'Pryml Crab Wire Base Drop Net', type: 'Drop net (hoop net)', how: 'Lower it to the bottom, wait 10–15 minutes, then lift it fast and smoothly.', bcf: 'Pryml crab drop net' },
  wilsonNet: { name: 'Wilson Crab Pot Drop Net', type: 'Drop net (hoop net)', how: 'Fish it like any drop net. Lift it straight up so crabs fall into the base.', bcf: 'Wilson crab pot drop net' },
  crabFloat: { name: 'Wilson Crab Pot Poly Float 150mm', type: 'Float for your net', size: '150 mm', how: 'Write HN, your initial, surname, birth year and postcode on it, in letters at least 15 mm tall.', bcf: 'Wilson crab pot poly float' },
  blackfishFloat: { name: 'Neptune Blackfish Float', type: 'Slim float for weed baits', size: 'Small or medium', colour: 'Bright tip', how: 'Add split shot until just the tip shows. Strike when it dips under.', bcf: 'Neptune blackfish float' },
  spinnerbait: { name: 'Bassman Double Colorado Spinner Bait 3/8oz', type: 'Spinnerbait', size: '3/8 oz', colour: 'Black and red', how: 'Cast tight to snags and wind slowly so the blades thump.', bcf: 'Bassman Double Colorado' },
  codman: { name: 'Bassman Codman Spinner Bait', type: 'Spinnerbait', size: '1/2 or 5/8 oz', colour: 'Black and red, or black and purple', how: 'Roll it slowly past snags. Cod hit as it passes.', bcf: 'Bassman Codman spinner bait' },
  poltergeist: { name: 'RMG Poltergeist 50mm', type: 'Deep-diving hard body', size: '50 mm', colour: 'Any', how: 'Wind it down so it bumps over snags, then pause to let it float up.', bcf: 'RMG Poltergeist 50mm' },
  stump55: { name: 'JJ’s StumpJumper 55mm', type: 'Diving hard body', size: '55 mm', colour: 'Any', how: 'Troll or cast it so it bumps along the bottom.', bcf: 'StumpJumper 55mm' },
  stump105: { name: 'JJ’s StumpJumper 105mm', type: 'Deep-diving hard body', size: '105 mm', colour: 'Any', how: 'Cast or troll it so it bumps over logs and rocks.', bcf: 'StumpJumper Hard Body Lure 105mm' },
  tassie: { name: 'Wigston Tassie Devil 13.5g', type: 'Winged casting and trolling lure', size: '13.5 g', colour: 'Rainbow Trout or bright', how: 'Cast and wind slowly, or troll it from a boat.', bcf: 'Tassie Devil 13.5g' },
  celta2: { name: 'Celta spinner size 2', type: 'Inline spinner', size: 'Size 2', colour: 'Silver Red Black', how: 'Cast upstream in rivers. Wind just fast enough for the blade to spin.', bcf: 'Celta spinner size 2' },
  celta1: { name: 'Celta spinner size 1', type: 'Inline spinner', size: 'Size 1', colour: 'Gold Green Black', how: 'Wind it slowly past weed beds and drowned timber.', bcf: 'Celta spinner size 1' },
  countdown: { name: 'Rapala CountDown 5cm', type: 'Sinking minnow', size: '5 cm', colour: 'Rainbow Trout', how: 'Count as it sinks to reach the right depth, then wind slowly.', bcf: 'Rapala Countdown 5cm' },
} satisfies Record<string, Lure>;

export const TACKLE: Record<string, Tackle> = {
  ybream: {
    baits: [tip('prawn'), tip('nipper'), tip('worm'), tip('fishstrip')],
    rigs: [{ name: 'Running sinker rig', when: 'Deeper channels and wharves, or when the current sweeps a light bait away.', line: KIT_LINE, leader: KIT_LEADER, hook: '1/0 circle (kit).', sinker: '#2 ball sinker running down to the swivel (kit).' }],
    lures: [L.gulpShrimp, L.zx40, L.crankaCrab],
  },
  dflat: {
    baits: [tip('whitebait'), tip('prawn'), tip('livebait')],
    rigs: [{ name: 'Drift rig', when: 'Drifting along a channel edge, or walking a sand bank.', line: KIT_LINE, leader: '60 cm of 8–10 kg (extra gear). Flathead have rough jaws that wear thin leaders.', hook: '2/0–4/0 circle (extra gear).', sinker: '#2 ball running down to the swivel (kit). Go heavier in strong current.' }],
    lures: [L.slick80, L.minnowz, L.jerkShad5],
  },
  swhiting: {
    baits: [tip('nipper'), tip('worm'), tip('prawn')],
    rigs: [{ name: 'Ready-made whiting rig', when: 'Surf beaches, where a pyramid sinker holds the bait still in the waves.', line: KIT_LINE, leader: 'Comes tied on the rig.', hook: 'Small hooks, tied on the rig.', sinker: 'A pyramid sinker that grips the sand.', buy: { name: 'Neptune Pyramid Sinker Deluxe Whiting Rig', bcf: 'Neptune Pyramid Sinker Deluxe Whiting Rig' } }],
    lures: [L.sugapen, L.sandworm],
  },
  tailor: {
    baits: [tip('pilchard', { how: 'Rig a whole pilchard on ganged hooks, or half a pilchard on the 1/0 circle.' }), tip('whitebait')],
    rigs: [{ name: 'Ganged hook rig', when: 'Whole pilchards cast from beaches and rock walls at dawn and dusk.', line: '3–4 kg (kit), or 6–8 kg on a surf rod.', leader: '60 cm of 10 kg. Tailor teeth cut thin leaders.', hook: 'Three or four linked 3/0–4/0 hooks, sold as ganged hooks.', sinker: 'None, or a small ball sinker on the nose of the bait.' }],
    lures: [{ ...L.twisty20, how: 'Cast far and wind fast near the surface. Tailor like speed.' }, L.roosta80],
  },
  luderick: {
    baits: [tip('weed'), { bait: null, name: 'Cabbage weed', where: 'Cabbage weed grows on ocean rocks at low tide. Don’t collect it inside an aquatic reserve.', how: 'Cut a small piece and tie it on with a few wraps of fine cotton.' }],
    rigs: [{ name: 'Blackfish float rig', when: 'Rock walls and weed beds with a gentle current.', line: KIT_LINE, leader: '1 m of 5 kg (kit), or 3–4 kg for shy fish.', hook: 'Size 6–8 long-shank or sneck hook (kit has size 8).', sinker: 'Split shot spread down the leader until only the float tip shows.' }],
    lureTitle: 'Floats',
    lures: [L.blackfishFloat],
    lureNote: 'Luderick eat weed, so lures rarely work. A good float matters more.',
  },
  strev: {
    baits: [tip('prawn'), tip('nipper'), tip('worm')],
    rigs: [{ name: 'Running sinker rig', when: 'Deeper holes and channels where trevally feed near the bottom.', line: KIT_LINE, leader: KIT_LEADER, hook: '1/0 circle (kit).', sinker: '#2 ball running down to the swivel (kit).' }],
    lures: [{ ...L.gulpShrimp, how: 'Hop it off the bottom with quick lifts. Trevally follow it up.' }, { ...L.zx40, how: 'Cast, let it sink, then rip it up off the bottom.' }, L.hardzCrank],
  },
  snapper: {
    baits: [tip('pilchard'), tip('squidstrip'), tip('fishstrip')],
    rigs: [
      PATERNOSTER('Deeper reefs and drifting from a boat. The baits sit just above the bottom.', { name: 'Neptune Snapper Paternoster Rig', bcf: 'Neptune snapper paternoster rig' }, '6–10 kg (extra gear). The kit line is light for reef snapper.'),
      { name: 'Float-line rig', when: 'Shallow reef and washes, with berley in the water.', line: KIT_LINE, leader: KIT_LEADER, hook: '1/0 circle (kit), or bigger for big baits.', sinker: 'The lightest ball sinker that slowly reaches the bottom.' },
    ],
    lures: [L.slick100, { ...L.jerkShad5, how: 'Let it sink slowly through the berley, then hop it near the bottom.' }, L.vibe100],
  },
  mulloway: {
    baits: [
      tip('squidstrip', { name: 'Fresh squid', how: 'Use a whole small squid or a big strip. Mulloway like big baits.' }),
      tip('livebait'),
      LIVE_YAKKA,
      tip('fishstrip', { name: 'Tailor or mullet slab', where: 'Fillet a fresh legal-size tailor or mullet.', how: 'Hook a big slab once through the skin end. On beaches, fish it at night.' }),
    ],
    rigs: [
      { name: 'Live bait rig', when: 'Bridge pylons, deep holes and rock walls, at night or on the tide change.', line: '10–15 kg (extra gear). The kit line is too light.', leader: '1 m of 20–30 kg.', hook: '6/0–8/0 circle for big live baits.', sinker: 'A ball sinker running down to the swivel, just heavy enough to reach the bottom.' },
      { name: 'Beach rig', when: 'Gutters on surf beaches after dark.', line: '10–15 kg on a surf rod (extra gear).', leader: '1 m of 20–30 kg.', hook: 'Two 6/0 hooks snelled together for a slab.', sinker: 'A running star or ball sinker, just heavy enough to hold.' },
    ],
    lures: [L.slick130, L.jerkShad7, L.vibe125],
  },
  tarwhine: {
    baits: [tip('prawn', { how: 'Use a small piece. Tarwhine have small mouths.' }), tip('worm'), tip('bread')],
    rigs: [{ name: 'Light float rig', when: 'Rock walls and wharves where tarwhine feed mid-water in berley.', line: KIT_LINE, leader: KIT_LEADER, hook: 'Size 8 long-shank (kit).', sinker: 'Split shot under a pencil float (kit).' }],
    lures: [{ ...L.gulpShrimp, how: 'Hop it slowly near the bottom around rock walls.' }, { ...L.sandworm, how: 'Drag it slowly over sand and along weed edges.' }],
  },
  ljacket: {
    baits: [tip('prawn', { how: 'Use a tiny piece on a long-shank hook. Leatherjackets nibble.' }), tip('squidstrip')],
    rigs: [{ name: 'Two-hook paternoster', when: 'Wharves and reefs where leatherjackets pick baits off.', line: KIT_LINE, leader: '50 cm of 5 kg (kit), with two dropper loops.', hook: 'Size 8 long-shank on each loop (kit).', sinker: '#2 ball sinker on the bottom of the leader (kit).' }],
    lureTitle: 'Bait jigs',
    lures: [{ ...L.sabikiShimano, size: 'Size 10', how: 'Put a tiny piece of prawn on each hook and jig it slowly near pylons.' }],
    lureNote: 'Leatherjackets rarely chase lures. A sabiki with tiny bits of bait works best.',
  },
  gar: {
    baits: [tip('bread', { how: 'Make a dough ball about the size of a pea.' }), tip('prawn', { how: 'Use a tiny piece on a small hook.' })],
    rigs: [{ name: 'Float rig with berley', when: 'Calm water with a trail of bread berley drifting away.', line: KIT_LINE, leader: '1 m of 5 kg (kit), or lighter for shy fish.', hook: 'Size 10–12 (extra gear).', sinker: 'One split shot under a small pencil float (kit).' }],
    lureTitle: 'Bait jigs',
    lures: [{ ...L.sabikiShimano, size: 'Size 10', how: 'Hang it under a float in the berley trail, with a tiny bit of bread on each hook.' }],
    lureNote: 'Garfish rarely take lures. A small sabiki under a float works with berley.',
  },
  mullet: {
    baits: [tip('bread'), { bait: null, name: 'Bread berley', where: 'Stale bread from home, mashed with water.', how: 'Throw small handfuls nearby to bring mullet up, then fish your bait in it.' }],
    rigs: [{ name: 'Float rig', when: 'Calm wharves and rock walls where mullet cruise near the surface.', line: KIT_LINE, leader: KIT_LEADER, hook: 'Size 8 long-shank (kit), or size 10 (extra gear).', sinker: 'One split shot, just enough to stand the float up.' }],
    lures: [],
    lureNote: 'Sea mullet feed on weed and tiny food, so they almost never take lures. Use bread.',
  },
  yscad: {
    baits: [tip('prawn', { how: 'Use tiny pieces. Yakkas have small mouths.' }), tip('squidstrip'), tip('pilchard', { how: 'Use a tiny cube, hooked once.' })],
    rigs: [{ name: 'Sabiki rig', when: 'When a school is under the wharf. Catch several at once for live bait.', line: KIT_LINE, leader: 'The sabiki is the leader.', hook: 'Several small hooks on the sabiki, size 8–10.', sinker: '#2 ball sinker tied to the bottom loop (kit).' }],
    lureTitle: 'Bait jigs',
    lures: [L.sabikiHayabusa, { ...L.sabikiShimano, size: 'Size 8' }],
    lureNote: 'Sabiki bait jigs carry several tiny flies, so you can catch a few at once.',
  },
  squid: {
    baits: [tip('whitebait', { how: 'Pin it on a squid skewer under a float.' }), tip('pilchard', { how: 'Pin a small whole pilchard on a squid skewer under a float.' })],
    rigs: [{ name: 'Squid jig on a leader', when: 'Casting over weed beds in clear water.', line: KIT_LINE, leader: '1–2 m of 5 kg (kit), tied straight to the jig.', hook: 'The jig has its own rings of prongs.', sinker: 'None. The jig sinks by itself.' }],
    lureTitle: 'Squid jigs',
    lures: [L.egi25, L.egi30],
    lureNote: 'Squid jig prongs have no barbs, so keep the line tight while you wind.',
  },
  bscrab: {
    baits: [tip('frames'), tip('pilchard', { how: 'Tie two or three into the middle of the net.' }), { bait: null, name: 'Chicken necks', where: 'A supermarket or butcher.', how: 'Tie them firmly into the middle of the net.' }],
    rigs: [{ name: 'Drop net from a wharf', when: 'Jetties and wharves over sand or weed beds.', line: 'A rope long enough to reach the bottom, with a labelled float.', leader: 'None.', hook: 'None. The net traps the crab.', sinker: 'None. The net is already weighted.' }],
    lureTitle: 'Crab gear',
    lures: [L.dropNet, L.wilsonNet, L.crabFloat],
    lureNote: 'NSW allows up to 4 hoop or lift nets per person. Each needs a float labelled HN, your initial, surname, birth year and postcode. Return any female carrying eggs.',
  },
  salmon: {
    baits: [tip('pilchard'), tip('whitebait'), tip('worm')],
    rigs: [{ name: 'Surf paternoster', when: 'Beach gutters and rock washes where salmon school.', line: '6–8 kg on a surf rod (extra gear).', leader: '9–14 kg. NSW DPI suggests 20–30 lb.', hook: '1/0–3/0 on a dropper loop.', sinker: 'A star or pyramid sinker at the bottom.' }],
    lures: [{ ...L.twisty20, how: 'Cast past the school and wind fast.' }, { ...L.slick80, how: 'Wind it steadily through the wash. Salmon hit it on the move.' }],
  },
  king: {
    baits: [tip('squidstrip', { name: 'Squid strip or live squid', how: 'A live squid hooked near the tip of the hood is the top bait.' }), tip('pilchard'), LIVE_YAKKA],
    rigs: [{ name: 'Live bait rig', when: 'Around channel markers, deep wharves and headlands.', line: STRONG_LINE, leader: '1–2 m of 20–40 lb fluorocarbon.', hook: '5/0–6/0 circle.', sinker: 'None. Let the bait swim.' }],
    lures: [L.roosta135, { ...L.slick130, how: 'Hop it near the bottom around channel markers and wharves.' }, L.ribcage],
  },
  twhiting: {
    baits: [tip('worm', { how: 'Use a small piece. Their mouths are small.' }), tip('prawn', { how: 'Use a small piece, threaded on.' })],
    rigs: [{ name: 'Two-hook paternoster', when: 'Drifting sandy bays and channels from a boat.', line: KIT_LINE, leader: '5 kg (kit), with two dropper loops.', hook: 'Size 8 long-shank on each loop (kit).', sinker: '#2 ball sinker on the bottom of the leader (kit).' }],
    lures: [{ ...L.sandworm, how: 'Drag it slowly along the sand while you drift.' }],
    lureNote: 'Trumpeter whiting mostly fall to bait. A scented worm is the best lure to try.',
  },
  bsflat: {
    baits: [tip('fishstrip'), tip('prawn'), tip('worm'), tip('livebait')],
    rigs: [{ name: 'Drift rig', when: 'Drifting sand flats and channels from a boat.', line: KIT_LINE, leader: '60 cm of 6–10 kg (extra gear). Flathead jaws wear thin leaders.', hook: '1/0–2/0 circle.', sinker: '#2 ball running down to the swivel (kit).' }],
    lures: [L.slick65, L.minnowz, L.vibe70],
  },
  flounder: {
    baits: [tip('worm'), tip('prawn'), tip('pilchard', { how: 'Use a small piece, hooked once.' }), tip('fishstrip')],
    rigs: [{ name: 'Drag rig', when: 'Sand flats and channel edges.', line: KIT_LINE, leader: '60 cm of 5 kg (kit).', hook: '1/0 circle (kit).', sinker: '#00 ball running down to the swivel. Drag the bait a little now and then.' }],
    lures: [{ ...L.gulpShrimp, how: 'Hop it very slowly along the sand. Flounder ambush from below.' }],
    lureNote: 'Flounder mostly fall to bait, but small scented plastics hopped slowly do work.',
  },
  drummer: {
    baits: [
      tip('bread'), tip('prawn'),
      tip('weed', { name: 'Cabbage or green weed', where: 'Weed on the rocks where you fish. Don’t collect it inside an aquatic reserve.', how: 'Tie a small bunch on with a few wraps of fine cotton.' }),
      { bait: null, name: 'Cunjevoi', where: 'Cut from rocks only where allowed. Collecting it is banned in Intertidal Protected Areas.', how: 'Cut a chunk and hook it through the tough skin.' },
    ],
    rigs: [{ name: 'Unweighted bait', when: 'Calm days, in white water close to the rocks.', line: '6–10 kg (extra gear). Drummer pull hard into the rocks.', leader: '1 m of 10 kg.', hook: '1/0–2/0 short-shank.', sinker: 'None, or a small ball sinker right on the hook.' }],
    lures: [],
    lureNote: 'Drummer almost never take lures. Bread or weed in the wash is the way.',
  },
  tflat: {
    baits: [tip('squidstrip'), tip('fishstrip'), tip('pilchard')],
    rigs: [PATERNOSTER('Drifting sand and mud bottoms offshore from a boat.', { name: 'Surecatch Paternoster Rig', bcf: 'Surecatch paternoster rig' })],
    lures: [{ ...L.minnowz, size: '3 in (7.5 cm), on a 1/2 oz jighead or heavier', how: 'Bounce it along the bottom as you drift.' }, { ...L.vibe100, how: 'Hop it along the bottom as you drift.' }],
  },
  mahi: {
    baits: [tip('pilchard', { how: 'Cut it into cubes. Drift one on the hook among a few thrown in.' }), LIVE_YAKKA],
    rigs: [{ name: 'Floating live bait', when: 'Around FADs and floating weed offshore, from a seaworthy boat.', line: STRONG_LINE, leader: '1 m of 20–40 lb fluorocarbon.', hook: '5/0 circle.', sinker: 'None.' }],
    lures: [L.dorado, { ...L.roosta105, how: 'Cast to fish around the FAD and pop it back fast.' }, L.twisty40],
  },
  bonito: {
    baits: [tip('pilchard', { how: 'Hook a whole pilchard once through the eyes, or on ganged hooks.' }), { bait: null, name: 'Chopped pilchard berley', where: 'A block of frozen pilchards from BCF.', how: 'Throw a few chopped pieces at a time to keep a trail going.' }],
    rigs: [{ name: 'Unweighted pilchard', when: 'Drifting in a berley trail from the rocks or a boat.', line: STRONG_LINE, leader: '1 m of 20–40 lb fluorocarbon.', hook: '4/0, or ganged 3/0 hooks for a whole pilchard.', sinker: 'None.' }],
    lures: [L.twisty30, L.laserPro],
  },
  morwong: {
    baits: [tip('prawn'), tip('squidstrip'), tip('pilchard', { how: 'Use a cube about the size of a thumbnail.' })],
    rigs: [PATERNOSTER('Reefs from a boat, with the baits just above the bottom.', { name: 'Neptune Snapper Paternoster Rig', bcf: 'Neptune snapper paternoster rig' })],
    lures: [],
    lureNote: 'Morwong are caught on bait. Lures are rarely used for them.',
  },
  bass: {
    baits: [tip('fwshrimp'), tip('earthworm'), tip('fwyabby')],
    rigs: [{ name: 'Float rig under trees', when: 'Shady banks and snags in summer.', line: KIT_LINE, leader: '50 cm of 5 kg (kit).', hook: '1/0 circle (kit).', sinker: 'Split shot under a pencil float (kit).' }],
    lures: [L.spinnerbait, L.poltergeist, { ...L.minnowz, how: 'Hop it slowly along rocky bottoms.' }],
  },
  cod: {
    baits: [tip('fwyabby'), tip('grub')],
    rigs: [{ name: 'Short dropper rig', when: 'Thick snags, where a running sinker would get stuck.', line: '15 kg braid on the 6–8 kg outfit (extra gear).', leader: '30 cm dropper of 15–30 kg, off a three-way swivel.', hook: '3/0–6/0 circle.', sinker: 'A sinker on weaker line, so only it breaks off if it snags.' }],
    lures: [L.codman, L.stump105],
  },
  gperch: {
    baits: [tip('fwshrimp'), tip('fwyabby'), tip('earthworm')],
    rigs: [{ name: 'Bait beside timber', when: 'Drowned trees and rocky banks in lakes and rivers.', line: KIT_LINE, leader: '50 cm of 5 kg (kit).', hook: '1/0 circle (kit).', sinker: 'Split shot only, so the bait sinks slowly beside the timber.' }],
    lures: [{ ...L.spinnerbait, how: 'Slow-roll it beside drowned trees.' }, L.stump55, { ...L.slick80, how: 'Hop it slowly down rocky banks.' }],
  },
  rtrout: {
    baits: [tip('earthworm'), tip('mudeye'), TROUT_DOUGH],
    rigs: [{ name: 'Floating dough rig', when: 'Lake edges, so the bait floats just above the weed.', line: KIT_LINE, leader: '50 cm of 5 kg (kit).', hook: 'Size 8 long-shank (kit).', sinker: '#00 ball running down to the swivel (kit).' }],
    lures: [L.tassie, L.celta2, L.countdown],
  },
  btrout: {
    baits: [tip('earthworm'), tip('mudeye'), TROUT_DOUGH],
    rigs: [{ name: 'Mudeye float rig', when: 'Lake edges at dusk and after dark in summer.', line: KIT_LINE, leader: '1 m of 5 kg (kit).', hook: 'Size 8 long-shank (kit).', sinker: 'One split shot under a pencil float (kit).' }],
    lures: [{ ...L.tassie, colour: 'Brown Trout or dark' }, { ...L.celta2, colour: 'Gold or copper' }, { ...L.countdown, colour: 'Brown Trout' }],
  },
  carp: {
    baits: [tip('bread'), tip('corn'), tip('earthworm')],
    rigs: [{ name: 'Running sinker rig', when: 'Muddy edges of lakes and slow rivers.', line: KIT_LINE, leader: 'None needed.', hook: 'Size 8 long-shank (kit).', sinker: '#00 ball running down to the hook, stopped by a split shot.' }],
    lures: [],
    lureNote: 'Carp rarely take lures. Bread and corn work best.',
  },
  redfin: {
    baits: [tip('earthworm'), tip('fwyabby')],
    rigs: [{ name: 'Paternoster over weed', when: 'Lakes where redfin school near the bottom.', line: KIT_LINE, leader: '5 kg (kit), with one dropper loop.', hook: 'Size 8 long-shank (kit).', sinker: '#2 ball sinker on the bottom of the leader (kit).' }],
    lures: [L.celta1, { ...L.zx40, how: 'Hop it off the bottom where the school is.' }, { ...L.countdown, colour: 'Perch' }],
  },
};
