import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { allowedLicence } from '../../pipeline/photos';
import { CARDS } from '../species/cards';
import { BAITS } from './baits';
import credits from './credits.json';
import { Photo } from './Photo';
import { photoFor } from './photos';

const entries = Object.entries(credits as Record<string, { credit: string; licence: string; sourceUrl: string }>);

it('every photo in credits.json has a file, a credit and an allowed licence', () => {
  expect(entries.length).toBeGreaterThan(0);
  for (const [key, c] of entries) {
    expect(existsSync(resolve(__dirname, `../../public/photos/${key}.webp`)), key).toBe(true);
    expect(c.credit, key).toBeTruthy();
    expect(allowedLicence(c.licence), key).toBe(true);
    expect(c.sourceUrl, key).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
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
