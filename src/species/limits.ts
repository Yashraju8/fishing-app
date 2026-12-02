import { seasonStatus, type Season, type SeasonStatus } from './seasons';

/**
 * NSW recreational size and bag limits for the card species, copied from the official saltwater page on
 * LIMITS_CHECKED and the freshwater page on FRESH_LIMITS_CHECKED. The app treats them as possibly out of
 * date once they're more than 6 months old, and tells you to check the official page.
 */
export interface Limit {
  key: string;
  legalLengthCm: number | null;
  maxLengthCm?: number;
  dailyBag: number | null;
  sharedGroup?: string;
  possession?: number;
  notes?: string;
  /** From the freshwater page (default: saltwater). */
  fresh?: true;
  /** A closed or catch-and-release season. Its texts say where it applies: the app can't tell a river from a dam. */
  season?: Season;
  /** "Only 1 over N cm" a day, maybe only in some waters. */
  oneOver?: { cm: number; where?: string; warning: string };
  /** Pest fish: NSW's advice on the guide, and when one is marked Released. */
  pest?: { guide: string; released: string };
}

export const NSW_LIMITS_URL = 'https://www.dpi.nsw.gov.au/fishing/recreational/fishing-rules-and-regs/saltwater-bag-and-size-limits';
export const NSW_FRESH_LIMITS_URL = 'https://www.dpi.nsw.gov.au/fishing/recreational/fishing-rules-and-regs/freshwater-bag-and-size-limits';
export const LIMITS_CHECKED = '2026-11-28';
export const FRESH_LIMITS_CHECKED = '2026-12-02';

const TROUT_SEASON: Season = {
  from: 'june-lw-tue', to: 'oct-lw-fri',
  guide: 'General trout streams close from the Tuesday after the June long weekend to the Friday before the October long weekend ({dates}). Trout dams stay open all year.',
  warning: 'Trout streams are closed to all fishing until {end}. Trout dams and other waters are open all year.',
  now: 'Trout streams are closed now, until {end}.',
};
const TROUT_NOTES = 'Shared with all trout and salmon: 5 in total. Fly-and-lure waters: 2 a day. Trout spawning streams, 1 May to the June long weekend: 50 cm, 1 a day.';
const STALE_DAYS = 183;

