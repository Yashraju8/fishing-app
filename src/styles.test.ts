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

// Phase 6: Night tide tokens and Reduce Motion.
it('night tide tokens', () => {
  const root = rule(':root');
  for (const t of ['--bg: #07111c', '--card: #101c2a', '--card2: #18263a', '--line: #22344a', '--text: #eef3f8', '--dim: #8fa1b5', '--accent: #35c3f0', '--good: #2ed3a0', '--warn: #f2b84b', '--serif: Fraunces', '--sans: "DM Sans"']) {
    expect(root).toContain(t);
  }
});
it('reduce motion stops animations', () => {
  const m = /@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{([^}]*)\}/.exec(css);
  expect(m?.[1]).toMatch(/animation-duration: 0\.01ms/);
  expect(m?.[1]).toMatch(/transition-duration: 0\.01ms/);
});
it('the crosshair is light, to show on the dark map', () => {
  expect(/\.crosshair \{[^}]*linear-gradient\(#eef3f8, #eef3f8\)/.test(css)).toBe(true);
});
it('the scientific name is a real Fraunces italic, not a slanted bold', () => {
  const main = readFileSync(resolve(__dirname, 'main.tsx'), 'utf8');
  expect(main).toContain("@fontsource/fraunces/latin-400-italic.css");
  expect(rule('.guide-sub .sci')).toContain('font-weight: 400');
});
it('the one primary button on a screen is cyan', () => {
  expect(rule('.btns .primary')).toContain('background: var(--accent)');
});
it('a swipe row is a full-width block, so its face covers the actions', () => {
  expect(rule('.fish-rows li.swipe-row')).toContain('display: block');
  expect(rule('.swipe-face')).toContain('width: 100%');
});

// Phase 6 CSS pass.
it('cards use the 16 px corner', () => {
  for (const sel of ['.log-card', '.limits', '.fish-card', '.bait-card']) expect(rule(sel), sel).toMatch(/border-radius: 16px/);
});
it('buttons use 12 px', () => {
  expect(rule('.btns > *')).toMatch(/border-radius: 12px/);
});
it('the one cyan button is cyan on navy', () => {
  expect(rule('.btns .primary')).toMatch(/background: var\(--accent\); color: var\(--bg\)/);
});
it('Don’t mix it up is dashed amber', () => {
  expect(rule('.mix-up')).toContain('border: 1.5px dashed var(--warn)');
});
it('buttons and fields use the app font, not the system one', () => {
  expect(rule('button, input, select, textarea')).toContain('font: inherit');
});
it('old light-theme colours are gone outside the zone banners', () => {
  const outside = css.replace(/\.zone-[a-z]+[^{]*\{[^}]*\}/g, '').replace(/\.eat-red[^{]*\{[^}]*\}/g, '');
  expect(outside).not.toMatch(/#f4a259|#3a86ff/);
  expect(outside).not.toMatch(/background: #fff\b/);
});
it('the Check here card steps aside while a map sheet is open', () => {
  expect(rule('.app:has(.map-layer .sheet) .check-card')).toContain('display: none');
});
it('pages you can swipe back leave sideways drags to the app', () => {
  expect(rule('.guide-d, .guide-d .sheet-body, .start-sheet, .credits-sheet, .credits-sheet .sheet-body')).toContain('touch-action: pan-y');
  expect(rule('.swiping')).toContain('transition: none');
});
