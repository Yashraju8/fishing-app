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

/** Spots (Phase 6): a cyan diamond, red-edged in a no-take zone; drawn from the 'spot-diamond' images MapView adds. */
export function spotLayer(): SymbolLayerSpecification {
  return {
    id: 'spots', type: 'symbol', source: 'spots', 'source-layer': 'spots',
    layout: {
      'icon-image': ['case', ['==', ['get', 'zone'], 'no-take'], 'spot-diamond-red', 'spot-diamond'] as any,
      'icon-size': ['interpolate', ['linear'], ['zoom'], 10, 0.6, 14, 1] as any,
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  };
}

const NT = {
  base: '#0d1823', water: '#0a2236', land: '#111d29', building: '#15222f',
  road: '#1f2f42', major: '#2a3b50', label: '#8fa1b5', halo: '#07111c',
};

/** Phase 6 "night tide" base map: the paint changes that turn the OpenFreeMap liberty style dark navy. */
export function nightTidePaint(layer: { id: string; type: string; 'source-layer'?: string }): [prop: string, value: string][] {
  const name = `${layer.id} ${layer['source-layer'] ?? ''}`;
  const water = /water|ocean|river|lake/.test(name);
  switch (layer.type) {
    case 'background': return [['background-color', NT.base]];
    case 'fill':
      if (water) return [['fill-color', NT.water]];
      if (/building/.test(name)) return [['fill-color', NT.building]];
      return [['fill-color', NT.land]];
    case 'line':
      if (water) return [['line-color', NT.water]];
      if (/boundary|admin/.test(name)) return [['line-color', NT.major]];
      if (/motorway|trunk|primary/.test(name)) return [['line-color', NT.major]];
      if (/road|highway|bridge|tunnel|street|path|rail/.test(name)) return [['line-color', NT.road]];
      return [];
    case 'fill-extrusion': return [['fill-extrusion-color', NT.building]];
    case 'symbol': return [['text-color', NT.label], ['text-halo-color', NT.halo]];
    default: return [];
  }
}

/** A diamond pin: `fill` square turned 45°, 2 px `edge` outline, transparent outside. RGBA pixels for map.addImage. */
export function diamondIcon(size: number, fill = '#35c3f0', edge = '#07111c', edgeWidth = 2): { width: number; height: number; data: Uint8ClampedArray } {
  const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const f = rgb(fill), e = rgb(edge);
  const data = new Uint8ClampedArray(size * size * 4);
  const c = (size - 1) / 2, r = size / 2 - 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.abs(x - c) + Math.abs(y - c);
    if (d > r) continue;
    const col = d > r - edgeWidth - 0.5 ? e : f;
    data.set([...col, 255], (y * size + x) * 4);
  }
  return { width: size, height: size, data };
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
