import { createPortal } from 'react-dom';
import { speciesByKey } from '../species/catalogue';
import { baitByKey, type BaitKey } from './baits';
import { allPhotos } from './photos';

const nameOf = (key: string) => speciesByKey[key]?.name ?? baitByKey[key as BaitKey]?.name ?? key;

/** Every bundled photo with its author, licence and source page. */
export function CreditsScreen({ onClose }: { onClose(): void }) {
  const photos = allPhotos().sort((a, b) => nameOf(a[0]).localeCompare(nameOf(b[0])));
  // Drawn at app level so it covers the screen from inside a scrolling tab page.
  return createPortal(
    <aside className="sheet credits-sheet" aria-label="Photo credits">
      <header className="sheet-head">
        <h2>Photo credits</h2>
        <button type="button" className="close" onClick={onClose}>Close</button>
      </header>
      <div className="sheet-body">
        <p className="note">Photos from Wikimedia Commons and iNaturalist, used under the licence shown. Tap one to see its source page.</p>
        <ul className="credits" aria-label="Photo credits">
          {photos.map(([key, p]) => (
            <li key={key}>
              <a href={p.sourceUrl} target="_blank" rel="noreferrer">
                <strong>{nameOf(key)}</strong>
                <span>{`${p.credit} · ${p.licence}`}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </aside>,
    document.querySelector('.app') ?? document.body,
  );
}
