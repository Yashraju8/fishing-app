// How-to-catch cards. Written once, checked against the sources listed on each
// card (see docs/content/phase-2-sources.md), and reviewed by Yash before going
// live. Rigs use only the Getting started kit unless a line says "extra gear".
// Kit terms used here: 3–4 kg main line, 5 kg leader, size 1/0 circle hook,
// size 8 long-shank hook, #00 and #2 ball sinkers, split shot, swivels, pencil floats.

import type { BaitKey } from '../photos/baits';
import type { BitePrefs } from './goodTimes';

export interface Card {
  key: string;
  looksLike: string;
  lookalikes: string;
  photo?: { src: string; credit: string; licence: string };
  bestMonths: number[];
  bestTides: string;
  /** bestTides as structured values for the Good times charts. Only what the text above says. */
  bite: BitePrefs;
  whereItHolds: string;
  /** Bait photos to show, main bait first. */
  baits: BaitKey[];
  bait: { bait: string; hook: string; sinker: string; leader: string; rigSteps: string[] };
  lure: { lure: string; how: string };
  sources: { title: string; url: string }[];
}

const ALL_YEAR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const OCT_TO_MAY = [10, 11, 12, 1, 2, 3, 4, 5];

const DPI_SPECIES = 'https://www.dpi.nsw.gov.au/fishing/fish-species/species-list/';
const src = {
  bream: { title: 'NSW DPI: Yellowfin Bream', url: `${DPI_SPECIES}yellowfin-bream` },
  flathead: { title: 'NSW DPI: Dusky Flathead', url: `${DPI_SPECIES}dusky-flathead` },
  whiting: { title: 'NSW DPI: Sand Whiting', url: `${DPI_SPECIES}sand-whiting` },
  tailor: { title: 'NSW DPI: Tailor', url: `${DPI_SPECIES}tailor` },
  luderick: { title: 'NSW DPI: Luderick', url: `${DPI_SPECIES}luderick` },
  trevally: { title: 'NSW DPI: Trevallies', url: `${DPI_SPECIES}trevallies` },
  snapper: { title: 'NSW DPI: Snapper', url: `${DPI_SPECIES}snapper` },
  mulloway: { title: 'NSW DPI: Mulloway', url: `${DPI_SPECIES}mulloway` },
  tarwhine: { title: 'NSW DPI: Tarwhine', url: `${DPI_SPECIES}tarwhine` },
  leatherjacket: { title: 'NSW DPI: Leatherjacket', url: `${DPI_SPECIES}leatherjacket` },
  garfish: { title: 'NSW DPI: Eastern Sea Garfish', url: 'https://www.dpi.nsw.gov.au/content/fisheries/recreational/saltwater/sw-species/garfish' },
  mullet: { title: 'NSW DPI: Mullet (Sea)', url: `${DPI_SPECIES}sea-mullet` },
  poddy: { title: 'NSW DPI: Mullet (Poddy)', url: `${DPI_SPECIES}poddy-mullet` },
  scad: { title: 'NSW DPI: Yellowtail Scad stock status 2023/24', url: 'https://www.dpi.nsw.gov.au/__data/assets/pdf_file/0006/1546287/Stock-Status-Summary-2023-24-Yellowtail-scad.pdf' },
  squid: { title: 'NSW DPI: Squid', url: 'https://www.dpi.nsw.gov.au/content/fisheries/recreational/saltwater/sw-species/squid' },
  crab: { title: 'NSW DPI: Blue Swimmer Crab', url: `${DPI_SPECIES}blue-swimmer-crab` },
  sydneySouth: { title: 'NSW DPI: Sydney South recreational fishing guide', url: 'https://www.dpi.nsw.gov.au/fishing/recreational/resources/info/local-fishing-guides/sydney-south' },
  botanyBay: { title: 'NSW DPI: Go Fishing – Botany Bay (2024)', url: 'https://www.dpi.nsw.gov.au/__data/assets/pdf_file/0014/1253030/16377-Gofishing_BotanyBayWeb-2024.pdf' },
  wharves: { title: "NSW DPI: Go Fishing – Sydney Harbour's Wharves, Piers & Parks (2024)", url: 'https://www.dpi.nsw.gov.au/__data/assets/pdf_file/0008/1238759/16439-Gofishing_SYD_WharvesWeb-2024.pdf' },
  portMacquarie: { title: 'NSW DPI: Go Fishing – Port Macquarie', url: 'https://dpi.nsw.gov.au/__data/assets/pdf_file/0016/1562101/GoFishing_PortMacquarie.pdf' },
  lakeMacquarie: { title: 'NSW DPI: Go Fishing – Lake Macquarie', url: 'https://www.dpi.nsw.gov.au/__data/assets/pdf_file/0006/1254363/16379-Gofishing_LakeMacqOct2023.pdf' },
  jervisBay: { title: 'NSW DPI: Go Fishing – Jervis Bay', url: 'https://www.dpi.nsw.gov.au/__data/assets/pdf_file/0006/1253958/16378-GoFishing_JervisBay2023.pdf' },
  amScad: { title: 'Australian Museum: Yellowtail Scad', url: 'https://australian.museum/learn/animals/fishes/yellowtail-scad-trachurus-novaezelandiae/' },
  amCrab: { title: 'Australian Museum: Blue Swimmer Crab', url: 'https://australian.museum/Blue-Swimmer-Crab/' },
  saLeatherjacket: { title: 'PIRSA: Leatherjacket (Same Dish New Fish)', url: 'https://www.samedishnewfish.sa.gov.au/the_fish/leatherjacket' },
  bcfGarfish: { title: 'BCF: How to catch garfish', url: 'https://bcf.com.au/be-a-bcfing-expert/fishing/how-to/how-to-catch-garfish.html' },
  seabreezeGarfish: { title: 'Seabreeze: Garfish on float tackle', url: 'https://www.seabreeze.com.au/Articles/Fishing/Garfish-on-Float-Tackle-Berley-and-Bait' },
  seabreezeLuderick: { title: 'Seabreeze: Luderick in winter', url: 'https://www.seabreeze.com.au/Articles/Fishing/Luderick-in-Winter-Float-Weed-and-Tides' },
  daiwaSquid: { title: "Daiwa: How to catch squid, a beginner's guide", url: 'https://daiwafishing.com.au/blogs/news/how-to-catch-squid-a-beginners-guide' },
  jarvisTailor: { title: 'Jarvis Walker: Tips for tailor', url: 'https://www.jarviswalker.com.au/blogs/fishingtackle/tips-for-tailor' },
  tackleTacticsWhiting: { title: 'Tackle Tactics: How to catch whiting', url: 'https://tackletactics.com.au/blogs/learn-to-fish/bait-fishing-basics-how-to-catch-whiting' },
  vfaWesternPort: { title: 'VFA: Go Fishing – Western Port', url: 'https://vfa.vic.gov.au/recreational-fishing/fishing-locations/go-fishing-western-port' },
  fmSabiki: { title: 'Fishing Monthly: Sabiki rigs and live bait', url: 'https://issuu.com/fishingmonthly/docs/fmmjuly22issuu/s/16141702' },
};