export const NSW_LIMITS: Limit[] = [
  { key: 'ybream', legalLengthCm: 25, dailyBag: 10, sharedGroup: 'bream-tarwhine', possession: 20, notes: 'Shared with black bream and tarwhine: 10 in total.' },
  { key: 'tarwhine', legalLengthCm: 20, dailyBag: 10, sharedGroup: 'bream-tarwhine', possession: 20, notes: 'Shared with yellowfin and black bream: 10 in total.' },
  { key: 'dflat', legalLengthCm: 36, maxLengthCm: 70, dailyBag: 5, possession: 10, notes: 'Release any dusky flathead over 70 cm.' },
  { key: 'swhiting', legalLengthCm: 27, dailyBag: 20, sharedGroup: 'whiting', notes: 'Legal length applies to sand whiting.' },
  { key: 'tailor', legalLengthCm: 30, dailyBag: 10, possession: 20 },
  { key: 'luderick', legalLengthCm: 27, dailyBag: 10, possession: 20 },
  { key: 'strev', legalLengthCm: 30, dailyBag: 10, sharedGroup: 'trevallies', possession: 20, notes: 'Shared with other trevallies: 10 in total.' },
  { key: 'snapper', legalLengthCm: 30, dailyBag: 10 },
  { key: 'mulloway', legalLengthCm: 70, dailyBag: 1, notes: 'Boat limit of 2 per boat per day if 2 or more fishers are on board.' },
  { key: 'ljacket', legalLengthCm: null, dailyBag: 20, sharedGroup: 'leatherjackets' },
  { key: 'gar', legalLengthCm: null, dailyBag: 20 },
  { key: 'mullet', legalLengthCm: 30, dailyBag: 20, sharedGroup: 'mullet', notes: 'Legal length is for sea (bully) mullet.' },
  { key: 'yscad', legalLengthCm: null, dailyBag: 50, notes: 'Baitfish limit, grouped with jack mackerel.' },
  { key: 'squid', legalLengthCm: null, dailyBag: 20, sharedGroup: 'squid' },
  { key: 'bscrab', legalLengthCm: 6.5, dailyBag: 10, possession: 20, notes: 'Crabs carrying eggs must be returned to the water.' },
  { key: 'salmon', legalLengthCm: null, dailyBag: 5 },
  { key: 'king', legalLengthCm: 65, dailyBag: 5 },
  { key: 'twhiting', legalLengthCm: null, dailyBag: 20, sharedGroup: 'whiting', notes: 'Shared with other whiting: 20 in total.' },
  { key: 'bsflat', legalLengthCm: 33, dailyBag: 10, sharedGroup: 'flathead', possession: 20, notes: 'Shared with other listed flathead (not dusky): 10 in total.' },
  { key: 'flounder', legalLengthCm: 25, dailyBag: 20, sharedGroup: 'flounder-sole', notes: 'Grouped with sole, which can’t be kept.' },
  { key: 'drummer', legalLengthCm: 30, dailyBag: 10 },
  // Phase 5, copied 2 Dec 2026.
  { key: 'tflat', legalLengthCm: 33, dailyBag: 10, sharedGroup: 'flathead', possession: 20, notes: 'Shared with other listed flathead (not dusky): 10 in total.' },
  { key: 'mahi', legalLengthCm: 60, dailyBag: 10, oneOver: { cm: 110, warning: 'Only 1 mahi mahi over 110 cm a day. This one must go back.' } },
  { key: 'bonito', legalLengthCm: null, dailyBag: 10 },
  { key: 'morwong', legalLengthCm: 30, dailyBag: 10 },
  {
    key: 'bass', legalLengthCm: null, dailyBag: 2, sharedGroup: 'bass-perch', possession: 4, fresh: true, notes: 'Shared with estuary perch: 2 in total.',
    oneOver: { cm: 35, where: 'in rivers', warning: 'Only 1 bass over 35 cm a day in rivers. In a river, this one must go back.' },
    season: {
      from: { m: 5, d: 1 }, to: { m: 8, d: 31 },
      guide: 'Rivers below dams, and estuaries: catch and release only, 1 May to 31 Aug. Dams, and rivers above dams, are open all year.',
      warning: 'From 1 May to 31 Aug, bass kept in rivers and estuaries must go back. Dams, and rivers above them, are open all year.',
      now: 'Catch and release only in rivers and estuaries now, until {end}.',
    },
  },
  {
    key: 'cod', legalLengthCm: 55, maxLengthCm: 75, dailyBag: 2, possession: 4, fresh: true,
    season: {
      from: { m: 9, d: 1 }, to: { m: 11, d: 30 },
      guide: 'Closed 1 Sep to 30 Nov in all waters except Copeton and Blowering dams. Don’t target cod then, and release any you hook.',
      warning: 'Murray cod can’t be kept from 1 Sep to 30 Nov, except in Copeton and Blowering dams. It must go back.',
      now: 'Closed now, until {end}, except in Copeton and Blowering dams.',
    },
  },
  { key: 'gperch', legalLengthCm: 30, dailyBag: 5, possession: 10, fresh: true },
  { key: 'rtrout', legalLengthCm: 25, dailyBag: 5, sharedGroup: 'trout', possession: 10, fresh: true, notes: TROUT_NOTES, season: TROUT_SEASON },
  { key: 'btrout', legalLengthCm: 25, dailyBag: 5, sharedGroup: 'trout', possession: 10, fresh: true, notes: TROUT_NOTES, season: TROUT_SEASON },
  {
    key: 'carp', legalLengthCm: null, dailyBag: null, fresh: true,
    pest: {
      guide: 'Pest fish. NSW says captured carp must be killed humanely, then used or disposed of properly. Putting one straight back isn’t currently illegal, but NSW asks you to keep it.',
      released: 'Carp are pests. NSW asks you not to put them back: kill it humanely straight away.',
    },
  },
  {
    key: 'redfin', legalLengthCm: null, dailyBag: null, fresh: true,
    pest: {
      guide: 'Pest fish. Kill it humanely straight away. It’s illegal to keep a redfin alive or to use one as bait. Releasing one straight away isn’t an offence, but NSW prefers you don’t.',
      released: 'Redfin are pests. NSW prefers you don’t put them back: kill it humanely straight away. Keeping one alive is illegal.',
    },
  },
];

export const limitFor = (key: string) => NSW_LIMITS.find(l => l.key === key);

export function limitText(l: Limit): string {
  const length = l.legalLengthCm == null
    ? 'No legal length'
    : `Legal length ${l.maxLengthCm ? `${l.legalLengthCm}–${l.maxLengthCm}` : l.legalLengthCm} cm`;
  const bag = l.dailyBag == null ? 'No bag limit' : `Bag ${l.dailyBag}${l.sharedGroup ? ' (shared, in total)' : ''}`;
  return [
    length, bag,
    ...(l.possession ? [`${l.possession} in possession`] : []),
    ...(l.oneOver ? [`Only 1 over ${l.oneOver.cm} cm${l.oneOver.where ? ` ${l.oneOver.where}` : ''}`] : []),
  ].join(' · ');
}

export const limitsUrl = (l: Limit) => (l.fresh ? NSW_FRESH_LIMITS_URL : NSW_LIMITS_URL);
export const checkedFor = (l: Limit) => (l.fresh ? FRESH_LIMITS_CHECKED : LIMITS_CHECKED);

/** The season in force for this fish at `unix`, or null (no season, or not in force). */
export function seasonNow(key: string, unix: number): SeasonStatus | null {
  const s = limitFor(key)?.season;
  if (!s) return null;
  const st = seasonStatus(s, unix);
  return st.inForce ? st : null;
}

/** True once the copied limits are over ~6 months old. */
export function limitsStale(now: Date, checked: string = LIMITS_CHECKED): boolean {
  return now.getTime() - Date.parse(`${checked}T00:00:00+10:00`) > STALE_DAYS * 86_400_000;
}
