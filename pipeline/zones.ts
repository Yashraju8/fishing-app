import type { Feature, Geometry } from 'geojson';
import type { ZoneProps, ZoneSource, ZoneStatus } from '../src/shared/types';

const NO_TAKE = /sanctuary|national park zone|marine national park|no[- ]take|green zone|preservation|scientific reference/i;
const RESTRICTED = /restrictions apply|special purpose|aquatic reserve|fish habitat|research|recreational use zone|restricted/i;
const ALLOWED = /general use|habitat protection|multiple use|conservation park|buffer/i;
const NO_TAKE_IUCN = new Set(['IA', 'IB', 'II']);

/**
 * How fishing is treated in a protected-area polygon. Rules run in order; anything not recognised
 * is 'restricted' so the app never reads an unknown zone as open to fishing.
 */
export function zoneStatus(zoneType: string | undefined, iucn: string | undefined): Exclude<ZoneStatus, 'none'> {
  if (zoneType) {
    if (NO_TAKE.test(zoneType)) return 'no-take';
    if (RESTRICTED.test(zoneType)) return 'restricted';
    if (ALLOWED.test(zoneType)) return 'allowed-with-rules';
  }
  if (iucn && NO_TAKE_IUCN.has(iucn.toUpperCase())) return 'no-take';
  return 'restricted';
}

const RANK: Record<ZoneStatus, number> = { none: 0, 'allowed-with-rules': 1, restricted: 2, 'no-take': 3 };

export function worstZone(a: ZoneStatus, b: ZoneStatus): ZoneStatus {
  return RANK[b] > RANK[a] ? b : a;
}

type CapadProps = { NAME?: string | null; TYPE_ABBR?: string | null; ZONE_TYPE?: string | null; IUCN?: string | null };

function displayName(p: CapadProps): string {
  const name = p.NAME?.trim();
  if (!name) return 'Unnamed protected area';
  // NSW DPI names aquatic reserves without the suffix ("Shiprock").
  if (p.TYPE_ABBR === 'AQR' && !/aquatic reserve/i.test(name)) return `${name} Aquatic Reserve`;
  return name;
}

export function toZoneProps(feature: Feature<Geometry | null, CapadProps | null>, source: ZoneSource): ZoneProps {
  const p = feature.properties ?? {};
  return {
    name: displayName(p),
    status: zoneStatus(p.ZONE_TYPE ?? undefined, p.IUCN ?? undefined),
    zoneType: p.ZONE_TYPE ?? '',
    source,
  };
}
