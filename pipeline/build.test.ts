import { runBuildSpots } from './build-spots';
import { runBuildZones } from './build-zones';

it('build-spots writes only classified spots with ids', async () => {
  const out = await runBuildSpots('pipeline/fixtures/osm-sample.geojsonseq', 'pipeline/fixtures/zones-sample.geojson');
  expect(out.map(f => f.properties.type).sort()).toEqual(['jetty', 'jetty', 'jetty']);
  expect(out.every(f => /^[nwr]\d+$/.test(f.properties.id))).toBe(true);
  expect(out.every(f => f.geometry.type === 'Point')).toBe(true);
  expect(out.find(f => f.properties.id === 'n1001')!.properties.zone).toBe('no-take');
  expect(out.find(f => f.properties.id === 'w2003')!.properties.name).toBeUndefined();
});
it('build-zones keeps NSW from DPI and other states from CAPAD', () => {
  const fc = runBuildZones('pipeline/fixtures/nsw-sample.geojson', 'pipeline/fixtures/capad-sample.geojson');
  expect(fc.features.map(f => [f.properties.name, f.properties.source, f.properties.status])).toEqual([
    ['Shiprock Aquatic Reserve', 'nsw-dpi', 'no-take'],
    ['Moreton Bay', 'capad', 'no-take'],
  ]);
});

it('build-spots adds the fish string', async () => {
  const out = await runBuildSpots('pipeline/fixtures/osm-sample.geojsonseq', 'pipeline/fixtures/zones-sample.geojson', 'pipeline/fixtures/fish-sample.json');
  expect(out.find(f => f.properties.id === 'w2002')!.properties.fish).toMatch(/^ybream\.\d+\.\d+/);
});
it('build-spots without a fish file adds no fish', async () => {
  const out = await runBuildSpots('pipeline/fixtures/osm-sample.geojsonseq', 'pipeline/fixtures/zones-sample.geojson');
  expect(out.every(f => f.properties.fish === undefined)).toBe(true);
});
