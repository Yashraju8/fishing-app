export interface BasemapSwitcherProps {
  basemap: 'street' | 'satellite';
  showDepth: boolean;
  satelliteAvailable: boolean;
  onBasemap(b: 'street' | 'satellite'): void;
  onDepth(show: boolean): void;
}

export function BasemapSwitcher({ basemap, showDepth, satelliteAvailable, onBasemap, onDepth }: BasemapSwitcherProps) {
  return (
    <div className="switcher" role="group" aria-label="Map layers">
      <button type="button" aria-pressed={basemap === 'street'} onClick={() => onBasemap('street')}>Map</button>
      <button type="button" aria-pressed={basemap === 'satellite'} disabled={!satelliteAvailable} onClick={() => onBasemap('satellite')}>
        Satellite
      </button>
      <button type="button" aria-pressed={showDepth} onClick={() => onDepth(!showDepth)}>Depth</button>
    </div>
  );
}
