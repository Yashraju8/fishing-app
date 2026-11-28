import { useSyncedScroll } from './ScrollSync';
import { colX, hourLabel, midnights, widthOf, type Timeline } from './timeline';

const DAY_S = 86_400;
const dayIndex = (unix: number, offset: number) => Math.floor((unix + offset) / DAY_S);
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dayName(unix: number, tl: Timeline): string {
  const diff = dayIndex(unix, tl.offset) - dayIndex(tl.now, tl.offset);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  const d = new Date((unix + tl.offset) * 1000);
  return `${WEEKDAY[d.getUTCDay()]} ${d.getUTCDate()}`;
}

/** The day and hour ruler above the charts; scrolls with them. */
export function HourStrip({ tl, selected }: { tl: Timeline; selected?: number }) {
  const scroller = useSyncedScroll();
  const w = widthOf(tl);
  const days = [0, ...midnights(tl)];
  return (
    <div className="hour-strip" ref={scroller} aria-hidden="true">
      <svg width={w} height={52}>
        {days.map((x, i) => (
          <g key={x}>
            {i > 0 && <line x1={x} x2={x} y1={2} y2={52} stroke="#4b6077" />}
            <text x={x + 10} y={18} fill="#eef3f8" fontSize={16} fontWeight={700}>{dayName(tl.start + (x / tl.colW) * 3600, tl)}</text>
          </g>
        ))}
        <line x1={0} x2={w} y1={28} y2={28} stroke="#3a4a5c" />
        {tl.hours.map((t, i) => (
          <text key={t} x={colX(tl, i)} y={46} textAnchor="middle" fontSize={12.5}
            fill={i === selected ? '#fff' : '#c9d4e0'} fontWeight={i === selected ? 700 : 400}>{hourLabel(t, tl.offset)}</text>
        ))}
        {tl.now >= tl.start && tl.now <= tl.start + tl.hours.length * 3600 && (
          <circle cx={((tl.now - tl.start) / 3600) * tl.colW} cy={28} r={5} fill="#fff" />
        )}
      </svg>
    </div>
  );
}
