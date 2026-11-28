import { decodeFish, monthsOf } from '../shared/fish';
import { speciesByKey } from '../species/catalogue';
import { MonthStrip, monthList } from '../species/MonthStrip';

export interface FishRecordedProps {
  fish?: string;
  /** Shown under the heading when the list comes from a nearby spot rather than this place. */
  from?: string;
  onOpenCard(key: string): void;
}

export function FishRecorded({ fish, from, onOpenCard }: FishRecordedProps) {
  const rows = decodeFish(fish).filter(f => speciesByKey[f.key]);
  return (
    <section className="fish" aria-labelledby="fish-h">
      <h3 id="fish-h">Fish recorded here</h3>
      {rows.length === 0 ? <p className="note">No records nearby</p> : (
        <>
          <p className="note">Recorded here (sightings and surveys), not a forecast</p>
          {from && <p className="note">{from}</p>}
          <ul className="fish-list">
            {rows.map(f => {
              const s = speciesByKey[f.key];
              const months = monthsOf(f.months);
              return (
                <li key={f.key}>
                  {s.hasCard
                    ? <button type="button" className="fish-name" onClick={() => onOpenCard(s.key)}>{s.name}</button>
                    : <span className="fish-name">{s.name}</span>}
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
