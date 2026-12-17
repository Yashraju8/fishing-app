import { useReducedMotion } from './motion';

const DIGITS = '0123456789';

/** A number whose digits roll into place; screen readers hear the whole value. */
export function RollingNumber({ value, label }: { value: string; label?: string }) {
  const still = useReducedMotion();
  return (
    <span className={still ? 'rolling still' : 'rolling'} role="text" aria-label={label ?? value}>
      {[...value].map((ch, i) => (DIGITS.includes(ch)
        ? (
          <span key={i} className="roll-digit" aria-hidden="true">
            <span className="roll-col" style={{ transform: `translateY(-${Number(ch) * 10}%)` }}>
              {[...DIGITS].map(d => <span key={d}>{d}</span>)}
            </span>
          </span>
        )
        : <span key={i} aria-hidden="true">{ch}</span>))}
    </span>
  );
}
