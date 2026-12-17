import { useLayoutEffect, useRef } from 'react';
import { BackButton } from '../ui/BackButton';
import { growIn, shrinkOut } from '../ui/grow';
import { useReducedMotion } from '../ui/motion';
import { useCollapsed } from '../ui/useCollapsed';
import { useEdgeSwipe } from '../ui/useEdgeSwipe';
import { baitByKey } from '../photos/baits';
import { useLog } from '../log/LogContext';
import { personalBests } from '../log/records';
import { shortDate } from '../log/format';
import { Photo } from '../photos/Photo';
import { photoFor } from '../photos/photos';
import { CARDS } from './cards';
import { TACKLE, TACKLE_CHECKED, bcfSearchUrl } from './tackle';
import { scientificName, speciesByKey } from './catalogue';
import { bestTimeWord, guideStatus, limitTiles } from './guideFacts';
import { checkedFor, limitFor, limitsStale, limitsUrl, limitText } from './limits';
import { fillSeason, seasonStatus } from './seasons';
import { MONTH_NAMES, MonthBar, monthList } from './MonthStrip';

const FISHSMART = 'https://www.dpi.nsw.gov.au/fishing/recreational/resources/fishsmart-app';

/** "2026-11-28" → "28 Nov 2026". */
export function dayMonthYear(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTH_NAMES[m - 1]} ${y}`;
}

/** Opens a BCF search in Safari; the app shows no product photos or prices. */
function BcfLink({ name, words, label }: { name: string; words: string; label?: string }) {
  return (
    <p className="bcf-row">
      {label && <span className="bcf-label">{label}</span>}
      <a className="bcf-link" href={bcfSearchUrl(words)} target="_blank" rel="noreferrer" aria-label={`See ${name} at BCF`}>See it at BCF</a>
    </p>
  );
}

export interface CardScreenProps { speciesKey: string; onClose(): void; now?: Date; /** What was tapped to open it: the guide grows out of it. */ origin?: Element | null }

export function CardScreen({ speciesKey, onClose, now = new Date(), origin = null }: CardScreenProps) {
  const page = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const closing = useRef(false);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const collapsed = useCollapsed(nameRef);
  useLayoutEffect(() => {
    if (page.current) growIn(page.current, origin, reduced);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, as it opens
  /** Shrinks back into the tile it came from (or fades), then closes — once, however often Back is pressed. */
  const close = async (fromX = 0) => {
    if (closing.current) return;
    closing.current = true;
    if (page.current) await shrinkOut(page.current, origin, reduced, fromX);
    onClose();
  };
  useEdgeSwipe(page, dx => { void close(dx); }, { reduced });
  const card = CARDS.find(c => c.key === speciesKey);
  const tackle = TACKLE[speciesKey];
  const species = speciesByKey[speciesKey];
  const limit = limitFor(speciesKey);
  const log = useLog();
  const pb = personalBests(log.data).get(speciesKey);
  const pbPlace = pb ? log.data.trips.find(t => t.id === pb.tripId)?.place.name ?? 'Unknown place' : '';
  if (!card || !species || !tackle) return null;
  const hasBuyLinks = tackle.lures.length > 0 || tackle.rigs.some(r => r.buy);
  const checkedIso = limit ? checkedFor(limit) : '';
  const checked = checkedIso ? dayMonthYear(checkedIso) : '';
  const season = limit?.season ? seasonStatus(limit.season, now.getTime() / 1000) : null;
  const allYear = card.bestMonths.length === 12;
  const hero = photoFor(card.key);

  const sci = scientificName(card.key);
  const status = guideStatus(card.key, now);
  const tiles = limit ? limitTiles(limit) : null;
  const month = Number(new Intl.DateTimeFormat('en-AU', { month: 'numeric', timeZone: 'Australia/Sydney' }).format(now));

  return (
    <aside ref={page} className="sheet card-sheet guide-d" aria-label={species.name}>
      <header className={collapsed ? 'sheet-head guide-head collapsed' : 'sheet-head guide-head'}>
        <BackButton onClick={() => close()} />
        <span className="head-middle">
          <span className="eyebrow">{limit?.fresh ? 'FRESHWATER GUIDE' : 'SALTWATER GUIDE'}</span>
          <span className="head-title" aria-hidden="true">{species.name}</span>
        </span>
        <span className="head-spacer" aria-hidden="true" />
      </header>
      <div className="sheet-body card">
        <div className="guide-title">
          <h2 ref={nameRef}>{species.name}</h2>
          <div className="guide-sub">
            {sci && <span className="sci">{sci}</span>}
            {status && <span className={`chip chip-${status.tone}`}>{status.text}</span>}
          </div>
        </div>
        <figure className="hero">
          <Photo subject={card.key} name={species.name} size="hero" />
          {hero && (
            <figcaption><a href={hero.sourceUrl} target="_blank" rel="noreferrer">{`Photo: ${hero.credit} · ${hero.licence}`}</a></figcaption>
          )}
        </figure>

        <div className="fact-tiles">
          {tiles && (
            <>
              <div className="fact-tile"><span className="fact-label">LEGAL LENGTH</span><span className="fact-value">{tiles.length}<span className="fact-unit">{tiles.lengthUnit}</span></span></div>
              <div className="fact-tile"><span className="fact-label">BAG</span><span className="fact-value">{tiles.bag}<span className="fact-unit">{tiles.bagNote}</span></span></div>
            </>
          )}
          <div className="fact-tile"><span className="fact-label">BEST TIME</span><span className="fact-value">{bestTimeWord(card)}</span></div>
        </div>

        {limit && (
          <div className="limits season-card">
            <p className="limit-text">{limitText(limit)}</p>
            {limit.season && season && <p className="season">{fillSeason(limit.season.guide, season)}</p>}
            {limit.season && season?.inForce && <p className="season-now">{fillSeason(limit.season.now, season)}</p>}
            {limit.notes && <p className="note">{limit.notes}</p>}
            {limitsStale(now, checkedIso) && <p className="limits-stale" role="alert">NSW limits last checked {checked}, over 6 months ago. Check the official page.</p>}
            <p className="checked"><span>Last checked {checked}</span>{' · '}<a href={limitsUrl(limit)} target="_blank" rel="noreferrer">{limit.fresh ? 'Official NSW freshwater limits' : 'Official NSW limits'}</a></p>
          </div>
        )}
        {limit?.pest && (
          <div role="note" aria-label="Pest fish" className="caution">
            <strong>Pest fish</strong>
            <p>{limit.pest.guide}</p>
          </div>
        )}

        {pb && <p className="pb">{`Your PB: ${pb.lengthCm} cm · ${pbPlace} · ${shortDate(pb.at)}`}</p>}

        <h3>Best months</h3>
        <MonthBar months={card.bestMonths} current={month} label={allYear ? 'Best all year' : `Best in ${monthList(card.bestMonths)}`} />
        <p>{card.bestTides}</p>

        <h3>How to spot it</h3>
        <p>{card.looksLike}</p>
        <div role="note" aria-label="Don’t mix it up" className="mix-up">
          <span className="mix-up-label">DON’T MIX IT UP</span>
          <p>{card.lookalikes}</p>
        </div>

        <h3>Where to find it</h3>
        <p>{card.whereItHolds}</p>
        {card.caution && (
          <div role="note" aria-label="Caution" className="caution">
            <strong>Caution</strong>
            <p>{card.caution}</p>
          </div>
        )}

        <h3>Baits</h3>
        <ul className="bait-tips" aria-label="Baits">
          {tackle.baits.map(b => (
            <li key={b.name} className="bait-tip">
              {b.bait ? <Photo subject={b.bait} name={b.name} size="thumb" /> : <div className="photo photo-thumb photo-ph" aria-hidden="true" />}
              <div>
                <p className="bait-name">{b.name}</p>
                <p><span className="tip-label">Get it</span> {b.where}</p>
                <p><span className="tip-label">Use it</span> {b.how}</p>
              </div>
            </li>
          ))}
        </ul>

        <h3>Rigs</h3>
        <div className="rig-card">
          <h4>Starter rig</h4>
          <p className="rig-when">Uses the Getting started kit, except parts marked extra gear.</p>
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
        </div>
        {tackle.rigs.map(r => (
          <div key={r.name} className="rig-card">
            <h4>{r.name}</h4>
            <p className="rig-when">{r.when}</p>
            <dl className="rig">
              <dt>Line</dt><dd>{r.line}</dd>
              <dt>Leader</dt><dd>{r.leader}</dd>
              <dt>Hook</dt><dd>{r.hook}</dd>
              <dt>Sinker</dt><dd>{r.sinker}</dd>
            </dl>
            {r.buy && <BcfLink name={r.buy.name} words={r.buy.bcf} label={`Ready-made: ${r.buy.name}`} />}
          </div>
        ))}

        <h3>{tackle.lureTitle ?? 'Lures'}</h3>
        {tackle.lureNote && <p className="lure-note">{tackle.lureNote}</p>}
        {tackle.lures.length > 0 && (
          <ul className="lures" aria-label={tackle.lureTitle ?? 'Lures'}>
            {tackle.lures.map(l => (
              <li key={l.name} className="lure">
                <p className="lure-name">{l.name}</p>
                <p className="lure-meta">{[l.type, l.size, l.colour].filter(Boolean).join(' · ')}</p>
                <p>{l.how}</p>
                <BcfLink name={l.name} words={l.bcf} />
              </li>
            ))}
          </ul>
        )}
        {hasBuyLinks && <p className="note">{`${tackle.lures.length ? tackle.lureTitle ?? 'Lures' : 'Gear'} checked ${dayMonthYear(TACKLE_CHECKED)} at BCF. Stock and names change.`}</p>}

        <h3>Sources</h3>
        <ul className="sources">
          {card.sources.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}
        </ul>
        <p className="note">Rules and fish ID on the water: <a href={FISHSMART} target="_blank" rel="noreferrer">FishSmart NSW app</a></p>
      </div>
    </aside>
  );
}
