import { useCallback, useEffect, useMemo, useRef, useState, type UIEvent } from 'react';
import type { Map as MlMap } from 'maplibre-gl';
import { ARCGIS_KEY } from './config';
import { fetchConditions } from './conditions/openMeteo';
import { MapControls } from './map/MapControls';
import { MapView } from './map/MapView';
import { browserPosition, initialView } from './map/initialView';
import type { SelectedPlace } from './shared/types';
import { SpotSheet } from './spot/SpotSheet';
import { findSaved, loadRecent, type RecentEntry } from './offline/recent';
import { RecentList } from './offline/RecentList';
import { useOnline } from './offline/useOnline';
import { fetchMeta, readCachedMeta } from './offline/meta';
import { CardScreen } from './species/CardScreen';
import { GuidesScreen, type Where } from './guides/GuidesScreen';
import { takeOrigin, trackTaps } from './ui/grow';
import { useNear } from './species/nearby';
import { ForecastSheet } from './forecast/ForecastSheet';
import { scrollDirection, TabBar, type Tab } from './shell/TabBar';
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
  const [cardOrigin, setCardOrigin] = useState<Element | null>(null);
  useEffect(() => trackTaps(), []);
  /** Opens a fish guide, growing out of whatever was just tapped. */
  const openCard = useCallback((key: string) => { setCardOrigin(takeOrigin()); setCard(key); }, []);
  const [tab, setTab] = useState<Tab>('map');
  // The tab bar tucks its labels away while a page scrolls down (Phase 6.1).
  const [compactTabs, setCompactTabs] = useState(false);
  const lastScroll = useRef(new WeakMap<Element, number>());
  const onPageScroll = (e: UIEvent<HTMLElement>) => {
    const page = e.currentTarget, y = page.scrollTop;
    const prev = lastScroll.current.get(page) ?? 0;
    setCompactTabs(c => scrollDirection(prev, y, c));
    lastScroll.current.set(page, y);
  };
  const [you, setYou] = useState<{ lat: number; lon: number } | undefined>();
  const [mapCentre, setMapCentre] = useState<{ lat: number; lon: number } | null>(null);
  const near = useNear();
  const [forecast, setForecast] = useState<{ c: Conditions; fishKeys: string[] } | null>(null);

  useEffect(() => {
    fetchMeta().then(m => m?.builtAt && setUpdated(m.builtAt));
  }, []);
  const [toast, setToast] = useState<string | null>(null);
  const [recentOpen, setRecentOpen] = useState<RecentEntry[] | null>(null);
  const [logFishAt, setLogFishAt] = useState<Place | null>(null);
  const log = useLog();
  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 4000);
  };
  const mapRef = useRef<MlMap | null>(null);
  const locateRef = useRef<() => void>(() => {});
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
  /** Guides counts fish near you, or near the map's centre as it was when the tab opened. */
  const openTab = (t: Tab) => {
    const c = t === 'guides' ? mapRef.current?.getCenter() : undefined;
    if (c) setMapCentre({ lat: c.lat, lon: c.lng });
    setCompactTabs(false);
    setTab(t);
  };
  const where: Where | null = you ? { ...you, from: 'you' } : mapCentre ? { ...mapCentre, from: 'map' } : null;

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
      <MapView basemap={basemap} showDepth={showDepth} onSelect={setSelected} onReady={onReady} catches={markers}
        onLocateReady={f => { locateRef.current = f; }} />
      <div className="map-title" aria-hidden="true">
        <span className="map-title-main">Spots</span>
        <span className="map-title-sub">Pan to a spot and check it</span>
      </div>
      <MapControls
        basemap={basemap} showDepth={showDepth} satelliteAvailable={Boolean(ARCGIS_KEY)}
        onBasemap={setBasemap} onDepth={setShowDepth}
        onRecent={() => { setTab('map'); setSelected(null); setRecentOpen(loadRecent()); }}
        onLocate={() => locateRef.current()}
      />
      {toast && <div className="toast" role="status">{toast}</div>}
      {!online && <div className="offline" role="status">No signal. Showing saved info.</div>}
      {/* The map's own sheets hide while another tab is showing, and come back as they were. */}
      <div className="map-layer" hidden={tab !== 'map'}>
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
            onOpenCard={openCard}
            you={you}
            onOpenForecast={(c, fishKeys) => setForecast({ c, fishKeys })}
            onOpenGuides={() => openTab('guides')}
            onClose={() => { setSelected(null); setForecast(null); }}
          />
        )}
        {forecast && selected && (
          <ForecastSheet c={forecast.c} fishKeys={forecast.fishKeys} onOpenCard={openCard} onClose={() => setForecast(null)} />
        )}
      </div>
      <section className="tab-page guides-page" aria-label="Guides" hidden={tab !== 'guides'} onScroll={onPageScroll}>
        <GuidesScreen onOpenCard={openCard} where={where} near={near} />
      </section>
      <div className="tab-page log-page-wrap" hidden={tab !== 'log'} onScroll={onPageScroll}>
        <LogScreen onOpenCard={openCard} onLogFish={logFish} />
      </div>
      <TabBar tab={tab} onTab={openTab} compact={compactTabs} />
      {logFishAt && <LogFishSheet place={logFishAt} onClose={() => setLogFishAt(null)} />}
      {card && <CardScreen key={card} speciesKey={card} origin={cardOrigin} onClose={() => setCard(null)} />}
    </main>
  );
}
