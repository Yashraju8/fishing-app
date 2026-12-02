import { useState } from 'react';
import type { Conditions } from '../conditions/types';
import { ChartFrame } from '../charts/ChartFrame';
import { HourStrip } from '../charts/HourStrip';
import { colX, hourLabel, type Timeline } from '../charts/timeline';
import { Photo } from '../photos/Photo';
import { cardByKey } from '../species/cards';
import { speciesByKey } from '../species/catalogue';
import { SeasonBadge } from '../species/SeasonBadge';
import { band, bestWindows, goodTimes, prefsText, type BitePrefs, type Window } from '../species/goodTimes';

export const EXPLANATION = 'Each fish’s chart adds up what its guide says it likes (its best tides and times) with dawn, dusk and the moon’s feeding periods. It’s a guide, not a catch prediction.';
const BAND_FILL = { good: '#2ed3a0', ok: '#a6e8cf', quiet: '#2a3b50' } as const;
const ANY = { key: 'any', name: 'Any fish', prefs: null as BitePrefs | null, reason: 'Dawn, dusk, the moon and tide changes' };

const DAY_S = 86_400;
/** "4–7 am", "11 pm–1 am", "Now–10 pm", "Tomorrow 4–7 am". */
export function windowLabel(w: Window, tl: Timeline): string {
  const a = hourLabel(w.start, tl.offset), b = hourLabel(w.end, tl.offset);
  const [an, as] = a.split(' '), [bn, bs] = b.split(' ');
  const range = w.start <= tl.now && tl.now < w.end ? `Now–${b}` : as === bs ? `${an}–${bn} ${bs}` : `${a}–${b}`;
  const day = Math.floor((w.start + tl.offset) / DAY_S) - Math.floor((tl.now + tl.offset) / DAY_S);
  if (day <= 0 || range.startsWith('Now')) return range;
  if (day === 1) return `Tomorrow ${range}`;
  const d = new Date((w.start + tl.offset) * 1000);
  return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]} ${range}`;
}

function GoodChart({ c, tl, name, scores, windows, selected, onSelect, height = 120, compact = false }: {
  c: Conditions; tl: Timeline; name: string; scores: number[]; windows: Window[]; selected?: number; onSelect?(i: number): void; height?: number;
  /** Narrow columns: no % labels on the bars. */
  compact?: boolean;
}) {
  const summary = windows.length
    ? `Best: ${windows.map(w => `${windowLabel(w, tl)} (${w.why})`).join(', ')}.`
    : 'No good times in this period.';
  return (
    <ChartFrame tl={tl} sky={c.sky} height={height} lo={0} hi={100} top={14} bottom={4} yTicks={[40, 65]} yFmt={v => `${v}%`}
      label={`Good times for ${name}`} summary={summary} selected={selected} onSelect={onSelect}>
      {y => scores.map((v, i) => {
        const b = band(v);
        return (
          <g key={i}>
            <rect data-band={b} x={i * tl.colW + (compact ? 1.5 : 5)} y={y(v)} width={tl.colW - (compact ? 3 : 10)} height={y(0) - y(v)} rx={3} fill={BAND_FILL[b]} />
            {b === 'good' && !compact && <text x={colX(tl, i)} y={y(v) - 4} textAnchor="middle" fill="#c7f9e6" fontSize={10.5} fontWeight={700}>{`${v}%`}</text>}
          </g>
        );
      })}
    </ChartFrame>
  );
}

export { GoodChart };

interface Props { c: Conditions; tl: Timeline; fishKeys: string[]; selected: number; onSelect(i: number): void; onOpenCard(key: string): void }

export function GoodTab({ c, tl, fishKeys, selected, onSelect, onOpenCard }: Props) {
  const fish = fishKeys.filter(k => cardByKey[k]).map(k => ({
    key: k, name: speciesByKey[k]?.name ?? k, prefs: cardByKey[k].bite as BitePrefs | null, reason: prefsText(cardByKey[k].bite),
  }));
  const rows = fish.length ? fish : [ANY];
  const [showAll, setShowAll] = useState(false);
  const [chosen, setChosen] = useState(rows[0].key);
  const shown = showAll ? rows : rows.slice(0, 3);
  const month = new Date((tl.now + tl.offset) * 1000).getUTCMonth() + 1;
  const data = new Map(rows.map(r => {
    const scores = goodTimes(c, r.prefs);
    return [r.key, { scores, windows: bestWindows(c, scores) }];
  }));
  const pick = rows.find(r => r.key === chosen) ?? rows[0];

  return (
    <div role="tabpanel" aria-label="Good times">
      <p className="expl">{EXPLANATION}</p>
      <div className="sticky-top"><HourStrip tl={tl} selected={selected} /></div>
      {shown.map(r => (
        <section key={r.key} className="good-row" data-testid={`good-${r.key}`}>
          <div className="good-head">
            <div>
              {r.key === 'any'
                ? <b>{r.name}</b>
                : <button type="button" className="linklike good-name" onClick={() => onOpenCard(r.key)}>{r.name}</button>}
              {r.key !== 'any' && <SeasonBadge speciesKey={r.key} month={month} now={tl.now} />}
              <p className="why">{r.reason}</p>
            </div>
            {r.key !== 'any' && <Photo subject={r.key} name={r.name} size="thumb" />}
          </div>
          <GoodChart c={c} tl={tl} name={r.name} {...data.get(r.key)!} selected={selected} onSelect={onSelect} />
        </section>
      ))}
      {rows.length > 3 && !showAll && (
        <button type="button" className="show-all" onClick={() => setShowAll(true)}>{`Show all ${rows.length} fish`}</button>
      )}
      <div className="legend">
        <span><i style={{ background: BAND_FILL.good }} />Good (65%+)</span>
        <span><i style={{ background: BAND_FILL.ok }} />OK (40–64%)</span>
        <span><i style={{ background: BAND_FILL.quiet }} />Quiet</span>
      </div>
      <h3 className="chart-title">{`Best windows for ${pick.name}`}</h3>
      {rows.length > 1 && (
        <div className="chips" role="radiogroup" aria-label="Fish for best windows">
          {rows.map(r => (
            <button key={r.key} type="button" role="radio" aria-checked={r.key === pick.key} className={r.key === pick.key ? 'chip on' : 'chip'} onClick={() => setChosen(r.key)}>{r.name}</button>
          ))}
        </div>
      )}
      <ul className="windows">
        {data.get(pick.key)!.windows.map(w => (
          <li key={w.start}><span>{windowLabel(w, tl)}</span><span className="dim">{w.why}</span></li>
        ))}
        {data.get(pick.key)!.windows.length === 0 && <li className="dim">No good times in the next two days.</li>}
      </ul>
    </div>
  );
}
