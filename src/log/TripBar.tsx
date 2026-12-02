import { useState } from 'react';
import { formatTime } from '../conditions/format';
import type { SelectedPlace } from '../shared/types';
import { useLog } from './LogContext';
import { LogFishSheet } from './LogFishSheet';
import { placeFromSelected, samePlace, sydneyOffset } from './trips';

/** Start, log and finish a trip from a spot. */
export function TripBar({ place }: { place: SelectedPlace }) {
  const log = useLog();
  const [logging, setLogging] = useState(false);
  if (!log.ready) return null;
  const here = placeFromSelected(place);
  const open = log.openTrip();
  const fishingHere = open && samePlace(open.place, here);
  const count = open ? log.data.catches.filter(c => c.tripId === open.id).length : 0;

  return (
    <div className="trip-bar">
      {fishingHere ? (
        <>
          <p className="note pad">{`Fishing here since ${formatTime(open.start, sydneyOffset(open.start))} · ${count} fish`}</p>
          <div className="btns">
            <button type="button" className="primary" onClick={() => setLogging(true)}>Log a fish</button>
            <button type="button" onClick={() => log.endTrip(open.id)}>Done</button>
          </div>
        </>
      ) : (
        <>
          {open && <p className="note pad">{`You’re fishing at ${open.place.name}. Starting here ends that trip.`}</p>}
          <div className="btns">
            <button type="button" onClick={() => log.startTrip(here)}>Start fishing</button>
            <button type="button" onClick={() => setLogging(true)}>Log a fish</button>
          </div>
        </>
      )}
      {logging && <LogFishSheet place={fishingHere ? open.place : here} onClose={() => setLogging(false)} />}
    </div>
  );
}
