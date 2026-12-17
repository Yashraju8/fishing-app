import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { allowedLicence } from '../../pipeline/photos';
import { CARDS } from '../species/cards';
import { SPECIES } from '../species/catalogue';
import { BAITS } from './baits';
import credits from './credits.json';
import { Photo } from './Photo';
import { gridCredit, gridPhotoFor, photoFor } from './photos';

const entries = Object.entries(credits as Record<string, { credit: string; licence: string; sourceUrl: string }>);

it('every photo in credits.json has a file, a credit and an allowed licence', () => {
  expect(entries.length).toBeGreaterThan(0);
  for (const [key, c] of entries) {
    expect(existsSync(resolve(__dirname, `../../public/photos/${key}.webp`)), key).toBe(true);
    expect(c.credit, key).toBeTruthy();
    expect(allowedLicence(c.licence), key).toBe(true);
    expect(c.sourceUrl, key).toMatch(/^https:\/\/(commons\.wikimedia\.org|www\.inaturalist\.org)\//);
  }
});
it('every card bait key is a known bait', () => {
  const keys = BAITS.map(b => b.key);
  for (const c of CARDS) {
    expect(c.baits.length, c.key).toBeGreaterThan(0);
    for (const b of c.baits) expect(keys, c.key).toContain(b);
  }
});
it('missing photo falls back to a placeholder', () => {
  render(<Photo subject="nope" name="Mystery fish" size="thumb" />);
  expect(screen.getByText('Mystery fish')).toBeInTheDocument();
  expect(screen.queryByRole('img')).toBeNull();
});
it('a photo has the fish name as alt text', () => {
  const [key] = entries[0];
  render(<Photo subject={key} name="Some fish" size="card" />);
  expect(screen.getByRole('img', { name: 'Some fish' }).getAttribute('src')).toContain(`photos/${key}.webp`);
  expect(photoFor(key)?.licence).toBe(entries[0][1].licence);
});

// Phase 3.1: every fish and every bait has a photo, except fish frames: neither Commons nor iNaturalist
// had a free photo of filleted fish frames (searched 29 Nov 2026), so that bait keeps the placeholder.
const NO_FREE_PHOTO = ['frames'];
it('every fish and bait has a credited photo', () => {
  for (const key of [...SPECIES.map(s => s.key), ...BAITS.map(b => b.key)].filter(k => !NO_FREE_PHOTO.includes(k))) {
    const p = photoFor(key);
    expect(p, key).toBeDefined();
    expect(p!.credit && p!.licence, key).toBeTruthy();
    expect(p!.sourceUrl, key).toMatch(/^https:\/\//);
  }
});
it('photo credits name both photo sources', async () => {
  const { CreditsScreen } = await import('./CreditsScreen');
  render(<CreditsScreen onClose={() => {}} />);
  expect(screen.getByText('Photos from Wikimedia Commons and iNaturalist, used under the licence shown. Tap one to see its source page.')).toBeInTheDocument();
});

// Phase 6: the fish grid uses cut-outs (background removed) of freely licensed photos.
it('gridCredit marks the background as removed', () => {
  expect(gridCredit({ credit: 'Jane Citizen', licence: 'CC BY 4.0', sourceUrl: 'https://x' }).credit).toBe('Jane Citizen (background removed)');
});
it('every fish has a grid picture with a credit', () => {
  for (const s of SPECIES) {
    const p = gridPhotoFor(s.key);
    expect(p, s.key).toBeDefined();
    expect(p!.src, s.key).toContain(`photos/grid/${s.key}.webp`);
    expect(existsSync(resolve(__dirname, `../../public/photos/grid/${s.key}.webp`)), s.key).toBe(true);
    expect(p!.credit, s.key).toMatch(/\(background removed\)$/);
    expect(allowedLicence(p!.licence), s.key).toBe(true);
    expect(p!.sourceUrl, s.key).toMatch(/^https:\/\/(commons\.wikimedia\.org|www\.inaturalist\.org)\//);
  }
});
