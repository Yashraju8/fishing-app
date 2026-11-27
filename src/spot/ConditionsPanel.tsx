import { compass, formatTime } from '../conditions/format';
import type { Conditions, Period } from '../conditions/types';

function range(p: Period, offset: number): string {
  const a = formatTime(p.start, offset), b = formatTime(p.end, offset);
  const [at, as] = a.split(' '), [bt, bs] = b.split(' ');
  return as === bs ? `${at}–${bt} ${bs}` : `${a}–${b}`;
}

export function ConditionsPanel({ c }: { c: Conditions }) {
  const off = c.utcOffsetSec;
  const now = c.hours[0];
  const windAt = (i: number, label: string) => {
    const h = c.hours[i];
    return h ? <li key={label}>{`${label} ${h.windKmh} km/h ${compass(h.windDirDeg)}, gusts ${h.gustKmh}`}</li> : null;
  };
  return (
    <section className="conditions" aria-label="Conditions">
      <h3>Tides</h3>
      {c.seaPoint ? (
        <>
          <ul>{c.tides.slice(0, 4).map(t => (
            <li key={t.time}>{`${t.kind === 'high' ? 'High' : 'Low'} ${t.heightM.toFixed(2)} m · ${formatTime(t.time, off)}`}</li>
          ))}</ul>
          <p className="note">Modelled tide, not for navigation</p>
          {c.seaPoint.distanceKm >= 1 && <p className="note">{`Tide and swell from open water ${c.seaPoint.distanceKm} km away`}</p>}
        </>
      ) : (
        <p className="note">No sea data nearby</p>
      )}

      <h3>Wind</h3>
      <ul>{[windAt(0, 'Now'), windAt(3, '+3 h'), windAt(6, '+6 h')]}</ul>

      <h3>Water</h3>
      <ul>
        {now?.swellM != null && now.swellDirDeg != null && (
          <li>{`Swell ${now.swellM} m ${compass(now.swellDirDeg)}${now.swellPeriodS != null ? ` @ ${Math.round(now.swellPeriodS)} s` : ''}`}</li>
        )}
        {now?.seaTempC != null && <li>{`Sea ${now.seaTempC} °C`}</li>}
        <li>{`Rain last 3 days ${c.rainLast72hMm} mm`}</li>
      </ul>

      <h3>Moon and bite times</h3>
      <ul>
        <li>{`${c.moon.phase} · ${c.moon.illuminationPct}% lit`}</li>
        <li>{`Major ${c.solunar.majors.map(p => range(p, off)).join(', ')}`}</li>
        {c.solunar.minors.length > 0 && <li>{`Minor ${c.solunar.minors.map(p => range(p, off)).join(', ')}`}</li>}
      </ul>
    </section>
  );
}
