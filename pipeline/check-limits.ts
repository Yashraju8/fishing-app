import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const NSW_LIMITS_PAGE = 'https://www.dpi.nsw.gov.au/fishing/recreational/fishing-rules-and-regs/saltwater-bag-and-size-limits';
const START = 'Finfish bag and size limits';
const ENDS = ['Was this page helpful', 'Last updated', 'Share this page', 'Back to top'];

/** The limits tables as plain text: no markup, scripts, menus or footer, single spaces. */
export function normaliseLimitsPage(html: string): string {
  const text = html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&ndash;|&#8211;/g, '–').replace(/&#39;|&rsquo;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  const start = text.indexOf(START);
  if (start < 0) return text;
  let end = text.length;
  for (const marker of ENDS) {
    const i = text.indexOf(marker, start);
    if (i > 0 && i < end) end = i;
  }
  return text.slice(start, end).trim();
}

export function limitsHash(html: string): string {
  return createHash('sha256').update(normaliseLimitsPage(html)).digest('hex');
}

// CLI: `check-limits.ts <flag-out>` writes true/false; `check-limits.ts --print` prints the text and hash.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = process.argv[2];
  let html = '';
  try {
    const res = await fetch(NSW_LIMITS_PAGE, { headers: { 'User-Agent': 'fishing-app data job (personal, non-commercial)' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    html = await res.text();
  } catch (e) {
    console.warn(`Could not fetch the NSW limits page (${e}); not flagging a change.`);
    if (arg && arg !== '--print') writeFileSync(arg, 'false');
    process.exit(0);
  }
  if (arg === '--print') {
    console.log('-----BEGIN LIMITS TEXT-----');
    console.log(normaliseLimitsPage(html));
    console.log('-----END LIMITS TEXT-----');
    console.log('hash', limitsHash(html));
  } else {
    const stored = readFileSync(new URL('./data/nsw-limits.sha256', import.meta.url), 'utf8').trim();
    const changed = limitsHash(html) !== stored;
    console.log(changed ? 'NSW limits page has CHANGED since last check' : 'NSW limits page unchanged');
    writeFileSync(arg ?? 'limits-changed.txt', String(changed));
  }
}
