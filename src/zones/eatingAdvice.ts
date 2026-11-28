// Official eating-advice areas, as hand-drawn polygons [lon, lat]. Drawn over the
// Sydney spot points (which trace the shorelines), generous over land and tight
// where an ocean beach is close (Manly, The Gap, Little Bay, Bate Bay).
//  - west / east: NSW Food Authority advice for Sydney Harbour, split at the
//    Harbour Bridge meridian (151.2108°E). Covers Port Jackson, the Parramatta
//    and Lane Cove rivers, and Middle Harbour to Roseville Bridge.
//  - georges / botany: NSW EPA PFAS advice. Georges River from the Rabaul Rd
//    boat ramp to Tom Ugly's Bridge (Table 1); Botany Bay and the Georges River
//    downstream of the bridge (Table 2). The Woronora River is not included.

export type EatingArea = 'west' | 'east' | 'georges' | 'botany';
type Ring = [number, number][];

const BRIDGE = 151.2108;

export const EATING_AREAS: { area: EatingArea; ring: Ring }[] = [
  {
    area: 'west',
    ring: [
      [BRIDGE, -33.833], [151.2, -33.832], [151.185, -33.828], [151.175, -33.825], [151.168, -33.815],
      [151.16, -33.793], [151.15, -33.784], [151.14, -33.788], [151.142, -33.81], [151.135, -33.825],
      [151.115, -33.824], [151.095, -33.815], [151.07, -33.813], [151.04, -33.812], [151.015, -33.806],
      [150.995, -33.806], [150.995, -33.838], [151.035, -33.838], [151.06, -33.848], [151.075, -33.858],
      [151.1, -33.86], [151.13, -33.868], [151.155, -33.879], [151.19, -33.88], [BRIDGE, -33.88],
    ],
  },
  {
    area: 'east',
    ring: [
      [BRIDGE, -33.836], [151.232, -33.833], [151.252, -33.833], [151.248, -33.824], [151.217, -33.8215],
      [151.215, -33.804], [151.212, -33.792], [151.201, -33.77], [151.207, -33.768], [151.226, -33.779],
      [151.228, -33.773], [151.236, -33.774], [151.239, -33.78], [151.242, -33.793], [151.247, -33.799],
      [151.258, -33.796], [151.27, -33.795], [151.286, -33.7955], [151.287, -33.799], [151.289, -33.803],
      [151.293, -33.808], [151.3, -33.8205], [151.289, -33.8335], [151.285, -33.842], [151.281, -33.85],
      [151.276, -33.872], [151.265, -33.876], [151.228, -33.879], [151.22, -33.876], [BRIDGE, -33.88],
    ],
  },
  {
    area: 'georges',
    ring: [
      [150.965, -33.912], [150.985, -33.912], [150.985, -33.95], [151.005, -33.958], [151.035, -33.965],
      [151.04, -33.953], [151.048, -33.953], [151.05, -33.975], [151.07, -33.98], [151.09, -33.982],
      [151.105, -33.99], [151.114, -33.999], [151.1128, -34.009], [151.09, -34.008], [151.07, -34.006],
      [151.045, -34.005], [151.025, -33.995], [151.0, -33.987], [150.975, -33.97], [150.96, -33.945],
      [150.96, -33.92],
    ],
  },
  {
    area: 'botany',
    ring: [
      [151.114, -33.999], [151.117, -33.985], [151.125, -33.978], [151.14, -33.98], [151.15, -33.965],
      [151.153, -33.948], [151.165, -33.948], [151.195, -33.952], [151.225, -33.97], [151.238, -33.98],
      [151.244, -33.99], [151.25, -34.0], [151.232, -34.007], [151.2, -34.012], [151.18, -34.025],
      [151.165, -34.035], [151.145, -34.042], [151.13, -34.03], [151.11, -34.025], [151.108, -34.012],
      [151.1128, -34.009],
    ],
  },
];

/** Ray casting: is (lon, lat) inside the ring? */
function inside(lon: number, lat: number, ring: Ring): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

export function eatingAdvice(lat: number, lon: number): EatingArea | null {
  return EATING_AREAS.find(a => inside(lon, lat, a.ring))?.area ?? null;
}
