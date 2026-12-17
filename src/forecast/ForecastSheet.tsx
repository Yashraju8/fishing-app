import { useEffect, useRef, useState } from 'react';
import { dayDate, formatTime } from '../conditions/format';
import type { Conditions } from '../conditions/types';
import { ScrollSync } from '../charts/ScrollSync';
import { colOf, makeTimeline, xOf } from '../charts/timeline';
import { SlidingTabs } from '../ui/SlidingTabs';
import { GoodTab } from './GoodTab';
import { WeatherTab } from './WeatherTab';

export type ForecastTab = 'weather' | 'good';

interface Props {
  c: Conditions;
  /** Card fish recorded at the spot, in record order. */
  fishKeys: string[];
  initialTab?: ForecastTab;
  onOpenCard(key: string): void;
  onClose(): void;
  now?: number;
}

const FORECAST_TABS: readonly { value: ForecastTab; label: string }[] = [{ value: 'weather', label: 'Weather' }, { value: 'good', label: 'Good times' }];

export function ForecastSheet({ c, fishKeys, initialTab = 'weather', onOpenCard, onClose, now }: Props) {
  const [tab, setTab] = useState<ForecastTab>(initialTab);
  const tl = makeTimeline(c, undefined, now);
  const nowI = Math.max(0, colOf(tl, tl.now));
  const [selected, setSelected] = useState(nowI);
  const body = useRef<HTMLDivElement>(null);
  const runOut = colOf(tl, tl.now) < 0 && tl.now > tl.start;
  const savedNote = runOut
    ? 'This saved forecast has run out. Connect to update it.'
    : tl.now - c.fetchedAt > 3600 ? `Saved forecast from ${formatTime(c.fetchedAt, c.utcOffsetSec)} · ${dayDate(c.fetchedAt, c.utcOffsetSec)}` : null;

  // Start every chart at "now", with an hour of context to its left.
  useEffect(() => {
    const x = Math.max(0, xOf(tl, tl.now) - tl.colW * 1.5);
    body.current?.querySelectorAll<HTMLElement>('.chart-scroll, .hour-strip').forEach(el => { el.scrollLeft = x; });
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <aside className="sheet forecast-sheet" aria-label="Forecast">
      <header className="sheet-head">
        <button type="button" className="close round" aria-label="Close" onClick={onClose}>✕</button>
        <h2>Forecast</h2>
      </header>
      <div className="forecast-tabs">
        <SlidingTabs<ForecastTab> label="Forecast view" options={FORECAST_TABS} value={tab} onChange={setTab} />
      </div>
      <div className="sheet-body" ref={body}>
        {savedNote && <p className="saved-label" role="status">{savedNote}</p>}
        <ScrollSync key={tab}>
          {tab === 'weather' && <WeatherTab c={c} tl={tl} nowI={nowI} selected={selected} onSelect={setSelected} />}
          {tab === 'good' && <GoodTab c={c} tl={tl} fishKeys={fishKeys} selected={selected} onSelect={setSelected} onOpenCard={onOpenCard} />}
        </ScrollSync>
      </div>
    </aside>
  );
}
