import { useRef, useState, type ReactNode } from 'react';

const OPEN_AT = 60; // px dragged left before the actions stay open
const ACTION_W = 76;

export interface SwipeAction { label: string; onClick(): void; danger?: boolean }

/**
 * A list row that slides left to show its actions (Edit, Delete). The More button opens them too, and
 * the actions stay in the page for VoiceOver and the keyboard: focusing one opens the row.
 */
export function SwipeRow({ label, actions, children, className }: { label: string; actions: SwipeAction[]; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const [dx, setDx] = useState<number | null>(null);
  const drag = useRef<{ x: number; y: number; last: number; sideways: boolean } | null>(null);
  const width = actions.length * ACTION_W;
  const shift = dx ?? (open ? -width : 0);

  const down = (e: React.PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY, last: e.clientX, sideways: false }; };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const mx = e.clientX - d.x, my = e.clientY - d.y;
    if (!d.sideways && Math.abs(my) > Math.abs(mx)) { drag.current = null; setDx(null); return; } // a scroll, not a swipe
    d.sideways = true;
    d.last = e.clientX;
    setDx(Math.max(-width, Math.min(0, mx + (open ? -width : 0))));
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setDx(null);
    if (!d?.sideways) return;
    const moved = (Number.isFinite(e.clientX) ? e.clientX : d.last) - d.x;
    if (moved < -OPEN_AT) setOpen(true);
    else if (open && moved > OPEN_AT / 2) setOpen(false);
  };

  return (
    <li className={['swipe-row', open ? 'open' : '', className ?? ''].filter(Boolean).join(' ')}>
      <div className="swipe-actions" style={{ width }}>
        {actions.map(a => (
          <button key={a.label} type="button" className={a.danger ? 'swipe-action danger' : 'swipe-action'} aria-label={`${a.label} ${label}`}
            onFocus={() => setOpen(true)} onClick={() => { setOpen(false); a.onClick(); }}>
            {a.label}
          </button>
        ))}
      </div>
      <div className={dx === null ? 'swipe-face' : 'swipe-face dragging'} style={{ transform: `translateX(${shift}px)` }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; setDx(null); }}>
        <div className="swipe-content">{children}</div>
        <button type="button" className="swipe-more" aria-label={`More for ${label}`} aria-expanded={open} onClick={() => setOpen(o => !o)}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
        </button>
      </div>
    </li>
  );
}
