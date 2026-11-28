import { compass, formatTime } from '../conditions/format';
import type { Conditions, SkyEvent } from '../conditions/types';
import { ChartFrame } from '../charts/ChartFrame';
import { ICON_WORDS, WeatherIcon, weatherIcon } from '../charts/icons';
import { colX, hourLabel, isNight, niceTicks, widthOf, xOf, type Timeline } from '../charts/timeline';
import { pressureTrend } from './readout';

export interface ChartProps { c: Conditions; tl: Timeline; selected?: number; onSelect?: (i: number) => void }

const r1 = (v: number) => Math.round(v * 10) / 10;
const line = (pts: [number, number][]) => (pts.length ? 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L') : '');

/** A smooth curve through the points (Catmull-Rom as cubic Béziers). */
export function smooth(pts: [number, number][]): string {
  if (pts.length < 3) return line(pts);
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

const signed = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(2)} m`;
/** Text drawn with a dark outline so it stays readable over lines. */
const halo = { stroke: '#07111c', strokeWidth: 3, paintOrder: 'stroke' as const, strokeLinejoin: 'round' as const };
/** Keeps a centred label of about `half` px each side inside the chart. */
const clampX = (x: number, w: number, half = 44) => Math.min(Math.max(x, half), w - half);

export function TempRainChart({ c, tl, selected, onSelect }: ChartProps) {
  const rows = c.hours;
  const temps = rows.map(h => h.tempC);
  const lo = Math.floor(Math.min(...temps, 30) - 2), hi = Math.ceil(Math.max(...temps, 0) + 2);
  const total = r1(rows.reduce((s, h) => s + h.rainMm, 0));
  const wettest = rows.reduce((a, h) => (h.rainMm > a.rainMm ? h : a), rows[0]);
  const summary = `Temperature ${Math.round(Math.min(...temps))} to ${Math.round(Math.max(...temps))} °C. `
    + (total < 0.1 ? 'No rain forecast.' : `Rain ${total.toFixed(1)} mm in total, most at ${hourLabel(wettest.time, c.utcOffsetSec)}.`);
  const height = 200;
  return (
    <ChartFrame tl={tl} sky={c.sky} height={height} lo={lo} hi={hi} top={44} bottom={8} yTicks={niceTicks(lo, hi, 3)} yFmt={v => `${v}°`}
      label="Temperature and rain" summary={summary} selected={selected} onSelect={onSelect}>
      {y => (
        <>
          {rows.map((h, i) => <WeatherIcon key={`i${h.time}`} kind={weatherIcon(h.weatherCode)} night={isNight(h.time + 1800, c.sky)} cx={colX(tl, i)} cy={18} />)}
          {rows.map((h, i) => {
            if (h.rainMm <= 0) return null;
            const bh = (Math.min(h.rainMm, 4) / 4) * 64, b0 = height - 4;
            return (
              <g key={`r${h.time}`}>
                <rect x={i * tl.colW + 9} y={b0 - bh} width={tl.colW - 18} height={bh} rx={2} fill="#4aa8ff" />
                <text x={colX(tl, i)} y={b0 - bh - 4} textAnchor="middle" fill="#93c5fd" fontSize={11} fontWeight={700}>{h.rainMm.toFixed(1)}</text>
              </g>
            );
          })}
          <path d={smooth(rows.map((h, i) => [colX(tl, i), y(h.tempC)]))} fill="none" stroke="#f87171" strokeWidth={2.5} />
          {rows.map((h, i) => i % 3 === 0 && (
            <g key={`t${h.time}`}>
              <circle cx={colX(tl, i)} cy={y(h.tempC)} r={3} fill="#f87171" />
              <text x={colX(tl, i)} y={y(h.tempC) - 8} textAnchor="middle" fill="#fecaca" fontSize={11} fontWeight={600}>{`${Math.round(h.tempC)}°`}</text>
            </g>
          ))}
        </>
      )}
    </ChartFrame>
  );
}

export function WindChart({ c, tl, selected, onSelect }: ChartProps) {
  const rows = c.hours;
  const maxGust = Math.max(...rows.map(h => h.gustKmh), 0);
  const hi = Math.max(20, maxGust + 5), height = 170;
  const speeds = rows.map(h => h.windKmh);
  const summary = `Wind ${Math.min(...speeds)} to ${Math.max(...speeds)} km/h, gusts up to ${maxGust} km/h.`;
  return (
    <ChartFrame tl={tl} sky={c.sky} height={height} lo={0} hi={hi} top={10} bottom={56} yTicks={niceTicks(0, hi, 3)}
      label="Wind" summary={summary} selected={selected} onSelect={onSelect}>
      {y => {
        const gust = rows.map((h, i): [number, number] => [colX(tl, i), y(h.gustKmh)]);
        const last = colX(tl, rows.length - 1), first = colX(tl, 0);
        return (
          <>
            <path d={`${line(gust)} L${last},${y(0)} L${first},${y(0)} Z`} fill="#38bdf81f" />
            <path d={line(gust)} fill="none" stroke="#38bdf8" strokeWidth={1.5} strokeDasharray="4 3" />
            <path d={smooth(rows.map((h, i) => [colX(tl, i), y(h.windKmh)]))} fill="none" stroke="#e0f2fe" strokeWidth={2.5} />
            {rows.map((h, i) => (
              <g key={h.time}>
                <g transform={`translate(${colX(tl, i)},${height - 42}) rotate(${h.windDirDeg + 180})`}>
                  <path d="M0,-9 L5,6 L0,2 L-5,6 Z" fill="#eef3f8" />
                </g>
                <text x={colX(tl, i)} y={height - 18} textAnchor="middle" fill="#eef3f8" fontSize={13} fontWeight={600}>{h.windKmh}</text>
                <text data-compass x={colX(tl, i)} y={height - 4} textAnchor="middle" fill="#8fa1b5" fontSize={10.5}>{compass(h.windDirDeg)}</text>
              </g>
            ))}
          </>
        );
      }}
    </ChartFrame>
  );
}

export function TideChart({ c, tl, selected, onSelect, height = 150, labels = true }: ChartProps & { height?: number; labels?: boolean }) {
  const rows = c.hours.filter(h => h.tideM != null) as (Conditions['hours'][number] & { tideM: number })[];
  const end = tl.start + tl.hours.length * 3600;
  const extremes = c.tides.filter(t => t.time >= tl.start && t.time <= end);
  const vals = [...rows.map(h => h.tideM), ...extremes.map(t => t.heightM)];
  const lo = Math.min(...vals) - 0.15, hi = Math.max(...vals) + 0.15;
  const off = c.utcOffsetSec;
  const name = (k: string) => (k === 'high' ? 'High' : 'Low');
  const summary = extremes.slice(0, 4).map(t => `${name(t.kind)} ${formatTime(t.time, off)} (${signed(t.heightM)})`).join(', ') || 'No high or low tide in this period.';
  const nowI = rows.findIndex((h, i) => h.time <= tl.now && (rows[i + 1]?.time ?? 0) > tl.now);
  const nowTide = nowI >= 0 ? rows[nowI].tideM + (rows[nowI + 1].tideM - rows[nowI].tideM) * ((tl.now - rows[nowI].time) / 3600) : null;
  return (
    <ChartFrame tl={tl} sky={c.sky} height={height} lo={lo} hi={hi} top={labels ? 34 : 18} bottom={6}
      yTicks={niceTicks(lo, hi, 3)} yFmt={v => `${v > 0 ? '+' : ''}${v} m`}
      label="Tide" summary={summary} selected={selected} onSelect={onSelect}>
      {y => {
        const pts = rows.map((h): [number, number] => [xOf(tl, h.time), y(h.tideM)]);
        const d = smooth(pts);
        return (
          <>
            {pts.length > 1 && <path d={`${d} L${pts[pts.length - 1][0]},${height} L${pts[0][0]},${height} Z`} fill="#3b82f655" />}
            <path d={d} fill="none" stroke="#60a5fa" strokeWidth={2.5} />
            {extremes.map(t => {
              const cx = xOf(tl, t.time), cy = y(t.heightM), up = t.kind === 'high', lx = clampX(cx, widthOf(tl));
              return (
                <g key={t.time}>
                  <circle cx={cx} cy={cy} r={4.5} fill="#fff" />
                  {labels && <text x={lx} y={up ? cy - 18 : cy - 24} textAnchor="middle" fill="#fff" fontSize={12} fontWeight={700} {...halo}>{`${name(t.kind)} ${formatTime(t.time, off)}`}</text>}
                  {labels && <text x={lx} y={up ? cy - 6 : cy - 12} textAnchor="middle" fill="#c9d4e0" fontSize={11} {...halo}>{signed(t.heightM)}</text>}
                </g>
              );
            })}
            {nowTide != null && <circle cx={xOf(tl, tl.now)} cy={y(nowTide)} r={5} fill="#facc15" stroke="#07111c" strokeWidth={2} />}
          </>
        );
      }}
    </ChartFrame>
  );
}

export function SwellChart({ c, tl, selected, onSelect }: ChartProps) {
  const rows = c.hours;
  const sw = rows.flatMap(h => (h.swellM != null ? [h.swellM] : []));
  if (!sw.length) return null;
  const periods = rows.flatMap(h => (h.swellPeriodS != null ? [Math.round(h.swellPeriodS)] : []));
  const hi = Math.max(...sw) + 0.5, height = 110;
  const summary = `Swell ${Math.min(...sw)} to ${Math.max(...sw)} m`
    + (periods.length ? `, period ${Math.min(...periods)} to ${Math.max(...periods)} s.` : '.');
  return (
    <ChartFrame tl={tl} sky={c.sky} height={height} lo={0} hi={hi} top={8} bottom={22} yTicks={niceTicks(0, hi, 3)} yFmt={v => `${v} m`}
      label="Swell" summary={summary} selected={selected} onSelect={onSelect}>
      {y => rows.map((h, i) => (
        <g key={h.time}>
          {h.swellM != null && <rect x={i * tl.colW + 9} y={y(h.swellM)} width={tl.colW - 18} height={y(0) - y(h.swellM)} rx={2} fill="#22d3ee88" />}
          {h.swellPeriodS != null && <text x={colX(tl, i)} y={height - 6} textAnchor="middle" fill="#8fa1b5" fontSize={10.5}>{`${Math.round(h.swellPeriodS)} s`}</text>}
        </g>
      ))}
    </ChartFrame>
  );
}

export function PressureChart({ c, tl, selected, onSelect, nowI }: ChartProps & { nowI: number }) {
  const rows = c.hours;
  const ps = rows.map(h => h.pressureHpa);
  const lo = Math.min(...ps) - 1, hi = Math.max(...ps) + 1;
  const summary = `Air pressure ${Math.round(Math.min(...ps))} to ${Math.round(Math.max(...ps))} hPa, ${pressureTrend(c, nowI)} from now.`;
  return (
    <ChartFrame tl={tl} sky={c.sky} height={100} lo={lo} hi={hi} top={16} bottom={8} yTicks={niceTicks(lo, hi, 3)}
      label="Air pressure" summary={summary} selected={selected} onSelect={onSelect}>
      {y => (
        <>
          <path d={smooth(rows.map((h, i) => [colX(tl, i), y(h.pressureHpa)]))} fill="none" stroke="#4ade80" strokeWidth={2.5} />
          {rows.map((h, i) => i % 4 === 1 && (
            <text key={h.time} x={colX(tl, i)} y={y(h.pressureHpa) - 7} textAnchor="middle" fill="#bbf7d0" fontSize={11}>{h.pressureHpa.toFixed(1)}</text>
          ))}
        </>
      )}
    </ChartFrame>
  );
}

const SKY_NAME: Record<SkyEvent['kind'], string> = { sunrise: 'Sunrise', sunset: 'Sunset', moonrise: 'Moonrise', moonset: 'Moonset' };

/** -1…1: above the horizon between a rise and the next set, below between a set and the next rise. */
function arc(events: SkyEvent[], rise: SkyEvent['kind'], upS: number, downS: number) {
  const ev = events.filter(e => e.kind === rise || e.kind === (rise === 'sunrise' ? 'sunset' : 'moonset')).sort((a, b) => a.time - b.time);
  return (t: number) => {
    const prev = ev.filter(e => e.time <= t).pop(), next = ev.find(e => e.time > t);
    const up = prev ? prev.kind === rise : next ? next.kind !== rise : true;
    const len = up ? upS : downS;
    const a = prev?.time ?? (next ? next.time - len : t - len / 2);
    const b = next?.time ?? a + len;
    const f = Math.sin((Math.PI * (t - a)) / Math.max(b - a, 1));
    return up ? f : -0.5 * f;
  };
}

export function SunMoonChart({ c, tl, selected, onSelect }: ChartProps) {
  const height = 140, hz = 70, w = widthOf(tl);
  const end = tl.start + tl.hours.length * 3600;
  const events = c.sky.filter(e => e.time >= tl.start && e.time <= end);
  const sun = arc(c.sky, 'sunrise', 14 * 3600, 10 * 3600), moon = arc(c.sky, 'moonrise', 12.4 * 3600, 12.4 * 3600);
  const curve = (f: (t: number) => number, amp: number) => {
    const pts: [number, number][] = [];
    for (let t = tl.start; t <= end; t += 900) pts.push([xOf(tl, t), hz - amp * f(t)]);
    return line(pts);
  };
  const summary = events.map(e => `${SKY_NAME[e.kind]} ${formatTime(e.time, c.utcOffsetSec)}`).join(', ') || 'No sunrise or sunset in this period.';
  return (
    <ChartFrame tl={tl} sky={c.sky} height={height} lo={-1} hi={1} label="Sun and moon" summary={summary} selected={selected} onSelect={onSelect}>
      {() => (
        <>
          <line x1={0} x2={w} y1={hz} y2={hz} stroke="#64748b" strokeWidth={1.5} />
          <path d={curve(sun, 46)} fill="none" stroke="#facc15" strokeWidth={2.5} />
          <path d={curve(moon, 38)} fill="none" stroke="#e2e8f0" strokeWidth={2} strokeDasharray="5 3" />
          {events.map(e => {
            const cx = xOf(tl, e.time), isSun = e.kind === 'sunrise' || e.kind === 'sunset';
            return (
              <g key={`${e.kind}${e.time}`}>
                <circle cx={cx} cy={hz} r={4} fill={isSun ? '#facc15' : '#fff'} />
                <text x={clampX(cx, w, 52)} y={hz + (isSun ? 20 : 36)} textAnchor="middle" fill="#eef3f8" fontSize={11} fontWeight={600} {...halo}>{`${SKY_NAME[e.kind]} ${formatTime(e.time, c.utcOffsetSec)}`}</text>
              </g>
            );
          })}
        </>
      )}
    </ChartFrame>
  );
}

export const nowWords = (c: Conditions, i: number) => ICON_WORDS[weatherIcon(c.hours[i]?.weatherCode ?? 0)];
