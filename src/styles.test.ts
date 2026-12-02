import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// The app draws under the iPhone status bar (viewport-fit=cover), so anything tappable near the top
// must be pushed below env(safe-area-inset-top), or iOS swallows the tap.
const css = readFileSync(resolve(__dirname, 'styles.css'), 'utf8').replace(/\s+/g, ' ');
const rule = (selector: string) => {
  const m = new RegExp(`(?:^|}|\\*/)\\s*${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css);
  return m?.[1] ?? '';
};

it('full-height sheets start below the status bar', () => {
  const r = rule('.start-sheet, .card-sheet, .forecast-sheet, .credits-sheet, .log-sheet, .log-fish-sheet');
  expect(r).toMatch(/top: calc\(env\(safe-area-inset-top\) \+ \d+px\)/);
  expect(r).not.toMatch(/height: 9\d%/);
});
it('the map’s locate button sits below the status bar', () => {
  expect(rule('.maplibregl-ctrl-top-right')).toMatch(/top: env\(safe-area-inset-top\)/);
});
it('a list that opens a log card has no line above its first row', () => {
  expect(rule('.log-card > .fish-rows:first-child')).toMatch(/margin-top: 0/);
  expect(rule('.log-card > .fish-rows:first-child > li:first-child')).toMatch(/border-top: 0/);
});
