import { useEffect, useRef } from 'react';
import { addProtocol, GeolocateControl, Map as MlMap, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
import type { FeatureCollection } from 'geojson';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ARCGIS_KEY, DATA_URL, SYDNEY } from '../config';
import type { SelectedPlace, SpotProps } from '../shared/types';
import { depthSource, diamondIcon, myCatchesLayers, nightTidePaint, satelliteSource, spotLayer, STREET_STYLE, worstZoneHit, zoneLayers } from './layers';
import { nearestSpot, pxForKm, type SpotCandidate } from './nearSpot';
import { CheckHereCard } from './MapControls';

setWorkerUrl(workerUrl);
const protocol = new Protocol();
addProtocol('pmtiles', protocol.tile);

export interface MapViewProps {
  basemap: 'street' | 'satellite';
  showDepth: boolean;
  onSelect(place: SelectedPlace): void;
  onReady(map: MlMap): void;
  /** Your catches (Phase 4), as a GeoJSON FeatureCollection from catchMarkers. */
  catches?: FeatureCollection;
  /** Hands over a function that centres the map on the phone (MapLibre's own button is hidden). */
  onLocateReady?(locate: () => void): void;
}

function setVisible(map: MlMap, id: string, visible: boolean) {
  if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
}

const NO_CATCHES: FeatureCollection = { type: 'FeatureCollection', features: [] };

export function MapView({ basemap, showDepth, onSelect, onReady, catches, onLocateReady }: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const catchesRef = useRef(catches);
  catchesRef.current = catches;

  useEffect(() => {
    const map = new MlMap({
      container: container.current!,
      style: STREET_STYLE,
      center: [SYDNEY.lon, SYDNEY.lat],
      zoom: SYDNEY.zoom,
      attributionControl: { compact: true, customAttribution: ['Weather: Open-Meteo.com (CC BY 4.0)', 'Zones: NSW DPI, CAPAD 2024 (CC BY 4.0)'] },
    });
    mapRef.current = map;
    const geolocate = new GeolocateControl({ trackUserLocation: false, positionOptions: { enableHighAccuracy: true } });
    map.addControl(geolocate, 'top-right');
    onLocateReady?.(() => { geolocate.trigger(); });

    map.on('load', () => {
      // Phase 6: recolour the street style "night tide" navy before the app's own layers go on top.
      for (const layer of map.getStyle().layers ?? []) {
        for (const [prop, value] of nightTidePaint(layer as { id: string; type: string; 'source-layer'?: string })) {
          try { map.setPaintProperty(layer.id, prop as any, value); } catch { /* a layer without that paint property */ }
        }
      }
      map.addImage('spot-diamond', diamondIcon(28));
      map.addImage('spot-diamond-red', diamondIcon(28, '#35c3f0', '#d7263d', 4));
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
      map.addSource('my-catches', { type: 'geojson', data: catchesRef.current ?? NO_CATCHES });
      for (const layer of myCatchesLayers()) map.addLayer(layer);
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

  useEffect(() => {
    const src = mapRef.current?.getSource('my-catches') as GeoJSONSource | undefined;
    src?.setData(catches ?? NO_CATCHES);
  }, [catches]);

  const checkHere = () => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    const p = map.project(c);
    const hits = map.getLayer('zones-fill') ? map.queryRenderedFeatures(p, { layers: ['zones-fill'] }) : [];
    // Spots drawn within about 1 km of the crosshair, for "fish recorded here".
    const r = pxForKm(1, c.lat, map.getZoom());
    const box: [[number, number], [number, number]] = [[p.x - r, p.y - r], [p.x + r, p.y + r]];
    const candidates: SpotCandidate[] = (map.getLayer('spots') ? map.queryRenderedFeatures(box, { layers: ['spots'] }) : [])
      .flatMap(f => (f.geometry.type === 'Point'
        ? [{ lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], props: f.properties as SpotProps }]
        : []));
    onSelectRef.current({ kind: 'point', lon: c.lng, lat: c.lat, zone: worstZoneHit(hits), nearSpot: nearestSpot(candidates, c.lng, c.lat) });
  };

  return (
    <div className="map-wrap">
      <div ref={container} className="map" />
      <div className="crosshair" aria-hidden="true" />
      <CheckHereCard onCheck={checkHere} />
    </div>
  );
}
