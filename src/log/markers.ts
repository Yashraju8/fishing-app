import type { FeatureCollection, Point } from 'geojson';
import { personalBests } from './records';
import { visible } from './store';
import { samePlace } from './trips';
import type { LogData, Place } from './types';

export interface CatchMarker { name: string; fish: number; pb: boolean }

/** One map marker per place Yash has fished: how many fish he caught there, and whether a PB came from there. */
export function catchMarkers(d: LogData): FeatureCollection<Point, CatchMarker> {
  const v = visible(d);
  const pbTrips = new Set([...personalBests(v).values()].map(c => c.tripId));
  const groups: { place: Place; name: string; latest: number; tripIds: Set<string> }[] = [];
  for (const t of [...v.trips].sort((a, b) => a.start - b.start)) {
    let g = groups.find(x => samePlace(x.place, t.place));
    if (!g) groups.push(g = { place: t.place, name: t.place.name, latest: t.start, tripIds: new Set() });
    g.tripIds.add(t.id);
    if (t.start >= g.latest) { g.latest = t.start; g.name = t.place.name; }
  }
  return {
    type: 'FeatureCollection',
    features: groups.map(g => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [g.place.lon, g.place.lat] },
      properties: {
        name: g.name,
        fish: v.catches.filter(c => g.tripIds.has(c.tripId)).length,
        pb: [...g.tripIds].some(id => pbTrips.has(id)),
      },
    })),
  };
}
