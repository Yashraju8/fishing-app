import { useCallback, useState } from 'react';
import type { Map as MlMap } from 'maplibre-gl';
import { ARCGIS_KEY } from './config';
import { BasemapSwitcher } from './map/BasemapSwitcher';
import { MapView } from './map/MapView';
import { browserPosition, initialView } from './map/initialView';
import type { SelectedPlace } from './shared/types';

export default function App() {
  const [basemap, setBasemap] = useState<'street' | 'satellite'>('street');
  const [showDepth, setShowDepth] = useState(false);
  const [, setSelected] = useState<SelectedPlace | null>(null);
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
    </main>
  );
}
