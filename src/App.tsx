import { useCallback, useEffect, useState } from 'react';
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

const loadConditions = (lat: number, lon: number) => fetchConditions(lat, lon);

export default function App() {
  const [basemap, setBasemap] = useState<'street' | 'satellite'>('street');
  const [showDepth, setShowDepth] = useState(false);
  const [selected, setSelected] = useState<SelectedPlace | null>(null);
  const [updated, setUpdated] = useState<string | undefined>(() => readCachedMeta()?.builtAt);
  const [card, setCard] = useState<string | null>(null);
  const [startOpen, setStartOpen] = useState(false);

  useEffect(() => {
    fetchMeta().then(m => m?.builtAt && setUpdated(m.builtAt));
  }, []);
  const [toast, setToast] = useState<string | null>(null);
  const [recentOpen, setRecentOpen] = useState<RecentEntry[] | null>(null);
  const online = useOnline();

  const onReady = useCallback((map: MlMap) => {
    initialView(browserPosition).then(v => {
      map.jumpTo({ center: [v.lon, v.lat], zoom: v.zoom });
      if (v.message) {
        setToast(v.message);
        setTimeout(() => setToast(null), 4000);
      }
    });
  }, []);

  return (
    <main className="app">
      <h1 className="visually-hidden">Fishing spots</h1>
      <MapView basemap={basemap} showDepth={showDepth} onSelect={setSelected} onReady={onReady} />
      <BasemapSwitcher
        basemap={basemap} showDepth={showDepth} satelliteAvailable={Boolean(ARCGIS_KEY)}
        onBasemap={setBasemap} onDepth={setShowDepth}
      />
      {toast && <div className="toast" role="status">{toast}</div>}
      <button type="button" className="recent-button" onClick={() => { setSelected(null); setStartOpen(false); setRecentOpen(loadRecent()); }}>Recent</button>
      <button type="button" className="start-button" onClick={() => { setRecentOpen(null); setStartOpen(true); }}>Getting started</button>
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
          onClose={() => setSelected(null)}
        />
      )}
      {startOpen && <StartScreen onOpenCard={setCard} onClose={() => setStartOpen(false)} />}
      {card && <CardScreen speciesKey={card} onClose={() => setCard(null)} />}
    </main>
  );
}
