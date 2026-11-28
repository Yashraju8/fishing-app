import { useId, type MouseEvent, type ReactNode } from 'react';
import type { SkyEvent } from '../conditions/types';
import { useSyncedScroll } from './ScrollSync';
import { midnights, nightBands, widthOf, xOf, type Timeline } from './timeline';

export interface ChartFrameProps {
  tl: Timeline;
  sky: SkyEvent[];
  height: number;
  lo: number;
  hi: number;
  yTicks?: number[];
  yFmt?: (v: number) => string;
  /** Space kept clear above and below the plotted range, px. */
  top?: number;
  bottom?: number;
  /** Accessible name and a one-sentence text version of the chart. */
  label: string;
  summary: string;
  selected?: number;
  onSelect?: (i: number) => void;
  children: (y: (v: number) => number) => ReactNode;
}

/**
 * Shared frame for every hourly chart: night shading, hour and midnight lines, dashed value
 * gridlines with labels that stay put while the chart scrolls, the selected hour and a "now" line.
 */
export function ChartFrame({
  tl, sky, height, lo, hi, yTicks = [], yFmt = String, top = 8, bottom = 8, label, summary, selected, onSelect, children,
}: ChartFrameProps) {
  const descId = useId();
  const scroller = useSyncedScroll();
  const w = widthOf(tl);
  const span = hi > lo ? hi - lo : 1;
  const plotH = Math.max(1, height - top - bottom);
  const y = (v: number) => top + ((hi - v) / span) * plotH;
  const nowX = xOf(tl, tl.now);
  const mids = new Set(midnights(tl));

  const pick = (e: MouseEvent<SVGSVGElement>) => {
    if (!onSelect) return;
    const i = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left) / tl.colW);
    if (i >= 0 && i < tl.hours.length) onSelect(i);
  };

  return (
    <div className="chart" role="img" aria-label={label} aria-describedby={descId}>
      <span id={descId} className="visually-hidden">{summary}</span>
      <div className="chart-scroll" ref={scroller}>
        <svg width={w} height={height} onClick={pick} aria-hidden="true">
          {nightBands(tl, sky).map(([a, b]) => <rect key={a} x={a} y={0} width={b - a} height={height} fill="#0c1828" />)}
          {tl.hours.map((_, i) => i > 0 && !mids.has(i * tl.colW) && (
            <line key={i} x1={i * tl.colW} x2={i * tl.colW} y1={0} y2={height} stroke="#16263a" />
          ))}
          {[...mids].map(x => <line key={`m${x}`} x1={x} x2={x} y1={0} y2={height} stroke="#4b6077" strokeWidth={1.5} />)}
          {yTicks.map(v => <line key={`g${v}`} x1={0} x2={w} y1={y(v)} y2={y(v)} stroke="#2a3b50" strokeDasharray="2 3" />)}
          {selected !== undefined && selected >= 0 && (
            <rect data-selected x={selected * tl.colW} y={0} width={tl.colW} height={height} fill="#ffffff14" />
          )}
          {children(y)}
          {nowX >= 0 && nowX <= w && <line x1={nowX} x2={nowX} y1={0} y2={height} stroke="#fff" strokeWidth={1.5} />}
        </svg>
      </div>
      {yTicks.length > 0 && (
        <div className="yax" aria-hidden="true">
          {yTicks.map(v => <span key={v} style={{ top: y(v) }}>{yFmt(v)}</span>)}
        </div>
      )}
    </div>
  );
}