/** The bream-style running sinker rig, shared by bream, trevally and tarwhine. */
const runningRig = (hook: string): string[] => [
  'Thread a #00 ball sinker onto the main line. Skip it when there is little current.',
  'Tie a swivel to the main line with a uni knot.',
  'Tie 1 m of leader to the other side of the swivel with a uni knot.',
  `Tie the ${hook} to the end of the leader with a uni knot.`,
];

export const CARDS: Card[] = [
  {
    key: 'ybream',
    looksLike: 'Silver to olive-green with a deep body. The fins underneath and the side fins are yellowish.',
    lookalikes: 'Tarwhine have a rounder head and thin gold lines along the body. Black bream look similar but lack the yellow fins underneath.',
    bestMonths: ALL_YEAR,
    bestTides: 'Caught on any tide. Moving water beats slack water, and dawn, dusk and after dark are good times.',
    bite: { tide: ['moving'], time: ['dawn-dusk', 'night'] },
    whereItHolds: 'Close to structure: jetty and wharf pylons, oyster racks, rock walls, moored boats and snags.',
    baits: ['prawn', 'nipper', 'worm', 'fishstrip'],
    bait: {
      bait: 'Fresh peeled prawn, live nippers (yabbies), worms or a strip of fresh mullet.',
      hook: 'Size 1/0 circle hook (kit).',
      sinker: 'None, or a #00 ball sinker running down to the swivel.',
      leader: '1 m of 5 kg leader.',
      rigSteps: [
        ...runningRig('1/0 circle hook'),
        'Thread on a small piece of prawn so the hook point just pokes out.',
        'Throw a small handful of chicken-pellet berley in every few minutes.',
        'Cast close to the structure, let it sink, and keep the line just tight.',
        'When the rod bends steadily, wind. Circle hooks set themselves, so don’t strike hard.',
      ],
    },
    lure: {
      lure: 'Soft plastic grub, 3–8 cm, on a 1–2 g jighead with a size 1–2 hook (extra gear, about $15).',
      how: 'Cast near pylons and let it sink. Lift the rod slowly, then let it fall again. Most bites come on the drop.',
    },
    sources: [src.bream, src.botanyBay, src.wharves],
  },
  {
    key: 'dflat',
    looksLike: 'Long and flat, sandy to dark brown with spots and blotches. A black spot sits on the tail fin.',
    lookalikes: 'Other flathead look similar. The black spot on the tail fin is the key sign of a dusky.',
    bestMonths: OCT_TO_MAY,
    bestTides: 'Many anglers do best on the last of the run-out tide and the start of the run-in.',
    bite: { tide: ['runout-end'], time: [] },
    whereItHolds: 'Lying on sand, mud or weed beds. Fish drop-offs, channel edges and the edges of weed beds.',
    baits: ['whitebait', 'prawn', 'livebait'],
    bait: {
      bait: 'Whitebait, fresh prawns or a live poddy mullet.',
      hook: 'Size 1/0 circle hook (kit). Bigger baits suit a 2/0–4/0 circle (extra gear).',
      sinker: '#2 ball sinker running down to the swivel.',
      leader: '60 cm–1 m of 5 kg leader.',
      rigSteps: [
        'Thread a #2 ball sinker onto the main line.',
        'Tie a swivel to the main line with a uni knot.',
        'Tie 60 cm–1 m of leader to the swivel with a uni knot.',
        'Tie the 1/0 circle hook to the end of the leader with a uni knot.',
        'Hook a whitebait once through the eyes, or thread on a peeled prawn.',
        'Cast along a sand edge or drop-off. Wind back very slowly, stopping often.',
        'Use pliers to remove the hook. Keep fingers away from the sharp spines on each side of the head.',
      ],
    },
    lure: {
      lure: 'Soft plastic paddle-tail, 6–10 cm, on a 9–14 g jighead with a 3/0 hook (extra gear, about $20).',
      how: 'Let it hit the bottom, lift the rod firmly, then let it sink back. Repeat as you wind in. Bites often come on the sink.',
    },
    sources: [src.flathead, src.botanyBay, src.portMacquarie],
  },
  {
    key: 'swhiting',
    looksLike: 'Slim, silvery-white fish with plain yellowish sides and a pointed snout.',
    lookalikes: 'Other whiting look alike. Sand whiting have plain sides with no spots or bars.',
    bestMonths: [10, 11, 12, 1, 2, 3, 4],
    bestTides: 'The rising tide, as whiting move up onto the shallow sand flats to feed.',
    bite: { tide: ['rising'], time: [] },
    whereItHolds: 'Shallow sand flats and channel edges, often in water under 2 m deep. Look for yabby holes in the sand.',
    baits: ['nipper', 'worm', 'prawn'],
    bait: {
      bait: 'Live nippers (yabbies) or marine worms. Fresh peeled prawn also works.',
      hook: 'Size 8 long-shank hook (kit). The 1/0 circle hook also works with nippers.',
      sinker: '#00 ball sinker running down to the swivel, or #2 in strong current.',
      leader: '1 m of 5 kg leader.',
      rigSteps: [
        'Thread a #00 ball sinker onto the main line.',
        'Tie a swivel to the main line with a uni knot.',
        'Tie 1 m of leader to the swivel with a uni knot.',
        'Tie the size 8 long-shank hook to the leader with a uni knot.',
        'Thread a worm or nipper along the hook so the point just shows.',
        'Cast onto the flat and wind slowly, pausing often. Whiting follow a moving bait.',
        'Wait for the rod to load up, then lift firmly and wind.',
      ],
    },
    lure: {
      lure: 'Small surface popper or stickbait, 4–6 cm (extra gear, about $15–25).',
      how: 'Cast over shallow sand flats at high tide. Wind back briskly and steadily, and keep going if a whiting chases it.',
    },
    sources: [src.whiting, src.portMacquarie, src.lakeMacquarie, src.tackleTacticsWhiting],
  },
  {
    key: 'tailor',
    looksLike: 'Silver below with a green to bluish back, a forked tail and a jutting lower jaw with sharp teeth.',
    lookalikes: 'NSW DPI lists no close lookalike. Small tailor are called choppers.',
    bestMonths: [11, 12, 1, 2, 3, 4],
    bestTides: 'Dawn and dusk, especially around a tide change. Diving birds often mean tailor are feeding below.',
    bite: { tide: ['change'], time: ['dawn-dusk'] },
    whereItHolds: 'Moving water near bait schools: channel edges, points, river mouths, wharves and rock walls.',
    baits: ['pilchard', 'whitebait'],
    bait: {
      bait: 'Half a pilchard or a whole whitebait, fished with no sinker.',
      hook: 'Size 1/0 circle hook (kit). Whole pilchards need ganged 3/0–4/0 hooks (extra gear).',
      sinker: 'None, so the bait sinks slowly. Add a #00 ball sinker in strong current.',
      leader: '60 cm of 5 kg leader. Tailor teeth can cut it, so check it often.',
      rigSteps: [
        'Tie a swivel to the main line with a uni knot.',
        'Tie 60 cm of leader to the swivel with a uni knot.',
        'Tie the 1/0 circle hook to the leader with a uni knot.',
        'Push the hook through the tail end of half a pilchard so the point comes out.',
        'Cast into moving water. Let it drift and sink slowly, winding in any slack.',
        'Wind steadily when you feel a run. Remove the hook with pliers, away from the teeth.',
      ],
    },
    lure: {
      lure: 'Metal slug, 10–20 g (extra gear, about $8).',
      how: 'Cast far, let it sink for a few seconds, then wind fast. Tailor chase quick lures.',
    },
    sources: [src.tailor, src.botanyBay, src.lakeMacquarie, src.jarvisTailor],
  },
  {
    key: 'luderick',
    looksLike: 'Dark green-brown on top with a silvery-grey belly and 8–12 thin dark vertical bands across the back.',
    lookalikes: 'Zebra fish have stripes as wide as the gaps between them, and are rare in southern NSW.',
    bestMonths: [5, 6, 7, 8, 9],
    bestTides: 'A steady run of current in clear water. They are caught year round, but winter is the peak.',
    bite: { tide: ['moving'], time: [] },
    whereItHolds: 'Rock walls, jetty pylons and rocky shores with green weed growing on them.',
    baits: ['weed'],
    bait: {
      bait: 'Green weed or cabbage weed from rocks near where you fish. Don’t collect it inside an aquatic reserve.',
      hook: 'Size 8 long-shank hook (kit). A size 6–8 sneck hook is the classic (extra gear).',
      sinker: 'Split shot on the leader, just enough to stand the float up.',
      leader: '1 m of 5 kg leader.',
      rigSteps: [
        'Band a pencil float onto the main line with its rubber rings.',
        'Tie a swivel to the end of the main line with a uni knot.',
        'Tie 1 m of leader to the swivel, then the hook to the leader, each with a uni knot.',
        'Pinch split shot onto the leader until only the tip of the float shows.',
        'Slide the float so the bait hangs just above the weed.',
        'Wrap a 10 cm strand of weed around the hook and up the leader.',
        'Drift it along the rocks. When the float goes under, lift the rod smoothly.',
      ],
    },
    lure: {
      lure: 'Artificial weed fly (extra gear, about $5).',
      how: 'Use it exactly like real weed: drift it under the float along the rocks.',
    },
    sources: [src.luderick, src.portMacquarie, src.lakeMacquarie, src.seabreezeLuderick],
  },
  {
    key: 'strev',
    looksLike: 'Silver and streamlined, with very fine scales, a forked tail and a ridge of hard plates near the tail.',
    lookalikes: 'Other trevally are hard to tell apart. Bream and tarwhine have no ridge of plates near the tail.',
    bestMonths: ALL_YEAR,
    bestTides: 'A moving tide. Trevally respond well to berley.',
    bite: { tide: ['moving'], time: [] },
    whereItHolds: 'Drop-offs, flats and weed beds, often in schools near wharves.',
    baits: ['prawn', 'nipper', 'worm'],
    bait: {
      bait: 'Fresh peeled prawn, live nippers or squirt worms.',
      hook: 'Size 1/0 circle hook (kit).',
      sinker: 'None, or a #00 ball sinker running down to the swivel.',
      leader: '1 m of 5 kg leader.',
      rigSteps: [
        ...runningRig('1/0 circle hook'),
        'Throw in a small handful of berley, like chicken pellets or bread, every few minutes.',
        'Cast into the berley trail, let it sink, and keep the line just tight.',
        'Trevally have soft mouths, so wind smoothly without yanking.',
      ],
    },
    lure: {
      lure: 'Soft plastic grub, 3–8 cm, on a 1–2 g jighead (extra gear, about $15).',
      how: 'Work it near the bottom with a slow lift and drop, close to your berley.',
    },
    sources: [src.trevally, src.botanyBay],
  },
  {
    key: 'snapper',
    looksLike: 'Pinkish-silver to red with bright blue spots, which fade with age. Big fish grow a bony hump on the head.',
    lookalikes: 'Bream and tarwhine are silver without blue spots. Small snapper are called cockney bream or reddies.',
    bestMonths: ALL_YEAR,
    bestTides: 'Dawn, dusk and after dark, on a moving tide. Berley helps bring them in.',
    bite: { tide: ['moving'], time: ['dawn-dusk', 'night'] },
    whereItHolds: 'Deeper water near rocky reef, wharves and channel edges in the lower estuary.',
    baits: ['pilchard', 'squidstrip', 'fishstrip'],
    bait: {
      bait: 'Pilchard pieces, fresh squid or strips of fresh mullet.',
      hook: 'Size 1/0 circle hook (kit). Bigger baits suit a 2/0–5/0 circle (extra gear).',
      sinker: 'The lightest ball sinker that reaches the bottom: #00, or #2 in current.',
      leader: '1 m of 5 kg leader.',
      rigSteps: [
        'Thread a #00 or #2 ball sinker onto the main line.',
        'Tie a swivel to the main line with a uni knot.',
        'Tie 1 m of leader to the swivel with a uni knot.',
        'Tie the 1/0 circle hook to the leader with a uni knot.',
        'Berley with a little chopped pilchard, then cast into the trail.',
        'Let the bait drift naturally in the current. Wind smoothly when the rod loads up.',
      ],
    },
    lure: {
      lure: 'Soft plastic wriggler, 6–12 cm, on a 7–14 g jighead with a strong 1/0–3/0 hook (extra gear, about $20).',
      how: 'Let it sink to the bottom, then lift and let it flutter down. Snapper often take it as it falls.',
    },
    sources: [src.snapper, src.jervisBay],
  },
  {
    key: 'mulloway',
    looksLike: 'Big silver fish with a blue-grey, green or bronze back and a line of silver-white spots along the side.',
    lookalikes: 'Teraglin look similar. Mulloway have a rounded tail edge; teraglin have an indented one.',
    bestMonths: OCT_TO_MAY,
    bestTides: 'Around the tide changes, especially at dawn, dusk and night.',
    bite: { tide: ['change'], time: ['dawn-dusk', 'night'] },
    whereItHolds: 'Deep holes, bridges, river and creek mouths, and deep edges.',
    baits: ['squidstrip', 'livebait'],
    bait: {
      bait: 'Fresh squid, or a live yellowtail or mullet.',
      hook: 'Extra gear: 4/0–6/0 circle hook. The kit hooks are too small.',
      sinker: '#2 ball sinker running down to the swivel. Use heavier in strong current.',
      leader: 'Extra gear: 1 m of 15 kg leader.',
      rigSteps: [
        'Thread a #2 ball sinker onto the main line and tie on a swivel with a uni knot.',
        'Tie 1 m of 15 kg leader to the swivel with a uni knot.',
        'Tie a 4/0–6/0 circle hook to the leader with a uni knot.',
        'Hook a squid strip once at the thick end, or a live yellowtail through the top lip.',
        'Cast near a deep edge or bridge pylon. Set the reel drag light.',
        'When line runs out steadily, lift the rod and wind. Big fish need patience on light gear.',
        'Most mulloway you catch will be under the 70 cm legal length, so release them gently.',
      ],
    },
    lure: {
      lure: 'Soft plastic paddle-tail, 8–13 cm, on a 9–14 g jighead with a 3/0–5/0 hook (extra gear, about $25).',
      how: 'Cast near deep edges and let it hit the bottom. Give one or two sharp lifts, then let it sink back.',
    },
    sources: [src.mulloway, src.botanyBay, src.wharves],
  },
  {
    key: 'tarwhine',
    looksLike: 'Silver with thin golden lines along the head and body. The head is rounder and the snout blunter than a bream’s.',
    lookalikes: 'Bream look very similar but have no gold lines. Tarwhine have 6–7 scale rows above the side line; bream have 4.',
    bestMonths: ALL_YEAR,
    bestTides: 'Same as bream: any tide, with moving water better than slack.',
    bite: { tide: ['moving'], time: [] },
    whereItHolds: 'Weed beds, rocky edges and wharves in the lower estuary, often mixed in with bream.',
    baits: ['prawn', 'worm', 'bread'],
    bait: {
      bait: 'Small pieces of peeled prawn, worms or bread. Tarwhine have small mouths, so keep baits small.',
      hook: 'Size 8 long-shank hook (kit).',
      sinker: 'None, or a #00 ball sinker running down to the swivel.',
      leader: '1 m of 5 kg leader.',
      rigSteps: [
        ...runningRig('size 8 long-shank hook'),
        'Thread on a small piece of prawn that covers the hook.',
        'Cast near weed edges or pylons and keep the line just tight.',
        'Lift and wind when you feel a few sharp taps.',
      ],
    },
    lure: {
      lure: 'Soft plastic grub, 3–5 cm, on a 1 g jighead (extra gear, about $15).',
      how: 'Work it slowly along weed edges with a gentle lift and drop.',
    },
    sources: [src.tarwhine, src.bream, src.botanyBay],
  },
  {
    key: 'ljacket',
    looksLike: 'Small mouth with beak-like teeth, rough sandpaper skin and a single serrated spine on top of the head.',
    lookalikes: 'Triggerfish look similar but have a spiny fin on the back instead of one spine.',
    bestMonths: ALL_YEAR,
    bestTides: 'Any tide. They feed around pylons all day.',
    bite: { tide: [], time: [] },
    whereItHolds: 'Around wharf and jetty pylons, and near seagrass beds.',
    baits: ['prawn', 'squidstrip'],
    bait: {
      bait: 'Small pieces of peeled prawn or squid.',
      hook: 'Size 8 long-shank hook (kit). The long shank resists their sharp teeth.',
      sinker: '#00 ball sinker running down to the swivel.',
      leader: '50 cm of 5 kg leader.',
      rigSteps: [
        'Thread a #00 ball sinker onto the main line and tie on a swivel with a uni knot.',
        'Tie 50 cm of leader to the swivel with a uni knot.',
        'Tie the size 8 long-shank hook to the leader with a uni knot.',
        'Use a piece of prawn that just covers the hook. Big baits get picked off.',
        'Drop it straight down beside a pylon and keep the line tight.',
        'Lift as soon as you feel a nibble. Watch the spine on its head when handling.',
      ],
    },
    lure: {
      lure: 'Sabiki bait jig, size 8–10, with a tiny piece of prawn on each hook (extra gear, about $5).',
      how: 'Drop it beside a pylon and jig it gently up and down.',
    },
    sources: [src.leatherjacket, src.wharves, src.saLeatherjacket],
  },
  {
    key: 'gar',
    looksLike: 'Long and thin with a beak-like lower jaw. Greenish-blue back, a silver side stripe and three thin brown lines on the back.',
    lookalikes: 'Other garfish look alike. Sea garfish have three thin brown lines along the back.',
    bestMonths: ALL_YEAR,
    bestTides: 'An incoming tide is often best. Night fishing near jetty lights can be good too.',
    bite: { tide: ['rising'], time: ['night'] },
    whereItHolds: 'Near the surface over weed and seagrass by day, and near the surface at night.',
    baits: ['bread', 'prawn'],
    bait: {
      bait: 'Bread dough: white bread with the crust removed, squeezed into a sticky ball. Tiny bits of prawn also work.',
      hook: 'Size 8 long-shank hook (kit). A size 10–12 hook catches more (extra gear).',
      sinker: 'One or two split shot, just enough to stand the float up.',
      leader: '1 m of 5 kg leader, joined to the main line with a double uni knot.',
      rigSteps: [
        'Join 1 m of leader to the end of the main line with a double uni knot.',
        'Band a pencil float onto the leader about 50 cm above the end.',
        'Tie the hook to the end of the leader with a uni knot.',
        'Pinch one or two split shot on halfway between the float and the hook.',
        'Squeeze a pea-sized ball of bread dough onto the hook.',
        'Throw in small pinches of bread to start a berley trail, and drift the float down it.',
        'When the float dips or slides away, lift gently.',
      ],
    },
    lure: {
      lure: 'Small sabiki bait jig, size 10–12, under the float (extra gear, about $5).',
      how: 'Fish it near the surface in your bread berley trail, twitching it now and then.',
    },
    sources: [src.garfish, src.bcfGarfish, src.seabreezeGarfish],
  },
  {
    key: 'mullet',
    looksLike: 'Fat, round body with a broad, flat head seen from above. Steel-blue, olive or brown back and a bright silver belly.',
    lookalikes: 'Sand mullet are slimmer, with a pointed head and a small dark spot where the side fin joins the body.',
    bestMonths: ALL_YEAR,
    bestTides: 'Any tide. Calm water and steady bread berley bring them close.',
    bite: { tide: [], time: [] },
    whereItHolds: 'All through estuaries: wharves, boat ramps, creek mouths and shallow edges.',
    baits: ['bread'],
    bait: {
      bait: 'Bread dough or a small piece of crust, fished near the surface.',
      hook: 'Size 8 long-shank hook (kit).',
      sinker: 'One or two split shot, just enough to stand the float up.',
      leader: '1 m of 5 kg leader, joined to the main line with a double uni knot.',
      rigSteps: [
        'Join 1 m of leader to the end of the main line with a double uni knot.',
        'Band a pencil float onto the line, 50 cm–1 m above the hook.',
        'Tie the hook to the end of the leader with a uni knot.',
        'Pinch a split shot on halfway between the float and the hook.',
        'Squeeze a pea-sized ball of bread dough onto the hook.',
        'Throw in pinches of bread to bring them in, and drift the float through the bread.',
        'Mullet often just mouth the bait, so lift gently when the float slides away.',
        'Mullet under 15 cm can only be kept as live bait, up to 20 per person.',
      ],
    },
    lure: {
      lure: 'Bread fly: a small fly tied to look like a piece of bread (extra gear, about $5).',
      how: 'Fish it under the float in your bread berley trail, letting it drift with the bread.',
    },
    sources: [src.mullet, src.poddy, src.vfaWesternPort],
  },
  {
    key: 'yscad',
    looksLike: 'Small silver fish with a green or brown tinge on the back and a yellow tail. A dark spot sits on the gill cover.',
    lookalikes: 'Jack mackerel look very similar and share the same bag limit. Look for the yellow tail.',
    bestMonths: ALL_YEAR,
    bestTides: 'Any tide. Schools gather at wharves, often towards evening.',
    bite: { tide: [], time: ['dawn-dusk'] },
    whereItHolds: 'In schools around deep wharves, jetties and moored boats.',
    baits: ['prawn', 'squidstrip', 'pilchard'],
    bait: {
      bait: 'Tiny pieces of prawn, squid or pilchard.',
      hook: 'Size 8 long-shank hook (kit).',
      sinker: 'A split shot 30 cm above the hook.',
      leader: '1 m of 5 kg leader, joined to the main line with a double uni knot.',
      rigSteps: [
        'Join 1 m of leader to the end of the main line with a double uni knot.',
        'Tie the hook to the end of the leader with a uni knot.',
        'Pinch a split shot onto the leader 30 cm above the hook.',
        'Bait with a small piece of prawn or pilchard.',
        'Berley with a little mashed pilchard or bread to bring the school in.',
        'Drop it down beside the wharf and lift as soon as you feel a bite.',
        'Yellowtail make great live bait. Keep them in a bucket of fresh seawater.',
      ],
    },
    lure: {
      lure: 'Sabiki bait jig, size 6–10 (extra gear, about $5).',
      how: 'Drop it into the school, jig it up and down a few times, then pause. Bites often come on the pause.',
    },
    sources: [src.scad, src.amScad, src.fmSabiki],
  },
  {
    key: 'squid',
    looksLike: 'Long, see-through body with fins along most of its length, big eyes and short arms. Changes colour fast.',
    lookalikes: 'Cuttlefish have a hard cuttlebone inside. Arrow squid have a narrow body with short fins at the tail end.',
    bestMonths: ALL_YEAR,
    bestTides: 'Dawn, dusk and night are best, especially around high tide.',
    bite: { tide: ['high'], time: ['dawn-dusk', 'night'] },
    whereItHolds: 'Over weed and seagrass beds, along rocky edges, and under jetty lights at night.',
    baits: ['whitebait', 'pilchard'],
    bait: {
      bait: 'A whole whitebait or small pilchard on a squid skewer, under a float.',
      hook: 'Extra gear: squid skewer, a spike with rings of fine prongs (about $5).',
      sinker: 'Split shot on the leader, just enough to stand the float up.',
      leader: '1 m of 5 kg leader.',
      rigSteps: [
        'Band a pencil float onto the main line and tie on a swivel with a uni knot.',
        'Tie 1 m of leader to the swivel, then the squid skewer to the leader, each with a uni knot.',
        'Push the skewer through the whitebait from tail to head.',
        'Slide the float so the bait hangs above the weed, and let it drift.',
        'When the float moves off, wait a few seconds, then wind slowly and steadily.',
        'Don’t stop winding or the squid lets go. Point it away from you while it squirts ink.',
      ],
    },
    lure: {
      lure: 'Squid jig, size 2.5–3.0 (extra gear, about $10–20).',
      how: 'Cast out and let it sink near the weed. Give two sharp lifts, then let it sink again. Squid often grab it as it sinks.',
    },
    sources: [src.squid, src.lakeMacquarie, src.daiwaSquid],
  },
  {
    key: 'bscrab',
    looksLike: 'Males are bright blue with white spots and long claws. Females (jennies) are duller. The back legs are flat paddles.',
    lookalikes: 'Mud crabs are dark green-brown, heavier and have big rounded claws.',
    bestMonths: [11, 12, 1, 2, 3, 4],
    bestTides: 'Best in the warm months, on any tide. Set nets near seagrass and check them often.',
    bite: { tide: [], time: [] },
    whereItHolds: 'Sand and seagrass beds in bays and estuaries, and next to weed beds or mangroves.',
    baits: ['frames', 'pilchard'],
    bait: {
      bait: 'Fish frames, pilchards or chicken necks tied firmly into the net.',
      hook: 'Extra gear: hoop net or witch’s hat (about $15–30). Up to 4 per person.',
      sinker: 'None. The net is already weighted.',
      leader: 'A rope with a labelled float. Check the official crabbing rules for the label.',
      rigSteps: [
        'Tie the bait firmly in the middle of the net so crabs can’t drag it away.',
        'Tie a rope and labelled float to the net. Hoop nets need HN, your initial, surname, year of birth and postcode.',
        'Lower the net onto sand or seagrass where you can keep watching it.',
        'Check it every 15–20 minutes. Lift quickly and smoothly so crabs don’t swim out.',
        'Measure every crab. Return undersize crabs, and any female carrying eggs under her body.',
        'Hold crabs from behind by the back legs to stay clear of the claws.',
      ],
    },
    lure: {
      lure: 'None. Crabs are caught with nets, not lures.',
      how: 'If a crab grabs your fishing bait, lift it slowly and scoop it into a landing net before it lets go.',
    },
    sources: [src.crab, src.sydneySouth, src.botanyBay, src.amCrab],
  },
];

export const cardByKey: Record<string, Card> = Object.fromEntries(CARDS.map(c => [c.key, c]));

/** True when `month` (1–12) is one of the card's best months. */
export const inSeason = (card: Card, month: number) => card.bestMonths.includes(month);
