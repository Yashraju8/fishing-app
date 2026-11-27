import { SPOT_LABEL } from '../shared/labels';
import type { RecentEntry } from './recent';

export function RecentList({ entries, onPick, onClose }: { entries: RecentEntry[]; onPick(e: RecentEntry): void; onClose(): void }) {
  return (
    <aside className="sheet" aria-label="Recent spots">
      <header className="sheet-head">
        <h2>Recent spots</h2>
        <button type="button" className="close" onClick={onClose}>Close</button>
      </header>
      <div className="sheet-body">
        {entries.length === 0 && <p className="note">Spots you open are saved here so they work without signal.</p>}
        <ul className="recent">
          {entries.map(e => {
            const name = e.place.kind === 'spot' ? e.place.spot.name || SPOT_LABEL[e.place.spot.type] : 'Selected point';
            return (
              <li key={e.savedAt}>
                <button type="button" onClick={() => onPick(e)}>{name}</button>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
