import { depthSource, satelliteSource, spotLayer, worstZoneHit, zoneLayers } from './layers';

it('zone fill colour maps each status', () => {
  const fill = zoneLayers().find(l => l.id === 'zones-fill')!;
  const paint = JSON.stringify(fill.paint);
  expect(paint).toContain('#d7263d');
  expect(paint).toContain('#f4a259');
  expect(paint).toContain('#3a86ff');
});
it('no-take spots get a red stroke', () => {
  expect(JSON.stringify(spotLayer().paint)).toMatch(/no-take.*#d7263d/);
});
it('spot layer reads the spots source layer', () => {
  expect(spotLayer()).toMatchObject({ id: 'spots', source: 'spots', 'source-layer': 'spots', type: 'circle' });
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
