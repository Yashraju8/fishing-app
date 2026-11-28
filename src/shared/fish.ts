/** One fish recorded near a spot: which months had records (bit 0 = Jan) and how many records in total. */
export interface FishRecord { key: string; months: number; count: number }

/** Compact form stored on each spot in the map tiles: "ybream.4095.37|dflat.3591.12". */
export function encodeFish(list: FishRecord[]): string {
  return list.map(f => `${f.key}.${f.months}.${f.count}`).join('|');
}

export function decodeFish(s: string | undefined): FishRecord[] {
  if (!s) return [];
  const out: FishRecord[] = [];
  for (const part of s.split('|')) {
    const m = /^([a-z]{2,10})\.(\d+)\.(\d+)$/.exec(part);
    if (m) out.push({ key: m[1], months: Number(m[2]), count: Number(m[3]) });
  }
  return out;
}

export function monthsOf(mask: number): number[] {
  const out: number[] = [];
  for (let m = 1; m <= 12; m++) if (mask & (1 << (m - 1))) out.push(m);
  return out;
}
