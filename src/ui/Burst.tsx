import type { CSSProperties } from 'react';

const COLOURS = ['var(--warn)', 'var(--accent)'];

/** A one-off burst of little fish scales from the middle of its parent (a new PB). Decoration only. */
export function Burst({ count = 18 }: { count?: number }) {
  return (
    <span className="burst" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const a = ((i * 360) / count + (((i * 37) % 13) - 6) + 360) % 360; // evenly round, a little uneven
        const d = 44 + (i % 3) * 14;
        const style = { '--a': `${a}deg`, '--d': `${d}px`, '--c': COLOURS[i % 2] } as CSSProperties;
        return <span key={i} className="burst-bit" style={style} />;
      })}
    </span>
  );
}
