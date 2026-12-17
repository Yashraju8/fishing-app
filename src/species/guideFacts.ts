import type { Card } from './cards';
import { CARDS } from './cards';
import { limitFor, type Limit } from './limits';
import { seasonStatus } from './seasons';

/** The BEST TIME tile: the card's bite times in a word or two. */
export function bestTimeWord(card: Card): string {
  const t = card.bite.time;
  const dawn = t.includes('dawn-dusk'), night = t.includes('night');
  if (dawn && night) return 'Low light';
  if (dawn) return 'Dawn, dusk';
  if (night) return 'Night';
  return 'Any time';
}

/** The LEGAL LENGTH and BAG tiles. */
export function limitTiles(l: Limit): { length: string; lengthUnit: string; bag: string; bagNote: string } {
  const length = l.legalLengthCm == null ? 'None' : l.maxLengthCm ? `${l.legalLengthCm}–${l.maxLengthCm}` : String(l.legalLengthCm);
  const bag = l.dailyBag == null ? 'No limit' : String(l.dailyBag);
  const bagNote = l.dailyBag == null ? '' : l.sharedGroup ? ' in total' : l.possession ? ` · ${l.possession} held` : '';
  return { length, lengthUnit: l.legalLengthCm == null ? '' : ' cm', bag, bagNote };
}

/** The chip beside the scientific name: season rules for fish that have them, else "in season" in its best months. */
export function guideStatus(key: string, now: Date): { text: 'Open now' | 'SEASON RULES' | 'IN SEASON'; tone: 'good' | 'warn' } | null {
  const season = limitFor(key)?.season;
  if (season) return seasonStatus(season, now.getTime() / 1000).inForce ? { text: 'SEASON RULES', tone: 'warn' } : { text: 'Open now', tone: 'good' };
  const month = Number(new Intl.DateTimeFormat('en-AU', { month: 'numeric', timeZone: 'Australia/Sydney' }).format(now));
  return CARDS.find(c => c.key === key)?.bestMonths.includes(month) ? { text: 'IN SEASON', tone: 'good' } : null;
}
