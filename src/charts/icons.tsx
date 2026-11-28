export type IconKind = 'clear' | 'partly' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'showers' | 'storm';

/** WMO weather code (Open-Meteo) → one of our own icons. */
export function weatherIcon(code: number): IconKind {
  if (code <= 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code >= 80 && code <= 86) return 'showers';
  if (code >= 95) return 'storm';
  if (code >= 61) return 'rain';
  return 'cloud';
}

export const ICON_WORDS: Record<IconKind, string> = {
  clear: 'clear', partly: 'partly cloudy', cloud: 'cloudy', fog: 'fog', drizzle: 'drizzle', rain: 'rain', showers: 'showers', storm: 'thunderstorms',
};

const Sun = ({ cx, cy }: { cx: number; cy: number }) => (
  <g>
    <circle cx={cx} cy={cy} r={6} fill="#facc15" />
    {Array.from({ length: 8 }, (_, a) => {
      const r = (a * Math.PI) / 4;
      return <line key={a} x1={cx + 9 * Math.cos(r)} y1={cy + 9 * Math.sin(r)} x2={cx + 12 * Math.cos(r)} y2={cy + 12 * Math.sin(r)} stroke="#facc15" strokeWidth={2} />;
    })}
  </g>
);
const Moon = ({ cx, cy }: { cx: number; cy: number }) => (
  <path d={`M${cx + 3},${cy - 8} a8,8 0 1,0 5,13 a6,6 0 1,1 -5,-13z`} fill="#e5e7eb" />
);
const Cloud = ({ cx, cy, fill = '#cbd5e1' }: { cx: number; cy: number; fill?: string }) => (
  <path d={`M${cx - 9},${cy + 4} a5,5 0 0,1 2,-9 a7,7 0 0,1 13,1 a4.5,4.5 0 0,1 2,8 z`} fill={fill} />
);
const Drops = ({ cx, cy, n }: { cx: number; cy: number; n: number }) => (
  <g>{[-4, 2, 8].slice(0, n).map(dx => <line key={dx} x1={cx + dx - 2} y1={cy + 8} x2={cx + dx - 4} y2={cy + 13} stroke="#4aa8ff" strokeWidth={2} />)}</g>
);

/** Drawn at (cx, cy), about 26 px across. */
export function WeatherIcon({ kind, night, cx, cy }: { kind: IconKind; night: boolean; cx: number; cy: number }) {
  if (kind === 'clear') return night ? <Moon cx={cx} cy={cy} /> : <Sun cx={cx} cy={cy} />;
  if (kind === 'partly') {
    return <g>{night ? <Moon cx={cx - 4} cy={cy - 3} /> : <Sun cx={cx - 4} cy={cy - 4} />}<Cloud cx={cx + 3} cy={cy + 3} /></g>;
  }
  if (kind === 'fog') {
    return <g>{[-5, 0, 5].map(dy => <line key={dy} x1={cx - 10} x2={cx + 10} y1={cy + dy} y2={cy + dy} stroke="#cbd5e1" strokeWidth={2.5} strokeLinecap="round" />)}</g>;
  }
  if (kind === 'storm') {
    return <g><Cloud cx={cx} cy={cy} fill="#94a3b8" /><path d={`M${cx + 1},${cy + 5} l-4,7 h4 l-2,6 l7,-9 h-4 l2,-4 z`} fill="#facc15" /></g>;
  }
  const drops = kind === 'drizzle' ? 1 : kind === 'rain' ? 3 : 2;
  return <g><Cloud cx={cx} cy={cy} />{kind !== 'cloud' && <Drops cx={cx} cy={cy} n={drops} />}</g>;
}
