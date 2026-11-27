import { useCallback, useEffect, useState } from 'react';
import type { Map as MlMap } from 'maplibre-gl';
import { ARCGIS_KEY, DATA_URL } from './config';
import { fetchConditions } from './conditions/openMeteo';
import { BasemapSwitcher } from './map/BasemapSwitcher';
import { MapView } from './map/MapView';
import { browserPosition, initialView } from './map/initialView';
import type { SelectedPlace } from './shared/types';
import { SpotSheet } from './spot/SpotSheet';

const loadConditions = (lat: number, lon: number) => fetchConditions(lat, lon);

export default function App() {
  const [basemap, setBasemap] = useState<'street' | 'satellite'>('street');
  const [showDepth, setShowDepth] = useState(false);
  const [selected, setSelected] = useState<SelectedPlace | null>(null);
  const [updated, setUpdated] = useState<string | undefined>();

  useEffect(() => {
    fetch(`${DATA_URL}meta.json`)
      .then(r => (r.ok ? r.json() : null))
      .then(m => m?.builtAt && setUpdated(m.builtAt))
      .catch(() => {});
  }, []);
  const [toast, setToast] = useState<string | null>(null);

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
      {selected && (
        <SpotSheet place={selected} loadConditions={loadConditions} updated={updated} onClose={() => setSelected(null)} />
      )}
    </main>
  );
}
