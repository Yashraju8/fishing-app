import { baitByKey } from '../photos/baits';
import { useLog } from '../log/LogContext';
import { personalBests } from '../log/records';
import { shortDate } from '../log/format';
import { Photo } from '../photos/Photo';
import { photoFor } from '../photos/photos';
import { CARDS } from './cards';
import { speciesByKey } from './catalogue';
import { checkedFor, limitFor, limitsStale, limitsUrl, limitText } from './limits';
import { fillSeason, seasonStatus } from './seasons';
import { MONTH_NAMES, MonthStrip, monthList } from './MonthStrip';

const FISHSMART = 'https://www.dpi.nsw.gov.au/fishing/recreational/resources/fishsmart-app';

/** "2026-11-28" → "28 Nov 2026". */
export function dayMonthYear(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTH_NAMES[m - 1]} ${y}`;
}

export interface CardScreenProps { speciesKey: string; onClose(): void; now?: Date }

export function CardScreen({ speciesKey, onClose, now = new Date() }: CardScreenProps) {
  const card = CARDS.find(c => c.key === speciesKey);
  const species = speciesByKey[speciesKey];
  const limit = limitFor(speciesKey);
  const log = useLog();
  const pb = personalBests(log.data).get(speciesKey);
  const pbPlace = pb ? log.data.trips.find(t => t.id === pb.tripId)?.place.name ?? 'Unknown place' : '';
  if (!card || !species) return null;
  const checkedIso = limit ? checkedFor(limit) : '';
  const checked = checkedIso ? dayMonthYear(checkedIso) : '';
  const season = limit?.season ? seasonStatus(limit.season, now.getTime() / 1000) : null;
  const allYear = card.bestMonths.length === 12;
  const hero = photoFor(card.key);

  return (
    <aside className="sheet card-sheet" aria-label={species.name}>
      <header className="sheet-head">
        <button type="button" className="back" aria-label="Back" onClick={onClose}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <h2>{species.name}</h2>
      </header>
      <div className="sheet-body card">
        <figure className="hero">
          <Photo subject={card.key} name={species.name} size="hero" />
          {hero && (
            <figcaption><a href={hero.sourceUrl} target="_blank" rel="noreferrer">{`Photo: ${hero.credit} · ${hero.licence}`}</a></figcaption>
          )}
        </figure>
        <p>{card.looksLike}</p>
        <p className="note">{card.lookalikes}</p>

        {limit && (
          <div className="limits">
            <p className="limit-text">{limitText(limit)}</p>
            {limit.season && season && <p className="season">{fillSeason(limit.season.guide, season)}</p>}
            {limit.season && season?.inForce && <p className="season-now">{fillSeason(limit.season.now, season)}</p>}
            {limit.notes && <p className="note">{limit.notes}</p>}
            {limitsStale(now, checkedIso) && <p className="limits-stale" role="alert">NSW limits last checked {checked}, over 6 months ago. Check the official page.</p>}
            <p className="note">Last checked {checked}</p>
            <a href={limitsUrl(limit)} target="_blank" rel="noreferrer">{limit.fresh ? 'Official NSW freshwater limits' : 'Official NSW limits'}</a>
          </div>
        )}
        {limit?.pest && (
          <div role="note" aria-label="Pest fish" className="caution">
            <strong>Pest fish</strong>
            <p>{limit.pest.guide}</p>
          </div>
        )}

        {pb && <p className="pb">{`Your PB: ${pb.lengthCm} cm · ${pbPlace} · ${shortDate(pb.at)}`}</p>}

        <h3>Best time</h3>
        <MonthStrip months={card.bestMonths} label={allYear ? 'Best all year' : `Best in ${monthList(card.bestMonths)}`} />
        <p>{card.bestTides}</p>

        <h3>Where to find it</h3>
        <p>{card.whereItHolds}</p>
        {card.caution && (
          <div role="note" aria-label="Caution" className="caution">
            <strong>Caution</strong>
            <p>{card.caution}</p>
          </div>
        )}

        <h3>Bait rig</h3>
        <ul className="carousel bait-cards in-card">
          {card.baits.map(b => (
            <li key={b} className="bait-card"><Photo subject={b} name={baitByKey[b].name} size="card" /><span>{baitByKey[b].name}</span></li>
          ))}
        </ul>
        <dl className="rig">
          {card.outfit && <><dt>Outfit</dt><dd>{card.outfit}</dd></>}
          <dt>Bait</dt><dd>{card.bait.bait}</dd>
          <dt>Hook</dt><dd>{card.bait.hook}</dd>
          <dt>Sinker</dt><dd>{card.bait.sinker}</dd>
          <dt>Leader</dt><dd>{card.bait.leader}</dd>
        </dl>
        <ol className="steps">
          {card.bait.rigSteps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>

        <h3>Try a lure</h3>
        <p><strong>{card.lure.lure}</strong></p>
        <p>{card.lure.how}</p>

        <h3>Sources</h3>
        <ul className="sources">
          {card.sources.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}
        </ul>
        <p className="note">Rules and fish ID on the water: <a href={FISHSMART} target="_blank" rel="noreferrer">FishSmart NSW app</a></p>
      </div>
    </aside>
  );
}
