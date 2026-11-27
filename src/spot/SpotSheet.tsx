import { useCallback, useEffect, useState, type ReactElement } from 'react';
import type { Conditions } from '../conditions/types';
import { SPOT_LABEL } from '../shared/labels';
import type { SelectedPlace } from '../shared/types';
import { ConditionsPanel } from './ConditionsPanel';
import { ZoneBanner } from './ZoneBanner';

export interface SpotSheetProps {
  place: SelectedPlace;
  loadConditions(lat: number, lon: number): Promise<Conditions>;
  saved?: { conditions: Conditions; savedAt: number };
  updated?: string;
  onClose(): void;
}

type Load = { state: 'loading' } | { state: 'ok'; c: Conditions } | { state: 'error' };

const coords = (lat: number, lon: number) => `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

export function SpotSheet({ place, loadConditions, updated, onClose }: SpotSheetProps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });

  const fetchIt = useCallback(() => {
    let live = true;
    setLoad({ state: 'loading' });
    loadConditions(place.lat, place.lon)
      .then(c => live && setLoad({ state: 'ok', c }))
      .catch(() => live && setLoad({ state: 'error' }));
    return () => { live = false; };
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
    if (s.nearNoTake) banners.push(<ZoneBanner key="near" status="no-take" near name={s.nearNoTake} source="nsw-dpi" updated={updated} />);
  } else if (place.zone) {
    banners.push(<ZoneBanner key="in" status={place.zone.status} name={place.zone.name} source={place.zone.source} updated={updated} />);
  }

  let access: string | null = null;
  if (place.kind === 'spot') {
    const parts = [
      place.spot.parkingM != null && `Parking ${place.spot.parkingM} m`,
      place.spot.toiletsM != null && `Toilets ${place.spot.toiletsM} m`,
    ].filter(Boolean);
    access = parts.length ? parts.join(' · ') : 'No parking or toilets mapped nearby';
  }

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
        {load.state === 'loading' && <p className="note">Loading conditions…</p>}
        {load.state === 'error' && (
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
