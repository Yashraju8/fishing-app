import { depthSource, diamondIcon, nightTidePaint, satelliteSource, spotLayer, worstZoneHit, zoneLayers } from './layers';

it('zone fill colour maps each status', () => {
  const fill = zoneLayers().find(l => l.id === 'zones-fill')!;
  const paint = JSON.stringify(fill.paint);
  expect(paint).toContain('#d7263d');
  expect(paint).toContain('#f4a259');
  expect(paint).toContain('#3a86ff');
});
it('no-take spots get the red diamond', () => {
  expect(JSON.stringify(spotLayer().layout)).toMatch(/no-take.*spot-diamond-red/);
});
it('spot layer reads the spots source layer', () => {
  expect(spotLayer()).toMatchObject({ id: 'spots', source: 'spots', 'source-layer': 'spots', type: 'symbol' });
});
it('satellite source carries the key', () => {
  expect(satelliteSource('abc').tiles[0]).toContain('token=abc');
});
it('depth source asks GA for web mercator PNG tiles', () => {
  const url = depthSource().tiles[0];
  expect(url).toContain('layers=Australian_Bathymetry_and_Topography');
  expect(url).toContain('crs=EPSG:3857');
  expect(url).toContain('{bbox-epsg-3857}');
});
it('worstZoneHit picks the no-take zone among overlaps', () => {
  const hit = worstZoneHit([
    { properties: { name: 'Park', status: 'allowed-with-rules', zoneType: 'General Use Zone', source: 'nsw-dpi' } },
    { properties: { name: 'Sanctuary', status: 'no-take', zoneType: 'Sanctuary Zone', source: 'nsw-dpi' } },
  ]);
  expect(hit?.name).toBe('Sanctuary');
  expect(worstZoneHit([])).toBeNull();
});

// Phase 4: your catches.
it('my catches layers read the my-catches source with a gold stroke for PB places', async () => {
  const { myCatchesLayers } = await import('./layers');
  const [circle, count] = myCatchesLayers();
  expect(circle).toMatchObject({ id: 'my-catches', type: 'circle', source: 'my-catches' });
  expect(JSON.stringify(circle.paint)).toMatch(/pb.*#f2b84b/);
  expect(count).toMatchObject({ id: 'my-catches-count', type: 'symbol', source: 'my-catches' });
  expect(JSON.stringify(count.layout)).toContain('fish');
});

// Phase 6: the dark navy map and diamond spots.
it('nightTidePaint recolours the base map', () => {
  expect(nightTidePaint({ id: 'background', type: 'background' })).toEqual([['background-color', '#0d1823']]);
  expect(nightTidePaint({ id: 'water', type: 'fill', 'source-layer': 'water' })).toEqual([['fill-color', '#0a2236']]);
  expect(nightTidePaint({ id: 'landcover_wood', type: 'fill' })).toEqual([['fill-color', '#111d29']]);
  expect(nightTidePaint({ id: 'building', type: 'fill', 'source-layer': 'building' })).toEqual([['fill-color', '#15222f']]);
  expect(nightTidePaint({ id: 'waterway_river', type: 'line', 'source-layer': 'waterway' })).toEqual([['line-color', '#0a2236']]);
  expect(nightTidePaint({ id: 'road_motorway', type: 'line' })).toEqual([['line-color', '#2a3b50']]);
  expect(nightTidePaint({ id: 'road_minor', type: 'line' })).toEqual([['line-color', '#1f2f42']]);
  expect(nightTidePaint({ id: 'boundary_state', type: 'line' })).toEqual([['line-color', '#2a3b50']]);
  expect(nightTidePaint({ id: 'label_city', type: 'symbol' })).toEqual([['text-color', '#8fa1b5'], ['text-halo-color', '#07111c']]);
  expect(nightTidePaint({ id: 'hillshade', type: 'hillshade' })).toEqual([]);
});
it('diamondIcon draws a cyan diamond with a navy edge', () => {
  const d = diamondIcon(28);
  expect([d.width, d.height]).toEqual([28, 28]);
  const px = (x: number, y: number) => [...d.data.slice((y * 28 + x) * 4, (y * 28 + x) * 4 + 4)];
  expect(px(14, 14)).toEqual([53, 195, 240, 255]);
  expect(px(0, 0)[3]).toBe(0);
  expect(px(27, 27)[3]).toBe(0);
});
it('spots are diamonds that always show', () => {
  const l = spotLayer();
  expect(JSON.stringify(l.layout)).toContain('spot-diamond');
  expect(l.layout?.['icon-allow-overlap']).toBe(true);
});
it('nightTidePaint darkens 3D buildings too', () => {
  expect(nightTidePaint({ id: 'building-3d', type: 'fill-extrusion', 'source-layer': 'building' })).toEqual([['fill-extrusion-color', '#15222f']]);
});
