import { formatTime } from '../conditions/format';
import type { Conditions } from '../conditions/types';
import { ChartFrame } from '../charts/ChartFrame';
import { colOf, colX, hourLabel, makeTimeline, niceTicks, widthOf } from '../charts/timeline';
import { TideChart } from '../forecast/charts';
import { GoodChart, windowLabel } from '../forecast/GoodTab';
import { TideNotes } from '../forecast/TideNotes';
import { cardByKey } from '../species/cards';
import { speciesByKey } from '../species/catalogue';
import { bestWindows, goodTimes } from '../species/goodTimes';

const MINI_COL = 14;

/** "Rain 8–11 pm" from the first run of wet hours, or "No rain". */
function rainText(c: Conditions): string {
  const wet = c.hours.map((h, i) => (h.rainMm >= 0.1 ? i : -1)).filter(i => i >= 0);
  if (!wet.length) return 'No rain';
  let end = wet[0];
  while (wet.includes(end + 1)) end++;
  const a = hourLabel(c.hours[wet[0]].time, c.utcOffsetSec), b = hourLabel(c.hours[end].time + 3600, c.utcOffsetSec);
  const [an, as] = a.split(' '), [bn, bs] = b.split(' ');
  return `Rain ${as === bs ? `${an}–${bn} ${bs}` : `${a}–${b}`}`;
}

interface Props { c: Conditions; fishKeys: string[]; now?: number; onOpenForecast(): void }

/** The spot page's three small charts for the next 24 hours, from now. */
export function Next24({ c, fishKeys, now, onOpenForecast }: Props) {
  const full = makeTimeline(c, MINI_COL, now);
  const from = Math.max(0, colOf(full, full.now));
  const c24: Conditions = { ...c, hours: c.hours.slice(from, from + 24) };
  if (colOf(full, full.now) < 0 && full.now > full.start) {
    return <p className="note pad">This saved forecast has run out. Connect to update it.</p>;
  }
  const tl = makeTimeline(c24, MINI_COL, now);
  const fishKey = fishKeys.find(k => cardByKey[k]);
  const fishName = fishKey ? speciesByKey[fishKey]?.name ?? fishKey : 'Any fish';
  const scores = goodTimes(c24, fishKey ? cardByKey[fishKey].bite : null);
  const windows = bestWindows(c24, scores);
  const nextTide = c.tides.find(t => t.time > tl.now);
  const w = widthOf(tl);
  const winds = c24.hours.map(h => h.windKmh);
  const hi = Math.max(20, ...c24.hours.map(h => h.windKmh + 5));

  return (
    <section className="next24" aria-labelledby="next24-h">
      <div className="sec-row">
        <h3 id="next24-h" className="sec-title">Next 24 hours</h3>
        <button type="button" className="linklike accent" onClick={onOpenForecast}>Full forecast</button>
      </div>
      <div className="mini-ruler" aria-hidden="true">
        <svg width={w} height={16}>
          <text x={0} y={12} fill="#eef3f8" fontSize={10.5} fontWeight={700}>Now</text>
          {tl.hours.map((t, i) => i % 3 === 0 && i > 0 && <text key={t} x={colX(tl, i)} y={12} textAnchor="middle" fill="#8fa1b5" fontSize={10.5}>{hourLabel(t, tl.offset)}</text>)}
        </svg>
      </div>

      <div className="mini-card">
        <div className="chead">Tide {nextTide && <span>{`${nextTide.kind === 'high' ? 'High' : 'Low'} ${formatTime(nextTide.time, c.utcOffsetSec)} · ${nextTide.heightM > 0 ? '+' : ''}${nextTide.heightM.toFixed(2)} m`}</span>}</div>
        {c.seaPoint ? <TideChart c={c24} tl={tl} height={84} labels={false} /> : <p className="note pad">No sea data nearby</p>}
      </div>
      <TideNotes c={c} />

      <div className="mini-card">
        <div className="chead">{`Good times for ${fishName}`} {windows[0] && <span>{`Best: ${windowLabel(windows[0], tl)}`}</span>}</div>
        <GoodChart c={c24} tl={tl} name={fishName} scores={scores} windows={windows} height={70} compact />
      </div>

      <div className="mini-card">
        <div className="chead">Wind and rain <span>{rainText(c24)}</span></div>
        <ChartFrame tl={tl} sky={c24.sky} height={84} lo={0} hi={hi} top={6} bottom={22} yTicks={niceTicks(0, hi, 2)}
          label="Wind and rain" summary={`Wind ${Math.min(...winds)} to ${Math.max(...winds)} km/h. ${rainText(c24)}.`}>
          {y => (
            <>
              {c24.hours.map((h, i) => h.rainMm > 0 && (
                <rect key={`r${h.time}`} x={i * tl.colW + 2} y={y(0) - (Math.min(h.rainMm, 4) / 4) * 40} width={tl.colW - 4} height={(Math.min(h.rainMm, 4) / 4) * 40} rx={1.5} fill="#4aa8ff" />
              ))}
              <path d={'M' + c24.hours.map((h, i) => `${colX(tl, i)},${y(h.windKmh)}`).join(' L')} fill="none" stroke="#e0f2fe" strokeWidth={2} />
              {c24.hours.map((h, i) => i % 3 === 0 && (
                <g key={`a${h.time}`} transform={`translate(${colX(tl, i)},${84 - 10}) rotate(${h.windDirDeg + 180})`}>
                  <path d="M0,-6 L4,5 L0,2 L-4,5 Z" fill="#eef3f8" />
                </g>
              ))}
            </>
          )}
        </ChartFrame>
      </div>
    </section>
  );
}
