import { useEffect, useRef, useState } from 'react';

export interface MapControlsProps {
  basemap: 'street' | 'satellite';
  showDepth: boolean;
  satelliteAvailable: boolean;
  onBasemap(b: 'street' | 'satellite'): void;
  onDepth(show: boolean): void;
  onRecent(): void;
  onLocate(): void;
}

const icon = (d: React.ReactNode) => (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);

/** The map's buttons down the right: Layers (a menu that grows from it), Recent spots and My location. */
export function MapControls({ basemap, showDepth, satelliteAvailable, onBasemap, onDepth, onRecent, onLocate }: MapControlsProps) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const pick = (b: 'street' | 'satellite') => { onBasemap(b); setOpen(false); };
  return (
    <div className="map-controls" ref={wrap}>
      <div className="layers">
        <button type="button" className="map-btn" aria-label="Map layers" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(o => !o)}>
          {icon(<><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 13l9 5 9-5" /></>)}
        </button>
        {open && (
          <div className="layers-menu" role="menu" aria-label="Map layers">
            <button type="button" role="menuitemradio" aria-checked={basemap === 'street'} onClick={() => pick('street')}>Map</button>
            <button type="button" role="menuitemradio" aria-checked={basemap === 'satellite'} aria-disabled={!satelliteAvailable}
              onClick={() => { if (satelliteAvailable) pick('satellite'); }}>Satellite</button>
            <button type="button" role="menuitemcheckbox" aria-checked={showDepth} onClick={() => { onDepth(!showDepth); setOpen(false); }}>Depth</button>
          </div>
        )}
      </div>
      <button type="button" className="map-btn" aria-label="Recent spots" onClick={onRecent}>
        {icon(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>)}
      </button>
      <button type="button" className="map-btn locate" aria-label="Show my location" onClick={onLocate}>
        {icon(<path d="M3 11l18-8-8 18-2-8z" />)}
      </button>
    </div>
  );
}

/** The card at the bottom of the map: check the place under the crosshair. */
export function CheckHereCard({ onCheck }: { onCheck(): void }) {
  return (
    <div className="check-card">
      <div className="check-text">
        <span className="check-title">Under the crosshair</span>
        <span className="check-sub">Zone, fish, tides and weather</span>
      </div>
      <button type="button" className="check-here" onClick={onCheck}>Check here</button>
    </div>
  );
}
