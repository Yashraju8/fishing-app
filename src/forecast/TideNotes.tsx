import type { Conditions } from '../conditions/types';

/** The Phase 1 tide caveats, unchanged in wording. */
export function TideNotes({ c }: { c: Conditions }) {
  if (!c.seaPoint) return null;
  return (
    <div className="chart-notes">
      <p className="note">Modelled tide, not for navigation</p>
      <p className="note">Heights are from average sea level, so they read lower than printed tide tables.</p>
      {c.tideCorrection && (
        <p className="note">{`Times moved ${c.tideCorrection.offsetMin} min later for ${c.tideCorrection.name}, to match published Port Hacking tide times.`}</p>
      )}
      {c.seaPoint.distanceKm >= 1 && <p className="note">{`Tide and swell from open water ${c.seaPoint.distanceKm} km away`}</p>}
    </div>
  );
}
