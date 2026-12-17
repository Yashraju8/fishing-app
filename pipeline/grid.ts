// Phase 6 fish grid pictures: cut-outs (background removed) of freely licensed photos.
//   npx tsx pipeline/grid.ts write <candidates-dir> [key ...]
//     → for each pick in pipeline/grid-picks.json, cuts the fish out with pipeline/cutout.py, writes
//       public/photos/grid/<key>.webp (max 360×200, alpha) and merges src/photos/grid-credits.json.
//       { key: "guide" } cuts the guide photo (public/photos/<key>.webp, credit from src/photos/credits.json);
//       { key: { n, turn?, white?, credit? } } cuts <candidates-dir>/<key>-<n>.jpg (credit from its candidates.json).
//   npx tsx pipeline/grid.ts sheet <out.jpg> [key ...]
//     → a navy contact sheet of the grid pictures, to check every cut-out by eye.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';

/** "guide", or a candidate { n } (or the guide photo with { guide: true }) with optional turn, white-background
 *  method, crop [left, top, right, bottom] in source pixels, and a credit override. */
export type GridPick = 'guide' | ({ turn?: number; white?: boolean; crop?: [number, number, number, number]; credit?: string }
  & ({ n: number; guide?: undefined } | { guide: true; n?: undefined }));
export interface Credit { credit: string; licence: string; sourceUrl: string }
interface Candidate { n: number; sourceUrl: string; credit: string; licence: string }

export const GRID_W = 360, GRID_H = 200;

/** Where a pick's picture comes from, the cutout.py arguments for it, and its credit. */
export function sourceOf(key: string, pick: GridPick, candDir: string, guideCredits: Record<string, Credit>,
  candidates: Record<string, Candidate[]>): { input: string; args: string[]; credit: Credit } {
  const opts: Exclude<GridPick, 'guide'> | Record<string, never> = pick === 'guide' ? {} : pick;
  const args = [
    ...(opts.turn ? ['--turn', String(opts.turn)] : []),
    ...(opts.white ? ['--white'] : []),
    ...(opts.crop ? ['--crop', opts.crop.join(',')] : []),
  ];
  if (pick === 'guide' || pick.guide) {
    const credit = guideCredits[key];
    if (!credit) throw new Error(`${key}: no guide photo credit`);
    return { input: join('public/photos', `${key}.webp`), args, credit: opts.credit ? { ...credit, credit: opts.credit } : credit };
  }
  const c = candidates[key]?.find(x => x.n === pick.n);
  if (!c) throw new Error(`No candidate ${key}-${pick.n}`);
  return { input: join(candDir, `${key}-${pick.n}.jpg`), args, credit: { credit: pick.credit || c.credit, licence: c.licence, sourceUrl: c.sourceUrl } };
}

async function write(candDir: string, only: string[]) {
  const picks: Record<string, GridPick> = JSON.parse(readFileSync('pipeline/grid-picks.json', 'utf8'));
  const guideCredits: Record<string, Credit> = JSON.parse(readFileSync('src/photos/credits.json', 'utf8'));
  const candPath = join(candDir, 'candidates.json');
  const candidates: Record<string, Candidate[]> = existsSync(candPath) ? JSON.parse(readFileSync(candPath, 'utf8')) : {};
  const creditsPath = 'src/photos/grid-credits.json';
  const credits: Record<string, Credit> = only.length && existsSync(creditsPath) ? JSON.parse(readFileSync(creditsPath, 'utf8')) : {};
  mkdirSync('public/photos/grid', { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), 'grid-'));
  let total = 0;
  for (const [key, pick] of Object.entries(picks).sort()) {
    if (only.length && !only.includes(key)) continue;
    const { input, args, credit } = sourceOf(key, pick, candDir, guideCredits, candidates);
    const png = join(tmp, `${key}.png`);
    execFileSync('python3', ['-I', 'pipeline/cutout.py', input, png, ...args], { stdio: 'inherit' });
    const info = await sharp(png).resize(GRID_W, GRID_H, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80, alphaQuality: 90 }).toFile(join('public/photos/grid', `${key}.webp`));
    total += info.size;
    credits[key] = credit;
    console.log(`${key}: ${info.width}×${info.height} ${(info.size / 1024).toFixed(1)} KB`);
  }
  writeFileSync(creditsPath, JSON.stringify(Object.fromEntries(Object.entries(credits).sort()), null, 2) + '\n');
  console.log(`wrote ${(total / 1024).toFixed(0)} KB of grid pictures`);
}

async function sheet(out: string, only: string[]) {
  const picks: Record<string, GridPick> = JSON.parse(readFileSync('pipeline/grid-picks.json', 'utf8'));
  const keys = (only.length ? only : Object.keys(picks)).sort();
  const TW = GRID_W + 20, TH = GRID_H + 44, COLS = 4;
  const layers: OverlayOptions[] = [];
  for (const [i, key] of keys.entries()) {
    const x = (i % COLS) * TW, y = Math.floor(i / COLS) * TH;
    layers.push({ input: Buffer.from(`<svg width="${TW - 8}" height="${TH - 8}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" rx="14" fill="#101c2a"/>`
      + `<text x="12" y="${TH - 18}" font-family="sans-serif" font-size="18" fill="#eef3f8">${key}</text></svg>`), top: y + 4, left: x + 4 });
    const file = join('public/photos/grid', `${key}.webp`);
    if (existsSync(file)) layers.push({ input: await sharp(file).toBuffer(), top: y + 12, left: x + 10 });
  }
  const rows = Math.ceil(keys.length / COLS);
  await sharp({ create: { width: COLS * TW, height: rows * TH, channels: 3, background: '#07111c' } }).composite(layers).jpeg({ quality: 85 }).toFile(out);
  console.log(`sheet: ${out}`);
}

if (process.argv[1]?.endsWith('grid.ts')) {
  const [cmd, a, ...rest] = process.argv.slice(2);
  if (cmd === 'write') await write(a, rest);
  else if (cmd === 'sheet') await sheet(a, rest);
  else { console.error('usage: grid.ts write <candidates-dir> [key ...] | sheet <out.jpg> [key ...]'); process.exit(1); }
}
