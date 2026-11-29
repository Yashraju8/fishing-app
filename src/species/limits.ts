/**
 * NSW recreational saltwater size and bag limits for the card species, copied from the official page
 * on LIMITS_CHECKED. The NSW site blocks automated checks, so the app treats these as possibly out of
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
}

export const NSW_LIMITS_URL = 'https://www.dpi.nsw.gov.au/fishing/recreational/fishing-rules-and-regs/saltwater-bag-and-size-limits';
export const LIMITS_CHECKED = '2026-11-28';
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
];

export const limitFor = (key: string) => NSW_LIMITS.find(l => l.key === key);

export function limitText(l: Limit): string {
  const length = l.legalLengthCm == null
    ? 'No legal length'
    : `Legal length ${l.maxLengthCm ? `${l.legalLengthCm}–${l.maxLengthCm}` : l.legalLengthCm} cm`;
  const bag = l.dailyBag == null ? 'No bag limit' : `Bag ${l.dailyBag}${l.sharedGroup ? ' (shared, in total)' : ''}`;
  return [length, bag, ...(l.possession ? [`${l.possession} in possession`] : [])].join(' · ');
}

/** True once the copied limits are over ~6 months old. */
export function limitsStale(now: Date, checked: string = LIMITS_CHECKED): boolean {
  return now.getTime() - Date.parse(`${checked}T00:00:00+10:00`) > STALE_DAYS * 86_400_000;
}
