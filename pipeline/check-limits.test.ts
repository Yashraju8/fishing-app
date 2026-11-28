import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { limitsHash, normaliseLimitsPage } from './check-limits';

const page = (body: string) => `<html><head><script>track(${Math.random()})</script></head><body><nav>Menu</nav>
<h2>Finfish bag and size limits</h2>${body}<p>Was this page helpful?</p><footer>© ${new Date().getFullYear()}</footer></body></html>`;

it('keeps only the limits tables, as plain text', () => {
  expect(normaliseLimitsPage(page('<table><tr><td>Sand Whiting</td><td>27&nbsp;cm</td></tr></table>')))
    .toBe('Finfish bag and size limits Sand Whiting 27 cm');
});
it('hash ignores whitespace, scripts and page chrome', () => {
  expect(limitsHash(page('<p>Whiting 27 cm</p>'))).toBe(limitsHash(page('\n<p> Whiting   27 cm </p>')));
});
it('hash changes when a limit changes', () => {
  expect(limitsHash(page('<p>Whiting 27 cm</p>'))).not.toBe(limitsHash(page('<p>Whiting 28 cm</p>')));
});
it('stored hash matches the stored page text', () => {
  const text = readFileSync('pipeline/fixtures/limits-page.txt', 'utf8').trim();
  expect(createHash('sha256').update(text).digest('hex')).toBe(readFileSync('pipeline/data/nsw-limits.sha256', 'utf8').trim());
});
