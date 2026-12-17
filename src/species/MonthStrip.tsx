const LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 12 cells, Jan–Dec, filled for the given months (1–12). The label is read out instead of the letters. */
export function MonthStrip({ months, label }: { months: number[]; label: string }) {
  const on = new Set(months);
  return (
    <span className="months" role="img" aria-label={label}>
      {LETTERS.map((l, i) => <i key={i} className={on.has(i + 1) ? 'on' : undefined} aria-hidden="true">{l}</i>)}
    </span>
  );
}

export const monthList = (months: number[]) => [...months].sort((a, b) => a - b).map(m => MONTH_NAMES[m - 1]).join(', ');

/** The guide's Best months bar: 12 equal cells with letters under them; this month is underlined. */
export function MonthBar({ months, label, current }: { months: number[]; label: string; current: number }) {
  const on = new Set(months);
  return (
    <div className="month-bar" role="img" aria-label={label}>
      {LETTERS.map((l, i) => (
        <span key={i} className={['mb-cell', on.has(i + 1) ? 'on' : '', current === i + 1 ? 'now' : ''].filter(Boolean).join(' ')} aria-hidden="true">
          <span className="mb-bar" /><span className="mb-letter">{l}</span>
        </span>
      ))}
    </div>
  );
}
