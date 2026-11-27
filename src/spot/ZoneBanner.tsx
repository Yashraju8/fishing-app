import type { ZoneSource, ZoneStatus } from '../shared/types';

const NSW_RULES = 'https://www.dpi.nsw.gov.au/fishing/marine-protected-areas';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface ZoneBannerProps {
  status: Exclude<ZoneStatus, 'none'>;
  name: string;
  source?: ZoneSource;
  near?: boolean;
  updated?: string; // ISO date the zone map was built
}

function monthYear(iso: string): string | null {
  const m = /^(\d{4})-(\d{2})/.exec(iso);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : null;
}

export function ZoneBanner({ status, name, source, near, updated }: ZoneBannerProps) {
  let text: string;
  let tone: 'red' | 'amber' | 'blue';
  if (near) {
    text = `Close to a no-take area (${name}). Check the boundary before you cast.`;
    tone = 'amber';
  } else if (status === 'no-take') {
    text = `No fishing here. ${name} is a no-take area.`;
    tone = 'red';
  } else if (status === 'restricted') {
    text = `Restricted area: ${name}. Some fishing is banned here. Check the rules.`;
    tone = 'amber';
  } else {
    text = `Inside ${name}. Fishing is allowed, but marine park rules apply.`;
    tone = 'blue';
  }
  const updatedText = updated ? monthYear(updated) : null;
  return (
    <div className={`zone-banner zone-${tone}`} role={tone === 'red' ? 'alert' : undefined}>
      <p className="zone-text">{text}</p>
      {source === 'capad' && <p className="zone-note">From national data. Confirm on your state fisheries website.</p>}
      {source === 'nsw-dpi' && <a href={NSW_RULES} target="_blank" rel="noreferrer">Official NSW rules</a>}
      {updatedText && <p className="zone-note">Zone map updated {updatedText}</p>}
    </div>
  );
}
