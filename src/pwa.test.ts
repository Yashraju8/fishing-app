import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const config = readFileSync(resolve(__dirname, '../vite.config.ts'), 'utf8');

it('fonts are precached', () => {
  expect(/globPatterns: \[[^\]]*woff2/.test(config)).toBe(true);
});
it('near.json is cached and refreshed in the background', () => {
  expect(/near\\\.json\/[^}]*StaleWhileRevalidate[^}]*cacheName: 'near'/s.test(config)).toBe(true);
});
it('grid pictures are precached', () => {
  expect(/globPatterns: \[[^\]]*photos\/grid\/\*\.webp/.test(config)).toBe(true);
});
