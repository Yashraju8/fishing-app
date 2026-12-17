// Builds near.json (Phase 6 "Records near you") from fish.json: ALA records since 2000, summed into 0.05° cells.
// Usage: tsx pipeline/build-near.ts fish.json near.json
import { readFileSync, writeFileSync } from 'node:fs';
import { cellKey, nearbyCounts, NEAR_STEP, type NearFile } from '../src/species/nearCells';
import { parseCell, type Grid } from './fish-index';

export function buildNear(grids: Record<string, Grid>): NearFile {
  const species = Object.keys(grids);
  const sums = new Map<string, Map<number, number>>();
  species.forEach((key, si) => {
    for (const [label, months] of grids[key]) {
      const p = parseCell(label);
      const total = months.reduce((a, b) => a + b, 0);
      if (!p || total <= 0) continue;
      const k = cellKey(p[0], p[1]);
      let cell = sums.get(k);
      if (!cell) sums.set(k, (cell = new Map()));
      cell.set(si, (cell.get(si) ?? 0) + total);
    }
  });
  const cells: Record<string, number[]> = {};
  for (const [k, cell] of sums) cells[k] = [...cell].sort((a, b) => a[0] - b[0]).flat();
  return { v: 1, step: NEAR_STEP, species, cells };
}

if (process.argv[1]?.endsWith('build-near.ts')) {
  const [fishPath, outPath] = process.argv.slice(2);
  const raw: Record<string, [string, number[]][]> = JSON.parse(readFileSync(fishPath, 'utf8'));
  const near = buildNear(Object.fromEntries(Object.entries(raw).map(([k, cells]) => [k, new Map(cells)])));
  writeFileSync(outPath, JSON.stringify(near));
  const lilli = nearbyCounts(near, -34.0735, 151.153);
  console.log(`near.json: ${Object.keys(near.cells).length} cells, ${near.species.length} fish · Lilli Pilli bream within 10 km: ${lilli.get('ybream') ?? 0}`);
  if (!lilli.get('ybream')) { console.error('No bream records within 10 km of Lilli Pilli — refusing to publish'); process.exit(1); }
}
