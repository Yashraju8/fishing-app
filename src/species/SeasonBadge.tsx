import { cardByKey, inSeason } from './cards';
import { seasonNow } from './limits';

/** SEASON RULES while a fish's season rule is in force (never IN SEASON then); otherwise IN SEASON in its best months. */
export function SeasonBadge({ speciesKey, month, now }: { speciesKey: string; month?: number; now: number }) {
  if (seasonNow(speciesKey, now)) return <span className="badge warn">SEASON RULES</span>;
  const card = cardByKey[speciesKey];
  return card && month && inSeason(card, month) ? <span className="badge">IN SEASON</span> : null;
}
