import { compass } from '../conditions/format';
import type { Conditions } from '../conditions/types';
import { HourStrip } from '../charts/HourStrip';
import type { Timeline } from '../charts/timeline';
import { nowWords, PressureChart, SunMoonChart, SwellChart, TempRainChart, TideChart, WindChart } from './charts';
import { pressureTrend, readout } from './readout';
import { TideNotes } from './TideNotes';

interface Props { c: Conditions; tl: Timeline; nowI: number; selected: number; onSelect(i: number): void }

export function WeatherTab({ c, tl, nowI, selected, onSelect }: Props) {
  const h = c.hours[nowI];
  const trend = pressureTrend(c, nowI);
  const p = { c, tl, selected, onSelect };
  const seaNote = <p className="note chart-empty">No sea data nearby</p>;
  return (
    <div role="tabpanel" aria-label="Weather">
      {h && (
        <div className="now-summary" data-testid="now-summary">
          <div>{`${Math.round(h.tempC)}°`}<small>{`Feels ${Math.round(h.feelsC)}° · ${nowWords(c, nowI)}`}</small></div>
          <div><span>{`${h.windKmh} km/h`}</span><small>{`${compass(h.windDirDeg)}, gusts ${h.gustKmh}`}</small></div>
          <div><span>{Math.round(h.pressureHpa)}</span><small>{`hPa · ${trend.split(' ')[0]}`}</small></div>
        </div>
      )}
      <div className="sticky-top">
        <HourStrip tl={tl} selected={selected} />
        <p className="readout" data-testid="readout" aria-live="polite">{readout(c, selected)}</p>
      </div>

      <h3 className="chart-title">Temperature and rain <small>°C · mm per hour</small></h3>
      <TempRainChart {...p} />

      <h3 className="chart-title">Wind <small>km/h · arrow shows where it blows to</small></h3>
      <WindChart {...p} />

      <h3 className="chart-title">Tide <small>m above average sea level · modelled</small></h3>
      {c.seaPoint ? <TideChart {...p} /> : seaNote}
      <TideNotes c={c} />

      <h3 className="chart-title">Swell <small>m · period in seconds</small></h3>
      {!c.seaPoint ? seaNote : c.hours.some(r => r.swellM != null) ? <SwellChart {...p} /> : <p className="note chart-empty">No swell data here</p>}
      <p className="note chart-notes">
        {[h?.seaTempC != null ? `Sea ${h.seaTempC} °C` : '', `Rain in the last 3 days ${c.rainLast72hMm} mm`].filter(Boolean).join(' · ')}
      </p>

      <h3 className="chart-title">Air pressure <small>{`hPa · ${trend}`}</small></h3>
      <PressureChart {...p} nowI={nowI} />

      <h3 className="chart-title">Sun and moon <small>{`${c.moon.phase} · ${c.moon.illuminationPct}% lit`}</small></h3>
      <SunMoonChart {...p} />

      <div className="legend"><span><i className="key-night" />Night</span><span><i className="key-now" />Selected hour</span><span><i className="key-line" />Now</span></div>
    </div>
  );
}
