import credits from './credits.json';
import gridCredits from './grid-credits.json';

export interface Photo { src: string; credit: string; licence: string; sourceUrl: string }

const CREDITS = credits as Record<string, { credit: string; licence: string; sourceUrl: string }>;

/** The bundled photo for a fish (SPECIES key) or bait (BAITS key), if one passed the licence and eye checks. */
export function photoFor(key: string): Photo | undefined {
  const c = CREDITS[key];
  return c ? { src: `${import.meta.env?.BASE_URL ?? "/"}photos/${key}.webp`, ...c } : undefined;
}

export const allPhotos = (): [string, Photo][] => Object.keys(CREDITS).map(k => [k, photoFor(k)!]);

type Credit = { credit: string; licence: string; sourceUrl: string };
const GRID = gridCredits as Record<string, Credit>;

/** Grid pictures are cut out of the photo, which is a change the licence asks us to say. */
export function gridCredit(c: Credit): Credit {
  return { ...c, credit: `${c.credit} (background removed)` };
}

/** The Phase 6 fish grid picture: a cut-out of a freely licensed photo, transparent around the fish. */
export function gridPhotoFor(key: string): Photo | undefined {
  const c = GRID[key];
  return c ? { src: `${import.meta.env?.BASE_URL ?? "/"}photos/grid/${key}.webp`, ...gridCredit(c) } : undefined;
}

export const allGridPhotos = (): [string, Photo][] => Object.keys(GRID).map(k => [k, gridPhotoFor(k)!]);
