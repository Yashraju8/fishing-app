// Step 2 of the photo flow (step 1 is pipeline/photos.ts on GitHub Actions).
//   npx tsx pipeline/pick-photos.ts sheets <candidates-dir> <sheets-dir>
//     → numbered contact sheets, 6 subjects each, to check every candidate by eye
//   npx tsx pipeline/pick-photos.ts write <candidates-dir> [key ...]
//     → reads pipeline/photo-picks.json ({ key: n } — every pick checked by eye on the sheets), writes public/photos/<key>.webp (640 px) and src/photos/credits.json
//       With keys, only those photos are rewritten and their credits merged into the existing credits.json.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';

interface Candidate { n: number; title: string; sourceUrl: string; credit: string; licence: string }
const TILE = 300, LABEL = 28;

async function sheets(dir: string, outDir: string) {
  const all: Record<string, Candidate[]> = JSON.parse(readFileSync(join(dir, 'candidates.json'), 'utf8'));
  mkdirSync(outDir, { recursive: true });
  const keys = Object.keys(all);
  for (let s = 0; s * 6 < keys.length; s++) {
    const group = keys.slice(s * 6, s * 6 + 6);
    const cols = Math.max(6, ...group.map(k => all[k].length)), rows = group.length; // Commons + iNaturalist: up to 12 a row
    const layers: OverlayOptions[] = [];
    for (const [r, key] of group.entries()) {
      layers.push({ input: label(`${key}`, TILE * cols, LABEL), top: r * (TILE + LABEL), left: 0 });
      for (const c of all[key]) {
        const img = await sharp(join(dir, `${key}-${c.n}.jpg`)).resize(TILE - 6, TILE - 6, { fit: 'contain', background: '#222' }).toBuffer();
        layers.push({ input: img, top: r * (TILE + LABEL) + LABEL + 3, left: (c.n - 1) * TILE + 3 });
        layers.push({ input: label(String(c.n), 40, LABEL), top: r * (TILE + LABEL) + LABEL + 3, left: (c.n - 1) * TILE + 3 });
      }
    }
    await sharp({ create: { width: TILE * cols, height: rows * (TILE + LABEL), channels: 3, background: '#111' } })
      .composite(layers).jpeg({ quality: 80 }).toFile(join(outDir, `sheet-${s + 1}.jpg`));
    console.log(`sheet-${s + 1}: ${group.join(', ')}`);
  }
}

function label(text: string, width: number, height: number): Buffer {
  return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">`
    + `<rect width="100%" height="100%" fill="#000" opacity="0.75"/>`
    + `<text x="6" y="${height - 8}" font-family="sans-serif" font-size="20" fill="#fff">${text}</text></svg>`);
}

async function write(dir: string, only: string[]) {
  const all: Record<string, Candidate[]> = JSON.parse(readFileSync(join(dir, 'candidates.json'), 'utf8'));
  // { key: n } or { key: { n, credit, turn } }: credit when the file's own credit line is unusable or must say what changed;
  // turn (degrees clockwise) when a portrait photo is turned to fit the wide hero.
  const picks: Record<string, number | { n: number; credit?: string; turn?: number }> = JSON.parse(readFileSync('pipeline/photo-picks.json', 'utf8'));
  mkdirSync('public/photos', { recursive: true });
  const credits: Record<string, { credit: string; licence: string; sourceUrl: string }> =
    only.length ? JSON.parse(readFileSync('src/photos/credits.json', 'utf8')) : {};
  let total = 0;
  for (const [key, pick] of Object.entries(picks).sort()) {
    if (only.length && !only.includes(key)) continue;
    const n = typeof pick === 'number' ? pick : pick.n;
    const c = all[key]?.find(x => x.n === n);
    if (!c) throw new Error(`No candidate ${key}-${n}`);
    const turn = typeof pick === 'object' ? pick.turn ?? 0 : 0;
    const info = await sharp(join(dir, `${key}-${n}.jpg`)).rotate().rotate(turn).resize({ width: 640, withoutEnlargement: true })
      .webp({ quality: 70 }).toFile(join('public/photos', `${key}.webp`));
    total += info.size;
    credits[key] = { credit: (typeof pick === 'object' && pick.credit) || c.credit, licence: c.licence, sourceUrl: c.sourceUrl };
  }
  const sorted = Object.fromEntries(Object.entries(credits).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync('src/photos/credits.json', JSON.stringify(sorted, null, 2) + '\n');
  console.log(`${Object.keys(credits).length} photos, ${(total / 1024 / 1024).toFixed(2)} MB`);
}

const [cmd, a, b, ...rest] = process.argv.slice(2);
if (cmd === 'sheets') await sheets(a, b);
else if (cmd === 'write') await write(a, [b, ...rest].filter(Boolean));
else console.log('usage: pick-photos.ts sheets <dir> <out> | write <dir>');
