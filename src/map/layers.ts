import type { CircleLayerSpecification, FillLayerSpecification, LineLayerSpecification, RasterSourceSpecification, SymbolLayerSpecification } from 'maplibre-gl';
import type { ZoneProps, ZoneStatus } from '../shared/types';

export const STREET_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export const ZONE_COLOUR = { 'no-take': '#d7263d', restricted: '#f4a259', 'allowed-with-rules': '#3a86ff' } as const;

const zoneColour = ['match', ['get', 'status'],
  'no-take', ZONE_COLOUR['no-take'],
  'restricted', ZONE_COLOUR.restricted,
  'allowed-with-rules', ZONE_COLOUR['allowed-with-rules'],
  ZONE_COLOUR.restricted] as any;

export function zoneLayers(): (FillLayerSpecification | LineLayerSpecification)[] {
  return [
    {
      id: 'zones-fill', type: 'fill', source: 'zones', 'source-layer': 'zones',
      paint: {
        'fill-color': zoneColour,
        'fill-opacity': ['match', ['get', 'status'], 'no-take', 0.35, 'restricted', 0.3, 0.15] as any,
      },
    },
    { id: 'zones-line', type: 'line', source: 'zones', 'source-layer': 'zones', paint: { 'line-color': zoneColour, 'line-width': 1.5 } },
  ];
}

/** Your catches (Phase 4): a blue dot per place you've fished, gold-edged where a PB came from, with the fish count. */
export function myCatchesLayers(): [CircleLayerSpecification, SymbolLayerSpecification] {
  return [
    {
      id: 'my-catches', type: 'circle', source: 'my-catches',
      paint: {
        'circle-radius': 10, 'circle-color': '#35c3f0',
        'circle-stroke-color': ['case', ['get', 'pb'], '#f2b84b', '#ffffff'] as any,
        'circle-stroke-width': ['case', ['get', 'pb'], 3, 1.5] as any,
      },
    },
    {
      id: 'my-catches-count', type: 'symbol', source: 'my-catches',
      layout: { 'text-field': ['to-string', ['get', 'fish']] as any, 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-allow-overlap': true },
      paint: { 'text-color': '#07111c' },
    },
  ];
}

export function spotLayer(): CircleLayerSpecification {
  return {
    id: 'spots', type: 'circle', source: 'spots', 'source-layer': 'spots',
    paint: {
      'circle-radius': ['step', ['zoom'], 4, 12, 6] as any,
      'circle-color': ['match', ['get', 'type'],
        'jetty', '#0077b6', 'breakwall', '#6c757d', 'beach', '#e9c46a',
        'boat_ramp', '#2a9d8f', 'lake', '#4361ee', 'fishing_spot', '#e76f51', '#0077b6'] as any,
      'circle-stroke-color': ['case', ['==', ['get', 'zone'], 'no-take'], '#d7263d', '#ffffff'] as any,
      'circle-stroke-width': ['case', ['==', ['get', 'zone'], 'no-take'], 3, 1.5] as any,
    },
  };
}

export function satelliteSource(key: string): RasterSourceSpecification & { tiles: string[] } {
  return {
    type: 'raster', tileSize: 256, maxzoom: 19,
    tiles: [`https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${key}`],
    attribution: 'Esri, Maxar, Earthstar Geographics',
  };
}

export function depthSource(): RasterSourceSpecification & { tiles: string[] } {
  return {
    type: 'raster', tileSize: 256,
    tiles: ['https://services.ga.gov.au/gis/services/Bathymetry_Topography/MapServer/WMSServer?service=WMS&request=GetMap&version=1.3.0&layers=Australian_Bathymetry_and_Topography&styles=&crs=EPSG:3857&bbox={bbox-epsg-3857}&width=256&height=256&format=image/png&transparent=true'],
    attribution: 'Depth: © Geoscience Australia (CC BY 4.0)',
  };
}

const RANK: Record<ZoneStatus, number> = { none: 0, 'allowed-with-rules': 1, restricted: 2, 'no-take': 3 };

/** Of the zones under a point, the one that restricts fishing most. */
export function worstZoneHit(features: { properties: unknown }[]): ZoneProps | null {
  let best: ZoneProps | null = null;
  for (const f of features) {
    const p = f.properties as ZoneProps;
    if (!best || RANK[p.status] > RANK[best.status]) best = p;
  }
  return best;
}
