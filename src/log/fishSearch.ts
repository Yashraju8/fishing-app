import { SPECIES } from '../species/catalogue';

/** What people call these fish on the water (NSW), as typed into Find a fish. */
export const NICKNAMES: Record<string, string[]> = {
  flatty: ['dflat', 'bsflat', 'tflat'], flatties: ['dflat', 'bsflat', 'tflat'], flathead: ['dflat', 'bsflat', 'tflat'],
  kingie: ['king'], kingy: ['king'], kingfish: ['king'], yellowtail: ['king', 'yscad'],
  blackfish: ['luderick', 'drummer'], blackie: ['luderick', 'drummer'], pig: ['drummer'], drummer: ['drummer'],
  jewie: ['mulloway'], jewfish: ['mulloway'], jew: ['mulloway'],
  yakka: ['yscad'], yakkas: ['yscad'], scad: ['yscad'],
  yellowbelly: ['gperch'], callop: ['gperch'],
  bream: ['ybream'], snapper: ['snapper'], red: ['snapper'], squire: ['snapper'],
  trev: ['strev'], trevally: ['strev'], silvers: ['strev'],
  squid: ['squid'], calamari: ['squid'], crab: ['bscrab'], blueswimmer: ['bscrab'],
  salmon: ['salmon'], sambo: ['salmon'], trout: ['rtrout', 'btrout'], rainbow: ['rtrout'], brownie: ['btrout'],
  cod: ['cod'], goodoo: ['cod'], perch: ['gperch', 'redfin'], redfin: ['redfin'],
  dolphinfish: ['mahi'], dolphin: ['mahi'], dollie: ['mahi'], bonnie: ['bonito'], bonny: ['bonito'],
  gar: ['gar'], garfish: ['gar'], mullet: ['mullet'], whiting: ['swhiting', 'twhiting'], tailor: ['tailor'],
  morwong: ['morwong'], blue: ['morwong'], leatherjacket: ['ljacket'], jacket: ['ljacket'], ljacket: ['ljacket'],
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Edits between two words, counting a swapped pair of letters as one (optimal string alignment). */
function edits(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** Fish (SPECIES keys) for what's typed in Find a fish, best first: nicknames, then names, then a one-letter slip. */
export function searchFish(q: string): string[] {
  const query = norm(q);
  if (!query) return [];
  const best = new Map<string, number>();
  const hit = (key: string, score: number) => { if (score < (best.get(key) ?? Infinity)) best.set(key, score); };
  const squashed = query.replace(/ /g, '');

  for (const [nick, keys] of Object.entries(NICKNAMES)) {
    if (nick === squashed) keys.forEach((k, i) => hit(k, i * 0.01));
    else if (squashed.length >= 3 && nick.startsWith(squashed)) keys.forEach((k, i) => hit(k, 1.5 + i * 0.01));
  }
  for (const s of SPECIES) {
    const name = norm(s.name);
    const words = name.split(' ');
    if (name.startsWith(query)) hit(s.key, 1);
    else if (words.some(w => w.startsWith(query))) hit(s.key, 2);
    else if (name.includes(query)) hit(s.key, 3);
    else if (!query.includes(' ') && query.length >= 4 && words.some(w => w.length >= 4 && (edits(w, query) <= 1 || edits(w.slice(0, query.length), query) <= 1 && query.length >= 5))) hit(s.key, 4);
  }
  if (!query.includes(' ') && query.length >= 4) {
    for (const [nick, keys] of Object.entries(NICKNAMES)) if (nick.length >= 4 && edits(nick, query) <= 1) keys.forEach(k => hit(k, 4.5));
  }
  const nameOf = (k: string) => SPECIES.find(s => s.key === k)!.name;
  return [...best].sort((a, b) => a[1] - b[1] || nameOf(a[0]).localeCompare(nameOf(b[0]))).map(([k]) => k);
}

/** A warning under the length box when the number can't be a fish's length. */
export function lengthWarning(raw: string): string | null {
  const n = parseFloat(raw.trim());
  if (!raw.trim() || !Number.isFinite(n)) return null;
  if (n <= 0) return `Check the length: ${n} cm.`;
  if (n > 250) return 'Check the length: over 250 cm is longer than any fish here.';
  return null;
}
