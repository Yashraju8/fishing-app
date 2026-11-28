import { Photo } from '../photos/Photo';
import { decodeFish, monthsOf } from '../shared/fish';
import { cardByKey, inSeason } from '../species/cards';
import { speciesByKey } from '../species/catalogue';
import { MonthStrip, monthList } from '../species/MonthStrip';

export interface FishRecordedProps {
  fish?: string;
  /** Shown under the heading when the list comes from a nearby spot rather than this place. */
  from?: string;
  /** This month (1–12) at the spot, for IN SEASON badges. */
  month?: number;
  onOpenCard(key: string): void;
}

const records = (n: number) => `${n.toLocaleString('en-AU')} ${n === 1 ? 'record' : 'records'}`;

/** Photo cards for the fish recorded near a spot, most records first. */
export function FishRecorded({ fish, from, month, onOpenCard }: FishRecordedProps) {
  const rows = decodeFish(fish).filter(f => speciesByKey[f.key]);
  return (
    <section className="fish" aria-labelledby="fish-h">
      <h3 id="fish-h" className="sec-title">Fish recorded here</h3>
      {rows.length === 0 ? <p className="note pad">No records nearby</p> : (
        <>
          <p className="note pad">Recorded here (sightings and surveys), not a forecast</p>
          {from && <p className="note pad">{from}</p>}
          <ul className="carousel fish-cards">
            {rows.map(f => {
              const s = speciesByKey[f.key];
              const months = monthsOf(f.months);
              const card = cardByKey[s.key];
              return (
                <li key={f.key} className="fish-card" data-testid={`fish-${f.key}`}>
                  <Photo subject={s.key} name={s.name} size="card" />
                  {s.hasCard
                    ? <button type="button" className="fish-name linklike" onClick={() => onOpenCard(s.key)}>{s.name}</button>
                    : <span className="fish-name">{s.name}</span>}
                  <small>{records(f.count)}</small>
                  {card && month && inSeason(card, month) && <span className="badge">IN SEASON</span>}
                  <MonthStrip months={months} label={`Recorded in ${monthList(months)}`} />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
