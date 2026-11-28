import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { formatTime } from '../conditions/format';
import type { Conditions } from '../conditions/types';
import { saveRecent } from '../offline/recent';
import { useOnline } from '../offline/useOnline';
import { SPOT_LABEL } from '../shared/labels';
import type { SelectedPlace } from '../shared/types';
import { eatingAdvice } from '../zones/eatingAdvice';
import { ConditionsPanel } from './ConditionsPanel';
import { EatingBanner } from './EatingBanner';
import { FishRecorded } from './FishRecorded';
import { ZoneBanner } from './ZoneBanner';

export interface SpotSheetProps {
  place: SelectedPlace;
  loadConditions(lat: number, lon: number): Promise<Conditions>;
  saved?: { conditions: Conditions; savedAt: number };
  updated?: string;
  onOpenCard?(key: string): void;
  onClose(): void;
}

type Load = { state: 'loading' } | { state: 'ok'; c: Conditions } | { state: 'error' };

const coords = (lat: number, lon: number) => `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function savedLabel(savedAtMs: number, offset: number): string {
  const s = Math.floor(savedAtMs / 1000);
  const d = new Date((s + offset) * 1000);
  return `Saved ${formatTime(s, offset)} · ${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

const noop = () => {};

export function SpotSheet({ place, loadConditions, saved, updated, onOpenCard = noop, onClose }: SpotSheetProps) {
  const online = useOnline();
  const [load, setLoad] = useState<Load>({ state: 'loading' });

  const fetchIt = useCallback(() => {
    let live = true;
    setLoad({ state: 'loading' });
    loadConditions(place.lat, place.lon)
      .then(c => {
        if (!live) return;
        setLoad({ state: 'ok', c });
        saveRecent(place, c);
      })
      .catch(() => live && setLoad({ state: 'error' }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.lat, place.lon, loadConditions]);

  useEffect(() => fetchIt(), [fetchIt]);

  let title: string;
  let subtitle: string;
  if (place.kind === 'spot') {
    const label = SPOT_LABEL[place.spot.type] ?? 'Fishing spot';
    title = place.spot.name || label;
    subtitle = place.spot.name ? label : `${label} · ${coords(place.lat, place.lon)}`;
  } else {
    title = 'Selected point';
    subtitle = coords(place.lat, place.lon);
  }

  const banners: ReactElement[] = [];
  if (place.kind === 'spot') {
    const s = place.spot;
    if (s.zone !== 'none') banners.push(<ZoneBanner key="in" status={s.zone} name={s.zoneName ?? 'a protected area'} source={s.zoneSource} updated={updated} />);
    if (s.nearNoTake) banners.push(<ZoneBanner key="near" status="no-take" near name={s.nearNoTake} source={s.nearNoTakeSource} updated={updated} />);
  } else if (place.zone) {
    banners.push(<ZoneBanner key="in" status={place.zone.status} name={place.zone.name} source={place.zone.source} updated={updated} />);
  }
  // Eating advice covers estuary waters, not separate lakes and dams.
  const eat = place.kind === 'spot' && place.spot.type === 'lake' ? null : eatingAdvice(place.lat, place.lon);
  if (eat) banners.push(<EatingBanner key="eat" area={eat} />);

  let access: string | null = null;
  if (place.kind === 'spot') {
    const parts = [
      place.spot.parkingM != null && `Parking ${place.spot.parkingM} m`,
      place.spot.toiletsM != null && `Toilets ${place.spot.toiletsM} m`,
    ].filter(Boolean);
    access = parts.length ? parts.join(' · ') : 'No parking or toilets mapped nearby';
  }

  const near = place.kind === 'point' ? place.nearSpot : null;
  const fish = place.kind === 'spot' ? place.spot.fish : near?.fish;
  const fishFrom = near ? `From the nearest spot, ${near.name || SPOT_LABEL[near.type] || 'a fishing spot'}` : undefined;

  return (
    <aside className="sheet" aria-label={title}>
      <header className="sheet-head">
        <div>
          <h2>{title}</h2>
          <p className="sub">{subtitle}</p>
        </div>
        <button type="button" className="close" onClick={onClose}>Close</button>
      </header>
      <div className="sheet-body">
        {banners}
        {access && <p className="access">{access}</p>}
        <FishRecorded fish={fish} from={fishFrom} onOpenCard={onOpenCard} />
        {load.state === 'loading' && !(saved && !online) && <p className="note">Loading conditions…</p>}
        {load.state !== 'ok' && saved && (load.state === 'error' || !online) && (
          <>
            <p className="saved-label">{savedLabel(saved.savedAt, saved.conditions.utcOffsetSec)}</p>
            <ConditionsPanel c={saved.conditions} />
          </>
        )}
        {load.state === 'error' && !saved && (
          <div className="error">
            <p>Couldn't load conditions. Check your signal and try again.</p>
            <button type="button" onClick={fetchIt}>Retry</button>
          </div>
        )}
        {load.state === 'ok' && <ConditionsPanel c={load.c} />}
      </div>
    </aside>
  );
}
