import credits from './credits.json';

export interface Photo { src: string; credit: string; licence: string; sourceUrl: string }

const CREDITS = credits as Record<string, { credit: string; licence: string; sourceUrl: string }>;

/** The bundled photo for a fish (SPECIES key) or bait (BAITS key), if one passed the licence and eye checks. */
export function photoFor(key: string): Photo | undefined {
  const c = CREDITS[key];
  return c ? { src: `${import.meta.env?.BASE_URL ?? "/"}photos/${key}.webp`, ...c } : undefined;
}

export const allPhotos = (): [string, Photo][] => Object.keys(CREDITS).map(k => [k, photoFor(k)!]);
