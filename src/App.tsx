import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Map as MlMap } from 'maplibre-gl';
import { ARCGIS_KEY } from './config';
import { fetchConditions } from './conditions/openMeteo';
import { BasemapSwitcher } from './map/BasemapSwitcher';
import { MapView } from './map/MapView';
import { browserPosition, initialView } from './map/initialView';
import type { SelectedPlace } from './shared/types';
import { SpotSheet } from './spot/SpotSheet';
import { findSaved, loadRecent, type RecentEntry } from './offline/recent';
import { RecentList } from './offline/RecentList';
import { useOnline } from './offline/useOnline';
import { fetchMeta, readCachedMeta } from './offline/meta';
import { CardScreen } from './species/CardScreen';
import { StartScreen } from './start/StartScreen';
import { ForecastSheet } from './forecast/ForecastSheet';
import type { Conditions } from './conditions/types';
import { useLog } from './log/LogContext';
import { LogFishSheet } from './log/LogFishSheet';
import { LogScreen } from './log/LogScreen';
import type { Place } from './log/types';
import { catchMarkers } from './log/markers';
import { placeFromPosition } from './log/trips';
import type { SpotCandidate } from './map/nearSpot';
import type { SpotProps } from './shared/types';

const loadConditions = (lat: number, lon: number) => fetchConditions(lat, lon);

export default function App() {
  const [basemap, setBasemap] = useState<'street' | 'satellite'>('street');
  const [showDepth, setShowDepth] = useState(false);
  const [selected, setSelected] = useState<SelectedPlace | null>(null);
  const [updated, setUpdated] = useState<string | undefined>(() => readCachedMeta()?.builtAt);
  const [card, setCard] = useState<string | null>(null);
  const [startOpen, setStartOpen] = useState<false | 'top' | 'guides'>(false);
  const [you, setYou] = useState<{ lat: number; lon: number } | undefined>();
  const [forecast, setForecast] = useState<{ c: Conditions; fishKeys: string[] } | null>(null);

  useEffect(() => {
    fetchMeta().then(m => m?.builtAt && setUpdated(m.builtAt));
  }, []);
  const [toast, setToast] = useState<string | null>(null);
  const [recentOpen, setRecentOpen] = useState<RecentEntry[] | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [logFishAt, setLogFishAt] = useState<Place | null>(null);
  const log = useLog();
  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 4000);
  };
  const mapRef = useRef<MlMap | null>(null);
  const markers = useMemo(() => catchMarkers(log.data), [log.data]);
  /** Spots in the map's loaded tiles, for naming where the phone is. */
  const loadedSpots = (): SpotCandidate[] => {
    const map = mapRef.current;
    if (!map?.getSource('spots')) return [];
    return map.querySourceFeatures('spots', { sourceLayer: 'spots' }).flatMap(f => (f.geometry.type === 'Point'
      ? [{ lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], props: f.properties as SpotProps }] : []));
  };
  /** From the Log screen: log at the open trip's place, or where the phone is, or ask Yash to choose a spot. */
  const logFish = () => {
    const open = log.openTrip();
    if (open) return setLogFishAt(open.place);
    const ask = () => showToast('Choose your spot on the map, then tap Start fishing.');
    if (!navigator.geolocation) return ask();
    navigator.geolocation.getCurrentPosition(
      p => setLogFishAt(placeFromPosition(p.coords.latitude, p.coords.longitude, loadedSpots())),
      ask,
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };
  const online = useOnline();

  const onReady = useCallback((map: MlMap) => {
    mapRef.current = map;
    initialView(browserPosition).then(v => {
      map.jumpTo({ center: [v.lon, v.lat], zoom: v.zoom });
      if (!v.message) setYou({ lat: v.lat, lon: v.lon });
      if (v.message) {
        setToast(v.message);
        setTimeout(() => setToast(null), 4000);
      }
    });
  }, []);

  return (
    <main className="app">
      <h1 className="visually-hidden">Fishing spots</h1>
      <MapView basemap={basemap} showDepth={showDepth} onSelect={setSelected} onReady={onReady} catches={markers} />
      <BasemapSwitcher
        basemap={basemap} showDepth={showDepth} satelliteAvailable={Boolean(ARCGIS_KEY)}
        onBasemap={setBasemap} onDepth={setShowDepth}
      />
      {toast && <div className="toast" role="status">{toast}</div>}
      <button type="button" className="recent-button" onClick={() => { setSelected(null); setStartOpen(false); setLogOpen(false); setRecentOpen(loadRecent()); }}>Recent</button>
      <button type="button" className="start-button" onClick={() => { setRecentOpen(null); setLogOpen(false); setStartOpen('top'); }}>Getting started</button>
      <button type="button" className="log-button" onClick={() => { setRecentOpen(null); setStartOpen(false); setLogOpen(true); }}>Log</button>
      {!online && <div className="offline" role="status">No signal. Showing saved info.</div>}
      {recentOpen && !selected && (
        <RecentList entries={recentOpen} onClose={() => setRecentOpen(null)} onPick={e => { setRecentOpen(null); setSelected(e.place); }} />
      )}
      {selected && (
        <SpotSheet
          key={`${selected.lat},${selected.lon}`}
          place={selected}
          loadConditions={loadConditions}
          saved={findSaved(selected)}
          updated={updated}
          onOpenCard={setCard}
          you={you}
          onOpenForecast={(c, fishKeys) => setForecast({ c, fishKeys })}
          onOpenGuides={() => setStartOpen('guides')}
          onClose={() => { setSelected(null); setForecast(null); }}
        />
      )}
      {forecast && selected && (
        <ForecastSheet c={forecast.c} fishKeys={forecast.fishKeys} onOpenCard={setCard} onClose={() => setForecast(null)} />
      )}
      {startOpen && <StartScreen startAt={startOpen === 'guides' ? 'guides' : undefined} onOpenCard={setCard} onClose={() => setStartOpen(false)} />}
      {logOpen && <LogScreen onClose={() => setLogOpen(false)} onOpenCard={setCard} onLogFish={logFish} />}
      {logFishAt && <LogFishSheet place={logFishAt} onClose={() => setLogFishAt(null)} />}
      {card && <CardScreen speciesKey={card} onClose={() => setCard(null)} />}
    </main>
  );
}
