import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const config = readFileSync(resolve(__dirname, '../vite.config.ts'), 'utf8');

it('fonts are precached', () => {
  expect(/globPatterns: \[[^\]]*woff2/.test(config)).toBe(true);
});
