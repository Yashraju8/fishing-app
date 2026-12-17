import type { ReactNode } from 'react';

export type Tab = 'map' | 'guides' | 'log';

const ICONS: Record<Tab, ReactNode> = {
  map: <><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z" /><path d="M9 4v14M15 6v14" /></>,
  guides: <><path d="M3 12c3-5 8-6 12-4l5-3-1 7 1 7-5-3c-4 2-9 1-12-4z" /><circle cx="9" cy="11" r="1" fill="currentColor" /></>,
  log: <><path d="M5 4h11l3 3v13H5z" /><path d="M9 10h6M9 14h6" /></>,
};
const LABELS: Record<Tab, string> = { map: 'Map', guides: 'Guides', log: 'Log' };

/**
 * Whether the tab bar should be compact after a page scrolled from `prev` to `now`: tucked away after 4 px down
 * past the first 40 px, back after 4 px up or near the top, else as it was.
 */
export function scrollDirection(prev: number, now: number, compact: boolean): boolean {
  if (now < 40) return false;
  if (now - prev > 4) return true;
  if (prev - now > 4) return false;
  return compact;
}

/** The bar along the bottom: Map, Guides and Log. Compact (labels tucked away) while a page scrolls down. */
export function TabBar({ tab, onTab, compact = false }: { tab: Tab; onTab(t: Tab): void; compact?: boolean }) {
  return (
    <nav className={compact ? 'tab-bar compact' : 'tab-bar'} aria-label="Main">
      {(Object.keys(LABELS) as Tab[]).map(t => (
        <button key={t} type="button" aria-current={t === tab ? 'page' : undefined} className={t === tab ? 'on' : undefined} onClick={() => onTab(t)}>
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICONS[t]}</svg>
          <span className="tab-label">{LABELS[t]}</span>
        </button>
      ))}
    </nav>
  );
}
