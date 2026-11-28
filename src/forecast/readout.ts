import { compass } from '../conditions/format';
import type { Conditions } from '../conditions/types';
import { hourLabel } from '../charts/timeline';

/** "rising" / "falling" from the neighbouring hour, or '' when flat or unknown. */
export function tideDirection(c: Conditions, i: number): '' | 'rising' | 'falling' {
  const cur = c.hours[i]?.tideM, next = c.hours[i + 1]?.tideM, prev = c.hours[i - 1]?.tideM;
  if (cur == null) return '';
  const d = next != null ? next - cur : prev != null ? cur - prev : 0;
  return d > 0 ? 'rising' : d < 0 ? 'falling' : '';
}

/** One line with every value for hour i; parts with no data are left out. */
export function readout(c: Conditions, i: number): string {
  const h = c.hours[i];
  if (!h) return '';
  const parts = [
    hourLabel(h.time, c.utcOffsetSec),
    `${Math.round(h.tempC)} °C`,
    `rain ${h.rainMm === 0 ? '0' : h.rainMm.toFixed(1)} mm`,
    `wind ${h.windKmh} km/h ${compass(h.windDirDeg)}, gusts ${h.gustKmh}`,
  ];
  if (h.tideM != null) parts.push(`tide ${h.tideM.toFixed(2)} m ${tideDirection(c, i)}`.trim());
  return parts.join(' · ');
}

/** Change over the next 3 hours: "falling 1.2 in 3 h", "rising …" or "steady" (under 0.5 hPa). */
export function pressureTrend(c: Conditions, i: number): string {
  const a = c.hours[i]?.pressureHpa, b = c.hours[Math.min(i + 3, c.hours.length - 1)]?.pressureHpa;
  if (a == null || b == null) return 'steady';
  const d = Math.round((b - a) * 10) / 10;
  if (Math.abs(d) < 0.5) return 'steady';
  return `${d < 0 ? 'falling' : 'rising'} ${Math.abs(d).toFixed(1)} in 3 h`;
}
