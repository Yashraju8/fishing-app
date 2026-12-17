import { useMemo, useRef, useState } from 'react';
import { useCollapsed } from '../ui/useCollapsed';
import { Photo } from '../photos/Photo';
import { gridPhotoFor } from '../photos/photos';
import { SPECIES } from '../species/catalogue';
import { nearbyCounts, type NearFile } from '../species/nearby';
import { StartScreen } from '../start/StartScreen';
import { RollingNumber } from '../ui/RollingNumber';
import { SlidingTabs } from '../ui/SlidingTabs';

export interface Where { lat: number; lon: number; from: 'you' | 'map' }
type View = 'nearby' | 'az';
const VIEWS: readonly { value: View; label: string }[] = [{ value: 'nearby', label: 'Nearby' }, { value: 'az', label: 'A–Z' }];
const RADIUS_KM = 10;

/** The fish's cut-out, or its guide photo when there's no cut-out (or it fails to load). */
function GridPic({ fishKey }: { fishKey: string }) {
  const p = gridPhotoFor(fishKey);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (!p || failed) return <Photo subject={fishKey} name="" size="thumb" />;
  return <img className={loaded ? 'grid-pic' : 'grid-pic shimmer'} src={p.src} alt="" loading="lazy" decoding="async"
    onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />;
}

/** The Guides tab: Getting started, then every fish as a grid — those recorded near you first, or A–Z. */
export function GuidesScreen({ onOpenCard, where, near }: {
  onOpenCard(key: string): void;
  where: Where | null;
  near: { file: NearFile | null; status: 'loading' | 'ready' | 'missing' };
}) {
  const [view, setView] = useState<View>('nearby');
  const [start, setStart] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const collapsed = useCollapsed(title);
  const counts = useMemo(
    () => (near.file && where ? nearbyCounts(near.file, where.lat, where.lon, RADIUS_KM) : null),
    [near.file, where?.lat, where?.lon],
  );
  if (start) return <StartScreen onClose={() => setStart(false)} />;

  const missing = near.status === 'missing' || (near.status === 'ready' && !counts);
  const byName = [...SPECIES].sort((a, b) => a.name.localeCompare(b.name));
  const fish = view === 'az' ? byName
    : counts ? byName.filter(s => (counts.get(s.key) ?? 0) > 0).sort((a, b) => counts.get(b.key)! - counts.get(a.key)!) : [];

  let note: string;
  if (missing) note = 'Records near you aren’t available yet. A–Z lists every fish.';
  else if (view === 'nearby' && near.status === 'ready' && fish.length === 0) note = 'No records within 10 km. Try A–Z or move the map.';
  else note = `Atlas of Living Australia records within ${RADIUS_KM} km of ${where?.from === 'map' ? 'the map’s centre' : 'you'} since 2000`;

  return (
    <section className="page guides-tab" aria-label="Fish guides">
      <div className={collapsed ? 'mini-bar show' : 'mini-bar'} aria-hidden="true"><span>Guides</span></div>
      <header className="page-head"><h2 ref={title}>Guides</h2></header>
      <button type="button" className="start-card" onClick={() => setStart(true)}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h6a2 2 0 012 2v13a2 2 0 00-2-2H4z" /><path d="M20 5h-6a2 2 0 00-2 2v13a2 2 0 012-2h6z" /></svg>
        <span className="start-card-text">
          <span className="start-card-title">Getting started</span>
          <span className="start-card-sub">Starter kit, licence, basics and knots</span>
        </span>
        <svg aria-hidden="true" className="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
      </button>
      <SlidingTabs<View> label="Fish list" options={VIEWS} value={view} onChange={setView} />
      <p className="grid-note">{note}</p>
      {view === 'nearby' && near.status === 'loading' ? (
        <div className="fish-grid" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => <span key={i} className="fish-tile"><span className="grid-pic-box shimmer-block" /></span>)}
        </div>
      ) : (
        <ul className="fish-grid" aria-label="Fish">
          {fish.map(s => {
            const n = counts?.get(s.key) ?? 0;
            const shown = n.toLocaleString('en-AU');
            return (
              <li key={s.key}>
                <button type="button" className="fish-tile" data-grow-origin="" aria-label={s.name} onClick={() => onOpenCard(s.key)}>
                  <span className="grid-pic-box"><GridPic fishKey={s.key} /></span>
                  <span className="fish-tile-name">{s.name}</span>
                  {counts && <span className="fish-tile-count"><RollingNumber value={shown} label={`${shown} records`} /></span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
