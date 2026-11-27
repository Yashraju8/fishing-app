import { useEffect, useRef } from 'react';
import { addProtocol, GeolocateControl, Map as MlMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ARCGIS_KEY, DATA_URL, SYDNEY } from '../config';
import type { SelectedPlace, SpotProps } from '../shared/types';
import { depthSource, satelliteSource, spotLayer, STREET_STYLE, worstZoneHit, zoneLayers } from './layers';

setWorkerUrl(workerUrl);
const protocol = new Protocol();
addProtocol('pmtiles', protocol.tile);

export interface MapViewProps {
  basemap: 'street' | 'satellite';
  showDepth: boolean;
  onSelect(place: SelectedPlace): void;
  onReady(map: MlMap): void;
}

function setVisible(map: MlMap, id: string, visible: boolean) {
  if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
}

export function MapView({ basemap, showDepth, onSelect, onReady }: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const map = new MlMap({
      container: container.current!,
      style: STREET_STYLE,
      center: [SYDNEY.lon, SYDNEY.lat],
      zoom: SYDNEY.zoom,
      attributionControl: { compact: true, customAttribution: ['Weather: Open-Meteo.com (CC BY 4.0)', 'Zones: NSW DPI, CAPAD 2024 (CC BY 4.0)'] },
    });
    mapRef.current = map;
    map.addControl(new GeolocateControl({ trackUserLocation: false, positionOptions: { enableHighAccuracy: true } }), 'top-right');

    map.on('load', () => {
      if (ARCGIS_KEY) {
        map.addSource('satellite', satelliteSource(ARCGIS_KEY));
        map.addLayer({ id: 'satellite', type: 'raster', source: 'satellite', layout: { visibility: 'none' } });
      }
      map.addSource('depth', depthSource());
      map.addLayer({ id: 'depth', type: 'raster', source: 'depth', paint: { 'raster-opacity': 0.6 }, layout: { visibility: 'none' } });
      map.addSource('zones', { type: 'vector', url: `pmtiles://${DATA_URL}zones.pmtiles` });
      map.addSource('spots', { type: 'vector', url: `pmtiles://${DATA_URL}spots.pmtiles` });
      for (const layer of zoneLayers()) map.addLayer(layer);
      map.addLayer(spotLayer());
      onReady(map);
    });

    map.on('click', 'spots', e => {
      const f = e.features?.[0];
      if (!f || f.geometry.type !== 'Point') return;
      const [lon, lat] = f.geometry.coordinates;
      onSelectRef.current({ kind: 'spot', lon, lat, spot: f.properties as SpotProps });
    });

    return () => map.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      setVisible(map, 'satellite', basemap === 'satellite');
      setVisible(map, 'depth', showDepth);
    };
    if (map.isStyleLoaded()) apply();
    else map.once('load', apply);
  }, [basemap, showDepth]);

  const checkHere = () => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    const hits = map.getLayer('zones-fill') ? map.queryRenderedFeatures(map.project(c), { layers: ['zones-fill'] }) : [];
    onSelectRef.current({ kind: 'point', lon: c.lng, lat: c.lat, zone: worstZoneHit(hits) });
  };

  return (
    <div className="map-wrap">
      <div ref={container} className="map" />
      <div className="crosshair" aria-hidden="true" />
      <button type="button" className="check-here" onClick={checkHere}>Check here</button>
    </div>
  );
}
